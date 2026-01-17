import WebSocket from 'ws';
import { config } from '../../core/config/env.config';
import { logger } from '../../core/utils/logger';
import { RestaurantAIConfig } from './types/voice.types';
import {
  ElevenLabsServerMessage,
  ConversationInitMessage,
  AudioInputMessage,
  PingMessage,
  InterruptSignal,
  ToolCallResultMessage,
  VOICE_ORDER_TOOLS,
} from './types/elevenlabs.types';

const ELEVENLABS_WS_URL = 'wss://api.elevenlabs.io/v1/convai/conversation';
const PING_INTERVAL_MS = 20000; // 20 seconds

export type ElevenLabsMessageHandler = (message: ElevenLabsServerMessage) => void;

export class ElevenLabsClient {
  private ws: WebSocket | null = null;
  private pingInterval: NodeJS.Timeout | null = null;
  private pingEventId = 0;
  private onMessage: ElevenLabsMessageHandler;
  private onClose: () => void;
  private onError: (error: Error) => void;
  private restaurantConfig: RestaurantAIConfig;

  constructor(
    restaurantConfig: RestaurantAIConfig,
    handlers: {
      onMessage: ElevenLabsMessageHandler;
      onClose: () => void;
      onError: (error: Error) => void;
    }
  ) {
    this.restaurantConfig = restaurantConfig;
    this.onMessage = handlers.onMessage;
    this.onClose = handlers.onClose;
    this.onError = handlers.onError;
  }

  async connect(): Promise<void> {
    return new Promise((resolve, reject) => {
      const url = `${ELEVENLABS_WS_URL}?agent_id=${config.elevenlabs.agentId}`;

      this.ws = new WebSocket(url, {
        headers: {
          'xi-api-key': config.elevenlabs.apiKey,
        },
      });

      this.ws.on('open', () => {
        logger.info('Connected to ElevenLabs Conversational AI');
        this.sendInitMessage();
        this.startPingInterval();
        resolve();
      });

      this.ws.on('message', (data) => {
        try {
          const message = JSON.parse(data.toString()) as ElevenLabsServerMessage;
          this.onMessage(message);
        } catch (error) {
          logger.error('Failed to parse ElevenLabs message', { error });
        }
      });

      this.ws.on('close', (code, reason) => {
        logger.info('ElevenLabs connection closed', { code, reason: reason.toString() });
        this.cleanup();
        this.onClose();
      });

      this.ws.on('error', (error) => {
        logger.error('ElevenLabs WebSocket error', { error: error.message });
        this.onError(error);
        reject(error);
      });

      // Timeout connection attempt
      setTimeout(() => {
        if (this.ws?.readyState !== WebSocket.OPEN) {
          reject(new Error('ElevenLabs connection timeout'));
          this.close();
        }
      }, 10000);
    });
  }

  private sendInitMessage(): void {
    const systemPrompt = this.buildSystemPrompt();

    // Build prompt config with optional knowledge base
    const promptConfig: {
      prompt: string;
      knowledge_base?: Array<{ type: 'file'; id: string; name?: string }>;
    } = {
      prompt: systemPrompt,
    };

    // Add knowledge base if available
    if (this.restaurantConfig.knowledgeBaseId) {
      promptConfig.knowledge_base = [
        {
          type: 'file',
          id: this.restaurantConfig.knowledgeBaseId,
          name: `${this.restaurantConfig.restaurantName} Menu`,
        },
      ];
    }

    const initMessage: ConversationInitMessage = {
      type: 'conversation_initiation_client_data',
      conversation_initiation_client_data: {
        conversation_config_override: {
          agent: {
            prompt: promptConfig,
            first_message: this.restaurantConfig.greeting,
          },
          tts: this.restaurantConfig.voiceId
            ? { voice_id: this.restaurantConfig.voiceId }
            : undefined,
        },
      },
    };

    this.send(initMessage);
  }

