import { z } from 'zod';
import { createSanitizedString, cuidSchema } from '../../../core/utils/common-schemas';

export const createCategorySchema = z.object({
  params: z.object({
    restaurantId: cuidSchema,
  }),
  body: z.object({
    name: createSanitizedString(1, 100),
    description: createSanitizedString(1, 500).optional(),
    displayOrder: z.number().int().min(0).optional(),
    isActive: z.boolean().optional(),
  }),
});

export type CreateCategoryDto = z.infer<typeof createCategorySchema>['body'];
