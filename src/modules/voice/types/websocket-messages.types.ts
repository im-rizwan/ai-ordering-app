import { OrderUpdate, ConversationSummary } from './voice.types';

// Client → Server Messages
export type ClientMessage =
  | AudioClientMessage
  | InterruptClientMessage
  | EndConversationMessage;

export interface AudioClientMessage {
  type: 'audio';
  data: string; // base64 encoded audio
}

export interface InterruptClientMessage {
  type: 'interrupt';
}

export interface EndConversationMessage {
  type: 'end_conversation';
}

// Server → Client Messages
export type ServerMessage =
  | ConnectedMessage
  | AudioServerMessage
  | TranscriptServerMessage
  | OrderUpdateMessage
  | ConversationEndedMessage
  | ErrorServerMessage;

export interface ConnectedMessage {
  type: 'connected';
  sessionId: string;
  conversationId: string;
  orderId: string;
  orderNumber: string;
}

export interface AudioServerMessage {
  type: 'audio';
  data: string; // base64 encoded audio
  sampleRate?: number;
}

export interface TranscriptServerMessage {
  type: 'transcript';
  role: 'AI' | 'USER';
  content: string;
  isFinal: boolean;
}

export interface OrderUpdateMessage {
  type: 'order_update';
  order: OrderUpdate;
}

export interface ConversationEndedMessage {
  type: 'conversation_ended';
  summary: ConversationSummary;
}

export interface ErrorServerMessage {
  type: 'error';
  code: string;
  message: string;
}

// Error codes
export const ErrorCodes = {
  INVALID_TOKEN: 'INVALID_TOKEN',
  SESSION_EXPIRED: 'SESSION_EXPIRED',
  CONNECTION_FAILED: 'CONNECTION_FAILED',
  ELEVENLABS_ERROR: 'ELEVENLABS_ERROR',
  INTERNAL_ERROR: 'INTERNAL_ERROR',
  INVALID_MESSAGE: 'INVALID_MESSAGE',
  ORDER_ERROR: 'ORDER_ERROR',
} as const;

export type ErrorCode = typeof ErrorCodes[keyof typeof ErrorCodes];
