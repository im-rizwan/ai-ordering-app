import { Request, Response, NextFunction } from 'express';
import { ConversationsService } from './conversations.service';
import { asyncHandler } from '../../core/utils/async-handler';
import { sendSuccess, sendCreated } from '../../core/utils/response';
import { CreateConversationDto } from './dto/create-conversation.dto';
import { AddMessageDto } from './dto/add-message.dto';
import { EndConversationDto } from './dto/end-conversation.dto';

export class ConversationsController {
  private service: ConversationsService;

  constructor() {
    this.service = new ConversationsService();
  }

  create = asyncHandler(async (req: Request, res: Response, _next: NextFunction) => {
    const data = req.body as CreateConversationDto;
    const conversation = await this.service.create(data);
    sendCreated(res, conversation, 'Conversation created successfully');
  });

  addMessage = asyncHandler(async (req: Request, res: Response, _next: NextFunction) => {
    const conversationId = req.params.conversationId as string;
    const data = req.body as AddMessageDto;
    const message = await this.service.addMessage(conversationId, data);
    sendCreated(res, message, 'Message added successfully');
  });

  endConversation = asyncHandler(async (req: Request, res: Response, _next: NextFunction) => {
    const conversationId = req.params.conversationId as string;
    const data = req.body as EndConversationDto;
    const conversation = await this.service.endConversation(conversationId, data);
    sendSuccess(res, conversation, 'Conversation ended successfully');
  });

  getById = asyncHandler(async (req: Request, res: Response, _next: NextFunction) => {
    const userId = req.user!.id;
    const conversationId = req.params.conversationId as string;

    // Verify access
    await this.service.verifyConversationAccess(conversationId, userId);

    const conversation = await this.service.getById(conversationId);
    sendSuccess(res, conversation, 'Conversation retrieved successfully');
  });
}
