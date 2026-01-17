import { Router } from 'express';
import { ConversationsController } from './conversations.controller';
import { validate } from '../../core/middleware/validator';
import { authenticate } from '../../core/middleware/auth.middleware';
import { createConversationSchema } from './dto/create-conversation.dto';
import { addMessageSchema, conversationIdParamSchema } from './dto/add-message.dto';
import { endConversationSchema } from './dto/end-conversation.dto';

const router = Router();
const controller = new ConversationsController();

/**
 * @openapi
 * /v1/conversations:
 *   post:
 *     tags:
 *       - Conversations
 *     summary: Create a conversation
 *     description: Create a new AI conversation linked to an order (public)
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - orderId
 *             properties:
 *               orderId:
 *                 type: string
 *                 description: The order ID to link this conversation to
 *               conversationId:
 *                 type: string
 *                 description: External conversation ID (e.g., from ElevenLabs)
 *               userAgent:
 *                 type: string
 *               ipAddress:
 *                 type: string
 *     responses:
 *       201:
 *         description: Conversation created successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   $ref: '#/components/schemas/Conversation'
 *       404:
 *         description: Order not found
 *       409:
 *         description: Conversation already exists for this order
 *       422:
 *         description: Validation error
 */
router.post('/', validate(createConversationSchema), controller.create);

/**
 * @openapi
 * /v1/conversations/{conversationId}/messages:
 *   post:
 *     tags:
 *       - Conversations
 *     summary: Add a message
 *     description: Add a message to an ongoing conversation (public)
 *     parameters:
 *       - in: path
 *         name: conversationId
 *         required: true
 *         schema:
 *           type: string
 *         description: Conversation ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - role
 *               - content
 *             properties:
 *               role:
 *                 type: string
 *                 enum: [AI, USER, SYSTEM]
 *               content:
 *                 type: string
 *                 example: Hi, I'd like to order a pizza please
 *               audioUrl:
 *                 type: string
 *                 format: uri
 *               audioDuration:
 *                 type: integer
 *                 description: Duration in milliseconds
 *     responses:
 *       201:
 *         description: Message added successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   $ref: '#/components/schemas/ConversationMessage'
 *       404:
 *         description: Conversation not found
 *       409:
 *         description: Conversation has already ended
 */
router.post(
  '/:conversationId/messages',
  validate(addMessageSchema),
  controller.addMessage
);

/**
 * @openapi
 * /v1/conversations/{conversationId}/end:
 *   patch:
 *     tags:
 *       - Conversations
 *     summary: End a conversation
 *     description: Mark a conversation as ended and calculate duration (public)
 *     parameters:
 *       - in: path
 *         name: conversationId
 *         required: true
 *         schema:
 *           type: string
 *         description: Conversation ID
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               duration:
 *                 type: integer
 *                 description: Duration in seconds (if not provided, calculated from startedAt)
 *     responses:
 *       200:
 *         description: Conversation ended successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   $ref: '#/components/schemas/Conversation'
 *       404:
 *         description: Conversation not found
 *       409:
 *         description: Conversation has already ended
 */
router.patch(
  '/:conversationId/end',
  validate(endConversationSchema),
  controller.endConversation
);

/**
 * @openapi
 * /v1/conversations/{conversationId}:
 *   get:
 *     tags:
 *       - Conversations
 *     summary: Get conversation with transcript
 *     description: Get conversation details with full message transcript (auth required)
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: conversationId
 *         required: true
 *         schema:
 *           type: string
 *         description: Conversation ID
 *     responses:
 *       200:
 *         description: Conversation retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   $ref: '#/components/schemas/ConversationWithMessages'
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden - not the restaurant owner
 *       404:
 *         description: Conversation not found
 */
router.get(
  '/:conversationId',
  authenticate,
  validate(conversationIdParamSchema),
  controller.getById
);

export default router;
