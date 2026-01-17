import WebSocket from 'ws';
import { Order, Conversation, Restaurant } from '@prisma/client';

export interface VoiceSession {
  id: string;
  token: string;
  restaurantId: string;
  orderId: string;
  conversationId: string;
  createdAt: Date;
  expiresAt: Date;
  clientWs?: WebSocket;
  elevenLabsWs?: WebSocket;
  elevenLabsConversationId?: string;
  startTime?: Date;
}

export interface SessionInitRequest {
  restaurantId: string;
  customerId?: string;
}

export interface SessionInitResponse {
  sessionToken: string;
  websocketUrl: string;
  orderId: string;
  conversationId: string;
  orderNumber: string;
  expiresAt: string;
}

export interface RestaurantAIConfig {
  restaurantId: string;
  restaurantName: string;
  greeting: string;
  voiceId?: string;
  menuSummary: string;
  deliveryZones: string[];
  knowledgeBaseId?: string;
}

export interface OrderUpdate {
  orderId: string;
  items: Array<{
    id: string;
    name: string;
    quantity: number;
    unitPrice: number;
    totalPrice: number;
    modifiers: string[];
    specialInstructions?: string;
  }>;
  subtotal: number;
  tax: number;
  deliveryFee: number;
  total: number;
  orderType?: 'PICKUP' | 'DELIVERY';
  status: string;
}

export interface ConversationSummary {
  conversationId: string;
  orderId: string;
  orderNumber: string;
  duration: number;
  messageCount: number;
  orderStatus: string;
  total: number;
}

export interface VoiceSessionWithOrder extends VoiceSession {
  order: Order;
  conversation: Conversation;
  restaurant: Restaurant;
}
