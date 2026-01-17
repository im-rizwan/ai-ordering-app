// Core exports
export { VoiceGateway } from './voice.gateway';
export { VoiceSessionManager } from './voice.session-manager';
export { VoiceService } from './voice.service';
export { VoiceController } from './voice.controller';
export { VoiceRepository } from './voice.repository';
export { VoiceKnowledgeBaseService } from './voice.knowledge-base.service';
export { createVoiceRoutes } from './voice.routes';
export { registerVoiceEventHandlers } from './voice.event-handlers';

// Type exports - using explicit re-exports to avoid naming conflicts
export type {
  VoiceSession,
  SessionInitRequest,
  SessionInitResponse,
  RestaurantAIConfig,
  OrderUpdate,
  ConversationSummary,
  VoiceSessionWithOrder,
} from './types/voice.types';

export type {
  ElevenLabsConfig,
  ElevenLabsServerMessage,
  ConversationInitiatedMessage,
  AudioMessage,
  TranscriptMessage,
  InterruptionMessage,
  ToolCallMessage,
  ToolCallResultConfirmation,
  PongMessage,
  ErrorMessage,
  ConversationEndedMessage as ElevenLabsConversationEndedMessage,
  AudioInputMessage,
  PingMessage,
  InterruptSignal,
  ToolCallResultMessage,
  ConversationInitMessage,
  ToolDefinition,
} from './types/elevenlabs.types';

export { VOICE_ORDER_TOOLS } from './types/elevenlabs.types';

export type {
  ClientMessage,
  AudioClientMessage,
  InterruptClientMessage,
  EndConversationMessage,
  ServerMessage,
  ConnectedMessage,
  AudioServerMessage,
  TranscriptServerMessage,
  OrderUpdateMessage,
  ConversationEndedMessage as WebSocketConversationEndedMessage,
  ErrorServerMessage,
  ErrorCode,
} from './types/websocket-messages.types';

export { ErrorCodes } from './types/websocket-messages.types';
