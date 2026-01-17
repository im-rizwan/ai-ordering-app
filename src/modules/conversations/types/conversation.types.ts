import { Conversation, ConversationMessage, MessageRole } from '@prisma/client';

export interface ConversationWithMessages extends Conversation {
  transcript: ConversationMessage[];
}

export interface CreateConversationData {
  orderId: string;
  conversationId?: string;
  userAgent?: string;
  ipAddress?: string;
}

export interface AddMessageData {
  conversationId: string;
  role: MessageRole;
  content: string;
  audioUrl?: string;
  audioDuration?: number;
}

export interface EndConversationData {
  duration?: number;
}
