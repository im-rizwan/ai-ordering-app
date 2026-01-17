import WebSocket from 'ws';
import { logger } from '../../core/utils/logger';
import { VoiceSession } from './types/voice.types';
import { ElevenLabsServerMessage, ToolCallMessage } from './types/elevenlabs.types';
import {
  ClientMessage,
  ServerMessage,
  AudioServerMessage,
  TranscriptServerMessage,
  ErrorCodes,
} from './types/websocket-messages.types';
import { ElevenLabsClient } from './voice.elevenlabs-client';
import { VoiceOrderStateHandler } from './voice.order-state-handler';
import { VoiceTranscriptHandler } from './voice.transcript-handler';
import { VoiceSessionManager } from './voice.session-manager';

export class VoiceMessageHandler {
  private session: VoiceSession;
  private elevenLabsClient: ElevenLabsClient;
  private orderStateHandler: VoiceOrderStateHandler;
  private transcriptHandler: VoiceTranscriptHandler;
  private sessionManager: VoiceSessionManager;

  constructor(
    session: VoiceSession,
    elevenLabsClient: ElevenLabsClient,
    orderStateHandler: VoiceOrderStateHandler,
    transcriptHandler: VoiceTranscriptHandler,
    sessionManager: VoiceSessionManager
  ) {
    this.session = session;
    this.elevenLabsClient = elevenLabsClient;
    this.orderStateHandler = orderStateHandler;
    this.transcriptHandler = transcriptHandler;
    this.sessionManager = sessionManager;
  }

  handleClientMessage(message: ClientMessage): void {
    switch (message.type) {
      case 'audio':
        this.handleClientAudio(message.data);
        break;
      case 'interrupt':
        this.handleClientInterrupt();
        break;
      case 'end_conversation':
        this.handleEndConversation();
        break;
      default:
        logger.warn('Unknown client message type', { type: (message as { type: string }).type });
    }
  }

  private handleClientAudio(audioBase64: string): void {
    if (this.elevenLabsClient.isConnected()) {
      this.elevenLabsClient.sendAudio(audioBase64);
    }
  }

  private handleClientInterrupt(): void {
    if (this.elevenLabsClient.isConnected()) {
      this.elevenLabsClient.sendInterrupt();
    }
  }

  private handleEndConversation(): void {
    this.elevenLabsClient.close();
  }

  async handleElevenLabsMessage(message: ElevenLabsServerMessage): Promise<void> {
    switch (message.type) {
      case 'conversation_initiation_metadata':
        await this.handleConversationInitiated(message.conversation_initiation_metadata_event.conversation_id);
        break;
      case 'audio':
        this.handleAudioResponse(message.audio_event);
        break;
      case 'agent_response':
        if (message.agent_response_event) {
          await this.handleAgentResponse(message.agent_response_event.agent_response);
        }
        break;
      case 'user_transcript':
        if (message.user_transcription_event) {
          await this.handleUserTranscript(message.user_transcription_event.user_transcript);
        }
        break;
      case 'client_tool_call':
        await this.handleToolCall(message as ToolCallMessage);
        break;
      case 'interruption':
        this.handleInterruption();
        break;
      case 'pong':
        // Ping-pong handled, no action needed
        break;
      case 'error':
        this.handleElevenLabsError(message.error);
        break;
      case 'conversation_ended':
        await this.handleConversationEnded(message.conversation_ended_event.reason);
        break;
      default:
        logger.debug('Unhandled ElevenLabs message type', { type: (message as { type: string }).type });
    }
  }

  private async handleConversationInitiated(conversationId: string): Promise<void> {
    this.sessionManager.setElevenLabsConversationId(this.session.id, conversationId);
    logger.info('ElevenLabs conversation initiated', {
      sessionId: this.session.id,
      elevenLabsConversationId: conversationId,
    });
  }

  private handleAudioResponse(audioEvent: { audio_base_64: string; sample_rate?: number }): void {
    const message: AudioServerMessage = {
      type: 'audio',
      data: audioEvent.audio_base_64,
      sampleRate: audioEvent.sample_rate,
    };
    this.sendToClient(message);
  }

  private async handleAgentResponse(text: string): Promise<void> {
    // Save transcript
    await this.transcriptHandler.saveMessage('AI', text);

    // Send to client
    const message: TranscriptServerMessage = {
      type: 'transcript',
      role: 'AI',
      content: text,
      isFinal: true,
    };
    this.sendToClient(message);
  }

  private async handleUserTranscript(text: string): Promise<void> {
    // Save transcript
    await this.transcriptHandler.saveMessage('USER', text);

    // Send to client
    const message: TranscriptServerMessage = {
      type: 'transcript',
      role: 'USER',
      content: text,
      isFinal: true,
    };
    this.sendToClient(message);
  }

  private async handleToolCall(message: ToolCallMessage): Promise<void> {
    const { tool_call_id, tool_name, parameters } = message.client_tool_call;

    logger.info('Processing tool call', {
      sessionId: this.session.id,
      toolName: tool_name,
      parameters,
    });

    try {
      const result = await this.orderStateHandler.handleToolCall(tool_name, parameters);

      // Send result back to ElevenLabs
      this.elevenLabsClient.sendToolResult(tool_call_id, JSON.stringify(result));

      // If tool call resulted in order update, notify client
      if (result.orderUpdate) {
        this.sendToClient({
          type: 'order_update',
          order: result.orderUpdate,
        });
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      logger.error('Tool call failed', {
        sessionId: this.session.id,
        toolName: tool_name,
        error: errorMessage,
      });
      this.elevenLabsClient.sendToolResult(tool_call_id, errorMessage, true);
    }
  }

  private handleInterruption(): void {
    logger.debug('User interruption detected', { sessionId: this.session.id });
  }

  private handleElevenLabsError(error: { message: string; code?: string }): void {
    logger.error('ElevenLabs error', {
      sessionId: this.session.id,
      error: error.message,
      code: error.code,
    });

    this.sendToClient({
      type: 'error',
      code: ErrorCodes.ELEVENLABS_ERROR,
      message: error.message,
    });
  }

  private async handleConversationEnded(reason: string): Promise<void> {
    logger.info('Conversation ended', {
      sessionId: this.session.id,
      reason,
    });

    const duration = this.sessionManager.getSessionDuration(this.session.id);
    const summary = await this.transcriptHandler.endConversation(duration);

    this.sendToClient({
      type: 'conversation_ended',
      summary,
    });

    // Clean up session
    this.sessionManager.removeSession(this.session.id);
  }

  private sendToClient(message: ServerMessage): void {
    if (this.session.clientWs?.readyState === WebSocket.OPEN) {
      this.session.clientWs.send(JSON.stringify(message));
    }
  }
}
