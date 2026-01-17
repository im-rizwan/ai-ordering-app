import { MessageRole } from '@prisma/client';
import { logger } from '../../core/utils/logger';
import { VoiceRepository } from './voice.repository';
import { ConversationSummary } from './types/voice.types';

export class VoiceTranscriptHandler {
  private conversationId: string;
  private orderId: string;
  private repository: VoiceRepository;
  private messageCount = 0;

  constructor(conversationId: string, orderId: string) {
    this.conversationId = conversationId;
    this.orderId = orderId;
    this.repository = new VoiceRepository();
  }

  async saveMessage(role: 'AI' | 'USER' | 'SYSTEM', content: string): Promise<void> {
    try {
      await this.repository.createConversationMessage(
        this.conversationId,
        role as MessageRole,
        content
      );

      this.messageCount++;

      logger.debug('Saved conversation message', {
        conversationId: this.conversationId,
        role,
        contentLength: content.length,
      });
    } catch (error) {
      logger.error('Failed to save conversation message', {
        conversationId: this.conversationId,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  }

  async endConversation(durationSeconds: number): Promise<ConversationSummary> {
    try {
      // Update conversation with duration and end time
      await this.repository.endConversation(this.conversationId, durationSeconds);

      // Get order details for summary
      const order = await this.repository.findOrderById(this.orderId);

      if (!order) {
        throw new Error('Order not found');
      }

      // Get message count if we don't have it locally
      if (this.messageCount === 0) {
        const count = await this.repository.getConversationMessageCount(this.conversationId);
        this.messageCount = count;
      }

      logger.info('Conversation ended', {
        conversationId: this.conversationId,
        duration: durationSeconds,
        messageCount: this.messageCount,
        orderStatus: order.status,
      });

      return {
        conversationId: this.conversationId,
        orderId: this.orderId,
        orderNumber: order.orderNumber,
        duration: durationSeconds,
        messageCount: this.messageCount,
        orderStatus: order.status,
        total: Number(order.total),
      };
    } catch (error) {
      logger.error('Failed to end conversation', {
        conversationId: this.conversationId,
        error: error instanceof Error ? error.message : 'Unknown error',
      });

      // Return a basic summary even on error
      return {
        conversationId: this.conversationId,
        orderId: this.orderId,
        orderNumber: 'Unknown',
        duration: durationSeconds,
        messageCount: this.messageCount,
        orderStatus: 'PENDING',
        total: 0,
      };
    }
  }

  async setElevenLabsConversationId(elevenLabsConversationId: string): Promise<void> {
    try {
      await this.repository.updateConversationElevenLabsId(
        this.conversationId,
        elevenLabsConversationId
      );
    } catch (error) {
      logger.error('Failed to set ElevenLabs conversation ID', {
        conversationId: this.conversationId,
        elevenLabsConversationId,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  }

  getMessageCount(): number {
    return this.messageCount;
  }
}
