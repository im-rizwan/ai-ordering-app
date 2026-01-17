import crypto from 'crypto';
import WebSocket from 'ws';
import { VoiceSession } from './types/voice.types';
import { logger } from '../../core/utils/logger';

const SESSION_TIMEOUT_MS = 30 * 60 * 1000; // 30 minutes
const CLEANUP_INTERVAL_MS = 60 * 1000; // 1 minute

export class VoiceSessionManager {
  private sessions: Map<string, VoiceSession> = new Map();
  private tokenToSessionId: Map<string, string> = new Map();
  private cleanupInterval: NodeJS.Timeout | null = null;

  constructor() {
    this.startCleanupInterval();
  }

  private startCleanupInterval(): void {
    this.cleanupInterval = setInterval(() => {
      this.cleanupExpiredSessions();
    }, CLEANUP_INTERVAL_MS);
  }

  private cleanupExpiredSessions(): void {
    const now = new Date();
    let cleanedCount = 0;

    for (const [sessionId, session] of this.sessions) {
      if (session.expiresAt < now) {
        this.removeSession(sessionId);
        cleanedCount++;
      }
    }

    if (cleanedCount > 0) {
      logger.info(`Cleaned up ${cleanedCount} expired voice sessions`);
    }
  }

  generateToken(): string {
    return crypto.randomBytes(32).toString('hex');
  }

  createSession(params: {
    restaurantId: string;
    orderId: string;
    conversationId: string;
  }): VoiceSession {
    const sessionId = crypto.randomUUID();
    const token = this.generateToken();
    const now = new Date();

    const session: VoiceSession = {
      id: sessionId,
      token,
      restaurantId: params.restaurantId,
      orderId: params.orderId,
      conversationId: params.conversationId,
      createdAt: now,
      expiresAt: new Date(now.getTime() + SESSION_TIMEOUT_MS),
    };

    this.sessions.set(sessionId, session);
    this.tokenToSessionId.set(token, sessionId);

    logger.info('Voice session created', {
      sessionId,
      restaurantId: params.restaurantId,
      orderId: params.orderId,
    });

    return session;
  }

  getSessionByToken(token: string): VoiceSession | undefined {
    const sessionId = this.tokenToSessionId.get(token);
    if (!sessionId) return undefined;

    const session = this.sessions.get(sessionId);
    if (!session) return undefined;

    // Check if expired
    if (session.expiresAt < new Date()) {
      this.removeSession(sessionId);
      return undefined;
    }

    return session;
  }

  getSessionById(sessionId: string): VoiceSession | undefined {
    const session = this.sessions.get(sessionId);
    if (!session) return undefined;

    // Check if expired
    if (session.expiresAt < new Date()) {
      this.removeSession(sessionId);
      return undefined;
    }

    return session;
  }

  updateSession(sessionId: string, updates: Partial<VoiceSession>): VoiceSession | undefined {
    const session = this.sessions.get(sessionId);
    if (!session) return undefined;

    const updatedSession = { ...session, ...updates };
    this.sessions.set(sessionId, updatedSession);

    return updatedSession;
  }

  setClientWebSocket(sessionId: string, ws: WebSocket): void {
    const session = this.sessions.get(sessionId);
    if (session) {
      session.clientWs = ws;
      session.startTime = new Date();
    }
  }

  setElevenLabsWebSocket(sessionId: string, ws: WebSocket): void {
    const session = this.sessions.get(sessionId);
    if (session) {
      session.elevenLabsWs = ws;
    }
  }

  setElevenLabsConversationId(sessionId: string, conversationId: string): void {
    const session = this.sessions.get(sessionId);
    if (session) {
      session.elevenLabsConversationId = conversationId;
    }
  }

  removeSession(sessionId: string): void {
    const session = this.sessions.get(sessionId);
    if (!session) return;

    // Close WebSocket connections
    if (session.clientWs && session.clientWs.readyState === WebSocket.OPEN) {
      session.clientWs.close(1000, 'Session ended');
    }
    if (session.elevenLabsWs && session.elevenLabsWs.readyState === WebSocket.OPEN) {
      session.elevenLabsWs.close(1000, 'Session ended');
    }

    // Remove from maps
    this.tokenToSessionId.delete(session.token);
    this.sessions.delete(sessionId);

    logger.info('Voice session removed', { sessionId });
  }

  invalidateToken(token: string): void {
    const sessionId = this.tokenToSessionId.get(token);
    if (sessionId) {
      // Remove token mapping but keep session
      this.tokenToSessionId.delete(token);
    }
  }

  getSessionDuration(sessionId: string): number {
    const session = this.sessions.get(sessionId);
    if (!session || !session.startTime) return 0;

    return Math.floor((Date.now() - session.startTime.getTime()) / 1000);
  }

  getActiveSessions(): number {
    return this.sessions.size;
  }

  shutdown(): void {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
      this.cleanupInterval = null;
    }

    // Close all sessions
    for (const sessionId of this.sessions.keys()) {
      this.removeSession(sessionId);
    }

    logger.info('Voice session manager shut down');
  }
}
