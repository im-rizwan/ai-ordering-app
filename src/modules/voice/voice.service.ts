import { NotFoundError, BadRequestError } from '../../core/errors/app-error';
import { logger } from '../../core/utils/logger';
import { VoiceSessionManager } from './voice.session-manager';
import { VoiceRepository } from './voice.repository';
import { SessionInitRequest, SessionInitResponse } from './types/voice.types';
import { config } from '../../core/config/env.config';

export class VoiceService {
  private sessionManager: VoiceSessionManager;
  private repository: VoiceRepository;

  constructor(sessionManager: VoiceSessionManager) {
    this.sessionManager = sessionManager;
    this.repository = new VoiceRepository();
  }

  async initializeSession(
    data: SessionInitRequest,
    metadata: { userAgent?: string; ipAddress?: string }
  ): Promise<SessionInitResponse> {
    // Verify restaurant exists and is active
    const restaurant = await this.repository.findRestaurantById(data.restaurantId);

    if (!restaurant) {
      throw new NotFoundError('Restaurant not found');
    }

    if (!restaurant.isActive) {
      throw new BadRequestError('Restaurant is not currently accepting orders');
    }

    // Generate order number
    const orderNumber = await this.generateOrderNumber();

    // Create order and conversation in a transaction
    const { order, conversation } = await this.repository.createOrderWithConversation(
      {
        restaurantId: data.restaurantId,
        customerId: data.customerId,
        orderNumber,
      },
      {
        userAgent: metadata.userAgent,
        ipAddress: metadata.ipAddress,
      }
    );

    // Create session
    const session = this.sessionManager.createSession({
      restaurantId: data.restaurantId,
      orderId: order.id,
      conversationId: conversation.id,
    });

    // Build WebSocket URL
    const wsProtocol = config.isProduction ? 'wss' : 'ws';
    const host = config.isProduction ? 'your-domain.com' : `localhost:${config.port}`;
    const websocketUrl = `${wsProtocol}://${host}/ws/voice?token=${session.token}`;

    logger.info('Voice session initialized', {
      sessionId: session.id,
      orderId: order.id,
      orderNumber,
      restaurantId: data.restaurantId,
    });

    return {
      sessionToken: session.token,
      websocketUrl,
      orderId: order.id,
      conversationId: conversation.id,
      orderNumber,
      expiresAt: session.expiresAt.toISOString(),
    };
  }

  private async generateOrderNumber(): Promise<string> {
    const lastOrderNumber = await this.repository.getLastOrderNumber();

    if (!lastOrderNumber) {
      return 'ORD-1001';
    }

    const lastNumber = parseInt(lastOrderNumber.replace('ORD-', ''), 10);
    return `ORD-${lastNumber + 1}`;
  }
}
