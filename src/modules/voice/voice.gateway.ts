import { Server as HttpServer, IncomingMessage } from 'http';
import WebSocket, { WebSocketServer } from 'ws';
import { URL } from 'url';
import { logger } from '../../core/utils/logger';
import { VoiceSessionManager } from './voice.session-manager';
import { VoiceRepository } from './voice.repository';
import { ElevenLabsClient } from './voice.elevenlabs-client';
import { VoiceMessageHandler } from './voice.message-handler';
import { VoiceOrderStateHandler } from './voice.order-state-handler';
import { VoiceTranscriptHandler } from './voice.transcript-handler';
import { RestaurantAIConfig } from './types/voice.types';
import { ClientMessage, ErrorCodes, ConnectedMessage } from './types/websocket-messages.types';
import { config } from '../../core/config/env.config';

export class VoiceGateway {
  private wss: WebSocketServer;
  private sessionManager: VoiceSessionManager;
  private repository: VoiceRepository;

  constructor(server: HttpServer, sessionManager: VoiceSessionManager) {
    this.sessionManager = sessionManager;
    this.repository = new VoiceRepository();
    this.wss = new WebSocketServer({ noServer: true });

    // Handle WebSocket upgrade requests
    server.on('upgrade', (request, socket, head) => {
      this.handleUpgrade(request, socket as import('net').Socket, head);
    });

    this.wss.on('connection', (ws, request) => {
      this.handleConnection(ws, request);
    });

    logger.info('Voice WebSocket gateway initialized');
  }

  private handleUpgrade(
    request: IncomingMessage,
    socket: import('net').Socket,
    head: Buffer
  ): void {
    const url = new URL(request.url || '', `http://${request.headers.host}`);

    // Only handle /ws/voice path
    if (url.pathname !== '/ws/voice') {
      socket.destroy();
      return;
    }

    // Validate origin in production
    if (config.isProduction) {
      const origin = request.headers.origin;
      const allowedOrigins = config.cors.origin.split(',').map((o) => o.trim());
      if (origin && !allowedOrigins.includes('*') && !allowedOrigins.includes(origin)) {
        logger.warn('WebSocket connection rejected: invalid origin', { origin });
        socket.write('HTTP/1.1 403 Forbidden\r\n\r\n');
        socket.destroy();
        return;
      }
    }

    // Get token from query string
    const token = url.searchParams.get('token');
    if (!token) {
      logger.warn('WebSocket connection rejected: missing token');
      socket.write('HTTP/1.1 401 Unauthorized\r\n\r\n');
      socket.destroy();
      return;
    }

    // Validate session
    const session = this.sessionManager.getSessionByToken(token);
    if (!session) {
      logger.warn('WebSocket connection rejected: invalid or expired token');
      socket.write('HTTP/1.1 401 Unauthorized\r\n\r\n');
      socket.destroy();
      return;
    }

    // Invalidate token to prevent reuse
    this.sessionManager.invalidateToken(token);

    // Upgrade connection
    this.wss.handleUpgrade(request, socket, head, (ws) => {
      // Attach session ID to request for use in connection handler
      (request as IncomingMessage & { sessionId: string }).sessionId = session.id;
      this.wss.emit('connection', ws, request);
    });
  }

