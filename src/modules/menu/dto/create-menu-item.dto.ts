import { z } from 'zod';
import { createSanitizedString, cuidSchema, priceSchema } from '../../../core/utils/common-schemas';

export const createMenuItemSchema = z.object({
  params: z.object({
    restaurantId: cuidSchema,
    categoryId: cuidSchema,
  }),
  body: z.object({
    name: createSanitizedString(1, 100),
    description: createSanitizedString(1, 500).optional(),
    basePrice: priceSchema,
    isAvailable: z.boolean().optional(),
    isPopular: z.boolean().optional(),
    displayOrder: z.number().int().min(0).optional(),
    aliases: z.array(z.string().trim().min(1).max(100)).max(10).optional(),
  }),
});

export type CreateMenuItemDto = z.infer<typeof createMenuItemSchema>['body'];
