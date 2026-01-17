import { z } from 'zod';
import { cuidSchema } from '../../../core/utils/common-schemas';

export const endConversationSchema = z.object({
  params: z.object({
    conversationId: cuidSchema,
  }),
  body: z.object({
    duration: z.number().int().min(0).optional(),
  }),
});

export type EndConversationDto = z.infer<typeof endConversationSchema>['body'];