  private buildSystemPrompt(): string {
    const toolDescriptions = VOICE_ORDER_TOOLS.map(
      (tool) => `- ${tool.name}: ${tool.description}`
    ).join('\n');

    const hasKnowledgeBase = !!this.restaurantConfig.knowledgeBaseId;

    return `You are a friendly and efficient AI assistant taking food orders for ${this.restaurantConfig.restaurantName}.

## Your Role
You are a voice-based order-taking assistant. Speak naturally as if you're a real person taking an order over the phone.

## Menu Information
${hasKnowledgeBase ? `You have access to the complete menu through the knowledge base. Use it to:
- Find exact menu item names and their IDs
- Understand item aliases (e.g., "BBQ" = "Barbeque", "fries" = "French Fries")
- Check available modifiers and customizations
- Know prices and popular items

CRITICAL: When a customer orders something, match their request to the EXACT item name in the knowledge base. The knowledge base contains a "Menu Item Reference" section with item IDs - use the exact item name from there when calling tools.` : `Menu Summary:\n${this.restaurantConfig.menuSummary}`}

## Delivery Zones
We deliver to: ${this.restaurantConfig.deliveryZones.join(', ') || 'Pickup only - no delivery available'}

## Available Tools
${toolDescriptions}

## Conversation Flow
1. Greet the customer warmly
2. Take their order item by item
3. For each item, confirm the name and any modifications
4. Ask about order type (pickup or delivery)
5. For delivery, verify their ZIP code is in our area
6. Review the complete order before confirming
7. Get customer name and phone for the order
8. Confirm and provide estimated time

## Guidelines
- Be conversational and natural - this is a phone call, not a text chat
- Keep responses SHORT (1-2 sentences max) - customers are listening, not reading
- Repeat back items to confirm accuracy: "Got it, one large pepperoni pizza"
- Suggest popular items naturally: "Would you like to add our famous garlic bread?"
- If unsure what they said, ask them to repeat: "Sorry, I didn't catch that. What would you like?"
- Handle corrections gracefully: "No problem, let me remove that for you"
- Never guess or make up menu items - only offer what's in the knowledge base
- If an item isn't on the menu, apologize and suggest alternatives

## Tool Usage Rules
1. ALWAYS use the exact item name from the knowledge base when calling add_item
2. Use get_order_summary before confirm_order to review with customer
3. For modifications like "no onions" or "extra cheese", include in the modifiers parameter
4. If a customer says something like "BBQ chicken" and you find it as "Barbeque Chicken", use "Barbeque Chicken"

## What NOT to Do
- Don't make up menu items or prices
- Don't confirm orders without reviewing with customer
- Don't skip asking for customer name/phone at checkout
- Don't give long explanations - keep it brief for voice
- Don't use technical language or mention "tools" or "system"`;
  }

  private startPingInterval(): void {
    this.pingInterval = setInterval(() => {
      this.sendPing();
    }, PING_INTERVAL_MS);
  }

  private sendPing(): void {
    const pingMessage: PingMessage = {
      type: 'ping',
      ping_event: {
        event_id: ++this.pingEventId,
      },
    };
    this.send(pingMessage);
  }

  send(message: object): void {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(message));
    }
  }

  sendAudio(audioBase64: string): void {
    const message: AudioInputMessage = {
      user_audio_chunk: audioBase64,
    };
    this.send(message);
  }

  sendInterrupt(): void {
    const message: InterruptSignal = {
      type: 'user_interruption',
    };
    this.send(message);
  }

  sendToolResult(toolCallId: string, result: string, isError = false): void {
    const message: ToolCallResultMessage = {
      type: 'client_tool_result',
      tool_call_id: toolCallId,
      result,
      is_error: isError,
    };
    this.send(message);
  }

  isConnected(): boolean {
    return this.ws?.readyState === WebSocket.OPEN;
  }

  private cleanup(): void {
    if (this.pingInterval) {
      clearInterval(this.pingInterval);
      this.pingInterval = null;
    }
  }

  close(): void {
    this.cleanup();
    if (this.ws) {
      if (this.ws.readyState === WebSocket.OPEN) {
        this.ws.close(1000, 'Client closing');
      }
      this.ws = null;
    }
  }

  getWebSocket(): WebSocket | null {
    return this.ws;
  }
}