  private async handleConnection(
    ws: WebSocket,
    request: IncomingMessage
  ): Promise<void> {
    const sessionId = (request as IncomingMessage & { sessionId?: string }).sessionId;
    if (!sessionId) {
      ws.close(1008, 'Invalid session');
      return;
    }

    const session = this.sessionManager.getSessionById(sessionId);
    if (!session) {
      ws.close(1008, 'Session not found');
      return;
    }

    // Store client WebSocket in session
    this.sessionManager.setClientWebSocket(sessionId, ws);

    logger.info('Voice WebSocket client connected', {
      sessionId,
      orderId: session.orderId,
    });

    try {
      // Get restaurant config for AI
      const restaurantConfig = await this.getRestaurantConfig(session.restaurantId);
      if (!restaurantConfig) {
        this.sendError(ws, ErrorCodes.INTERNAL_ERROR, 'Restaurant configuration not found');
        ws.close(1011, 'Configuration error');
        return;
      }

      // Initialize handlers
      const orderStateHandler = new VoiceOrderStateHandler(session.orderId, session.restaurantId);
      const transcriptHandler = new VoiceTranscriptHandler(session.conversationId, session.orderId);

      // Create ElevenLabs client
      const elevenLabsClient = new ElevenLabsClient(restaurantConfig, {
        onMessage: (message) => {
          messageHandler.handleElevenLabsMessage(message).catch((err) => {
            logger.error('Error handling ElevenLabs message', { error: err.message });
          });
        },
        onClose: () => {
          logger.info('ElevenLabs connection closed', { sessionId });
          if (ws.readyState === WebSocket.OPEN) {
            ws.close(1000, 'Conversation ended');
          }
        },
        onError: (error) => {
          logger.error('ElevenLabs connection error', { sessionId, error: error.message });
          this.sendError(ws, ErrorCodes.ELEVENLABS_ERROR, 'Voice service connection error');
        },
      });

      // Create message handler
      const messageHandler = new VoiceMessageHandler(
        session,
        elevenLabsClient,
        orderStateHandler,
        transcriptHandler,
        this.sessionManager
      );

      // Connect to ElevenLabs
      await elevenLabsClient.connect();

      // Store ElevenLabs WebSocket in session
      const elWs = elevenLabsClient.getWebSocket();
      if (elWs) {
        this.sessionManager.setElevenLabsWebSocket(sessionId, elWs);
      }

      // Get order number
      const order = await this.repository.findOrderByIdSimple(session.orderId);

      // Send connected message to client
      const connectedMessage: ConnectedMessage = {
        type: 'connected',
        sessionId: session.id,
        conversationId: session.conversationId,
        orderId: session.orderId,
        orderNumber: order?.orderNumber || 'Unknown',
      };
      ws.send(JSON.stringify(connectedMessage));

      // Handle incoming client messages
      ws.on('message', (data, isBinary) => {
        try {
          if (isBinary) {
            // Binary data is audio - forward directly
            const audioBase64 = (data as Buffer).toString('base64');
            elevenLabsClient.sendAudio(audioBase64);
          } else {
            // JSON message
            const message = JSON.parse(data.toString()) as ClientMessage;
            messageHandler.handleClientMessage(message);
          }
        } catch (error) {
          logger.error('Error processing client message', {
            sessionId,
            error: error instanceof Error ? error.message : 'Unknown error',
          });
          this.sendError(ws, ErrorCodes.INVALID_MESSAGE, 'Invalid message format');
        }
      });

      // Handle client disconnect
      ws.on('close', async (code, reason) => {
        logger.info('Voice WebSocket client disconnected', {
          sessionId,
          code,
          reason: reason.toString(),
        });

        elevenLabsClient.close();

        // End conversation if not already ended
        const duration = this.sessionManager.getSessionDuration(sessionId);
        await transcriptHandler.endConversation(duration);

        this.sessionManager.removeSession(sessionId);
      });

      ws.on('error', (error) => {
        logger.error('Voice WebSocket client error', {
          sessionId,
          error: error.message,
        });
      });
    } catch (error) {
      logger.error('Error initializing voice session', {
        sessionId,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      this.sendError(ws, ErrorCodes.CONNECTION_FAILED, 'Failed to initialize voice session');
      ws.close(1011, 'Initialization error');
      this.sessionManager.removeSession(sessionId);
    }
  }

  private async getRestaurantConfig(restaurantId: string): Promise<RestaurantAIConfig | null> {
    const restaurant = await this.repository.findRestaurantWithMenuAndZones(restaurantId);

    if (!restaurant) return null;

    // Build menu summary
    const menuSummary = restaurant.menuCategories
      .map((category) => {
        const items = category.menuItems
          .map((item) => `${item.name} ($${Number(item.basePrice).toFixed(2)})`)
          .join(', ');
        return `${category.name}: ${items}`;
      })
      .join('\n');

    return {
      restaurantId: restaurant.id,
      restaurantName: restaurant.name,
      greeting:
        restaurant.aiGreetingMessage ||
        `Welcome to ${restaurant.name}! How can I help you with your order today?`,
      voiceId: restaurant.aiVoiceId || undefined,
      menuSummary: menuSummary || 'Menu not available',
      deliveryZones: restaurant.deliveryZones.map((z) => z.zipCode),
      knowledgeBaseId: restaurant.aiKnowledgeBaseId || undefined,
    };
  }

  private sendError(ws: WebSocket, code: string, message: string): void {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(
        JSON.stringify({
          type: 'error',
          code,
          message,
        })
      );
    }
  }

  getSessionManager(): VoiceSessionManager {
    return this.sessionManager;
  }

  shutdown(): void {
    this.sessionManager.shutdown();

    // Close all connected clients
    this.wss.clients.forEach((client) => {
      if (client.readyState === WebSocket.OPEN) {
        client.close(1001, 'Server shutting down');
      }
    });

    this.wss.close();
    logger.info('Voice gateway shut down');
  }
}
