import { Conversation, ConversationMessage, MessageRole } from '@prisma/client';
import { NotFoundError, ConflictError, ForbiddenError } from '../../core/errors/app-error';
import { ConversationsRepository } from './conversations.repository';
import { CreateConversationDto } from './dto/create-conversation.dto';
import { AddMessageDto } from './dto/add-message.dto';
import { EndConversationDto } from './dto/end-conversation.dto';
import { ConversationWithMessages } from './types/conversation.types';
import { prisma } from '../../core/database/prisma.client';

export class ConversationsService {
  private repository: ConversationsRepository;

  constructor() {
    this.repository = new ConversationsRepository();
  }

  async create(data: CreateConversationDto): Promise<Conversation> {
    // Verify order exists
    const order = await prisma.order.findUnique({
      where: { id: data.orderId },
    });

    if (!order) {
      throw new NotFoundError('Order not found');
    }

    // Check if conversation already exists for this order
    const existing = await this.repository.findByOrderId(data.orderId);
    if (existing) {
      throw new ConflictError('Conversation already exists for this order');
    }

    return this.repository.create(data);
  }

  async addMessage(conversationId: string, data: AddMessageDto): Promise<ConversationMessage> {
    // Verify conversation exists
    const conversation = await this.repository.findById(conversationId);

    if (!conversation) {
      throw new NotFoundError('Conversation not found');
    }

    // Don't allow adding messages to ended conversations
    if (conversation.endedAt) {
      throw new ConflictError('Cannot add messages to an ended conversation');
    }

    return this.repository.addMessage({
      conversationId,
      role: data.role as MessageRole,
      content: data.content,
      audioUrl: data.audioUrl,
      audioDuration: data.audioDuration,
    });
  }

  async endConversation(conversationId: string, data: EndConversationDto): Promise<Conversation> {
    const conversation = await this.repository.findById(conversationId);

    if (!conversation) {
      throw new NotFoundError('Conversation not found');
    }

    if (conversation.endedAt) {
      throw new ConflictError('Conversation has already ended');
    }

    return this.repository.endConversation(conversationId, data.duration);
  }

  async getById(conversationId: string): Promise<ConversationWithMessages> {
    const conversation = await this.repository.findById(conversationId);

    if (!conversation) {
      throw new NotFoundError('Conversation not found');
    }

    return conversation;
  }

  async verifyConversationAccess(conversationId: string, userId: string): Promise<void> {
    const conversation = await this.repository.findById(conversationId);

    if (!conversation) {
      throw new NotFoundError('Conversation not found');
    }

    // Get the order and check restaurant ownership
    const order = await prisma.order.findUnique({
      where: { id: conversation.orderId },
      include: { restaurant: true },
    });

    if (!order) {
      throw new NotFoundError('Order not found');
    }

    if (order.restaurant.ownerId !== userId) {
      throw new ForbiddenError('Not authorized to access this conversation');
    }
  }
}
