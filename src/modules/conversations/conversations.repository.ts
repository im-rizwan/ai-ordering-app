import { prisma } from '../../core/database/prisma.client';
import { Conversation, ConversationMessage } from '@prisma/client';
import {
  CreateConversationData,
  AddMessageData,
  ConversationWithMessages,
} from './types/conversation.types';

export class ConversationsRepository {
  async create(data: CreateConversationData): Promise<Conversation> {
    return prisma.conversation.create({
      data,
    });
  }

  async findById(id: string): Promise<ConversationWithMessages | null> {
    return prisma.conversation.findUnique({
      where: { id },
      include: {
        transcript: {
          orderBy: { timestamp: 'asc' },
        },
      },
    });
  }

  async findByOrderId(orderId: string): Promise<Conversation | null> {
    return prisma.conversation.findUnique({
      where: { orderId },
    });
  }

  async addMessage(data: AddMessageData): Promise<ConversationMessage> {
    return prisma.conversationMessage.create({
      data: {
        conversationId: data.conversationId,
        role: data.role,
        content: data.content,
        audioUrl: data.audioUrl,
        audioDuration: data.audioDuration,
      },
    });
  }

  async endConversation(id: string, duration?: number): Promise<Conversation> {
    const endedAt = new Date();

    // If no duration provided, calculate from startedAt
    const conversation = await prisma.conversation.findUnique({
      where: { id },
    });

    const calculatedDuration =
      duration ?? Math.floor((endedAt.getTime() - (conversation?.startedAt?.getTime() ?? endedAt.getTime())) / 1000);

    return prisma.conversation.update({
      where: { id },
      data: {
        endedAt,
        duration: calculatedDuration,
      },
    });
  }

  async getOrderIdFromConversation(conversationId: string): Promise<string | null> {
    const conversation = await prisma.conversation.findUnique({
      where: { id: conversationId },
      select: { orderId: true },
    });
    return conversation?.orderId ?? null;
  }
}
