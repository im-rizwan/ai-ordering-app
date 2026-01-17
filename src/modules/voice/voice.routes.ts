import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { VoiceController } from './voice.controller';
import { VoiceSessionManager } from './voice.session-manager';
import { validate } from '../../core/middleware/validator';
import { initSessionSchema } from './dto/init-session.dto';

// Rate limiter for session initialization
const sessionInitLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 5, // 5 requests per minute per IP
  message: {
    success: false,
    error: {
      code: 'RATE_LIMIT_EXCEEDED',
      message: 'Too many session requests, please try again later.',
    },
  },
  standardHeaders: true,
  legacyHeaders: false,
});

export const createVoiceRoutes = (sessionManager: VoiceSessionManager): Router => {
  const router = Router();
  const controller = new VoiceController(sessionManager);

  /**
   * @openapi
   * /v1/voice/session:
   *   post:
   *     tags:
   *       - Voice
   *     summary: Initialize a voice ordering session
   *     description: |
   *       Creates a new pending order and conversation record, then returns a session token
   *       and WebSocket URL for the voice ordering connection.
   *
   *       **Session Lifecycle:**
   *       1. Call this endpoint to initialize a session
   *       2. Connect to the returned `websocketUrl` with the `token` query parameter
   *       3. Audio streams bidirectionally through the WebSocket
   *       4. AI processes voice commands to manage the order
   *       5. Session expires after 30 minutes or when explicitly closed
   *
   *       **WebSocket Protocol:**
   *       - Binary messages: Audio data (send raw audio bytes)
   *       - JSON messages: `{type: 'interrupt'}` or `{type: 'end_conversation'}`
   *       - Server sends: audio chunks, transcripts, order updates, errors
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             type: object
   *             required:
   *               - restaurantId
   *             properties:
   *               restaurantId:
   *                 type: string
   *                 description: The ID of the restaurant to order from
   *                 example: "clxxx123456789"
   *               customerId:
   *                 type: string
   *                 description: Optional customer ID for returning customers
   *                 example: "clyyy987654321"
   *     responses:
   *       201:
   *         description: Session initialized successfully
   *         content:
   *           application/json:
   *             schema:
   *               type: object
   *               properties:
   *                 success:
   *                   type: boolean
   *                   example: true
   *                 data:
   *                   $ref: '#/components/schemas/VoiceSessionInit'
   *                 message:
   *                   type: string
   *                   example: "Voice session initialized"
   *             example:
   *               success: true
   *               data:
   *                 sessionToken: "a1b2c3d4e5f6..."
   *                 websocketUrl: "ws://localhost:3000/ws/voice?token=a1b2c3d4e5f6..."
   *                 orderId: "clxxx111222333"
   *                 conversationId: "clxxx444555666"
   *                 orderNumber: "ORD-1001"
   *                 expiresAt: "2026-01-18T12:30:00.000Z"
   *               message: "Voice session initialized"
   *       400:
   *         description: Bad request - Restaurant not active
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/Error'
   *             example:
   *               success: false
   *               error:
   *                 code: "BAD_REQUEST"
   *                 message: "Restaurant is not currently accepting orders"
   *       404:
   *         description: Restaurant not found
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/Error'
   *             example:
   *               success: false
   *               error:
   *                 code: "NOT_FOUND"
   *                 message: "Restaurant not found"
   *       422:
   *         description: Validation error
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/Error'
   *       429:
   *         description: Too many requests (rate limited to 5 per minute)
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/Error'
   *             example:
   *               success: false
   *               error:
   *                 code: "RATE_LIMIT_EXCEEDED"
   *                 message: "Too many session requests, please try again later."
   *       500:
   *         description: Internal server error
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/Error'
   */
  router.post(
    '/session',
    sessionInitLimiter,
    validate(initSessionSchema),
    controller.initSession
  );

  return router;
};

export default createVoiceRoutes;
