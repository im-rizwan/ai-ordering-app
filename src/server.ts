import http from 'http';
import { createApp } from './app';
import { config } from './core/config/env.config';
import { logger } from './core/utils/logger';
import { connectDatabase, disconnectDatabase } from './core/database/prisma.client';
import { VoiceSessionManager } from './modules/voice/voice.session-manager';
import { VoiceGateway } from './modules/voice/voice.gateway';
import { registerVoiceEventHandlers } from './modules/voice/voice.event-handlers';

// Create session manager for voice ordering
const sessionManager = new VoiceSessionManager();

const app = createApp({ sessionManager });
const server = http.createServer(app);

// Initialize voice WebSocket gateway
let voiceGateway: VoiceGateway;

// Track active connections
let isShuttingDown = false;

const startServer = async (): Promise<void> => {
  try {
    // Connect to database first
    await connectDatabase();

    // Register voice event handlers for knowledge base sync
    registerVoiceEventHandlers();

    // Initialize voice WebSocket gateway
    voiceGateway = new VoiceGateway(server, sessionManager);

    // Start HTTP server
    server.listen(config.port, () => {
      logger.info(`🚀 Server running in ${config.env} mode on port ${config.port}`);
      logger.info(`📚 API Documentation: http://localhost:${config.port}/api-docs`);
      logger.info(`🏥 Health Check: http://localhost:${config.port}/health`);
      logger.info(`🎤 Voice WebSocket: ws://localhost:${config.port}/ws/voice`);
    });
  } catch (error) {
    logger.error('Failed to start server', { error });
    process.exit(1);
  }
};

const gracefulShutdown = async (signal: string): Promise<void> => {
  if (isShuttingDown) {
    return;
  }

  isShuttingDown = true;
  logger.info(`${signal} received, starting graceful shutdown`);

  // Shutdown voice gateway first
  if (voiceGateway) {
    voiceGateway.shutdown();
    logger.info('Voice gateway shut down');
  }

  // Stop accepting new connections
  server.close(async () => {
    logger.info('HTTP server closed');

    try {
      // Disconnect database
      await disconnectDatabase();
      logger.info('✅ Graceful shutdown completed');
      process.exit(0);
    } catch (error) {
      logger.error('Error during shutdown', { error });
      process.exit(1);
    }
  });

  // Force shutdown after 30 seconds
  setTimeout(() => {
    logger.error('Forced shutdown after timeout');
    process.exit(1);
  }, 30000);
};

// Handle termination signals
process.on('SIGTERM', () => void gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => void gracefulShutdown('SIGINT'));

// Handle uncaught errors
process.on('unhandledRejection', (reason: unknown) => {
  logger.error('Unhandled Rejection', { reason });
  void gracefulShutdown('unhandledRejection');
});

process.on('uncaughtException', (error: Error) => {
  logger.error('Uncaught Exception', { error: error.message, stack: error.stack });
  void gracefulShutdown('uncaughtException');
});

void startServer();
