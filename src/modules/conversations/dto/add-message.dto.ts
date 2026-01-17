import { z } from 'zod';
import { cuidSchema, messageRoleSchema } from '../../../core/utils/common-schemas';

export const addMessageSchema = z.object({
  params: z.object({
    conversationId: cuidSchema,
  }),
  body: z.object({
    role: messageRoleSchema,
    content: z.string().trim().min(1).max(10000),
    audioUrl: z.string().url().optional(),
    audioDuration: z.number().int().min(0).optional(),
  }),
});

export type AddMessageDto = z.infer<typeof addMessageSchema>['body'];

export const conversationIdParamSchema = z.object({
  params: z.object({
    conversationId: cuidSchema,
  }),
});
