import { z } from 'zod';
import { cuidSchema, createSanitizedString } from '../../../core/utils/common-schemas';

export const createConversationSchema = z.object({
  body: z.object({
    orderId: cuidSchema,
    conversationId: z.string().trim().max(200).optional(),
    userAgent: createSanitizedString(1, 500).optional(),
    ipAddress: z.string().trim().max(45).optional(),
  }),
});

export type CreateConversationDto = z.infer<typeof createConversationSchema>['body'];
