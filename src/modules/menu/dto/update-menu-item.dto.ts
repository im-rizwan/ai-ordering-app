import { z } from 'zod';
import { createSanitizedString, cuidSchema, priceSchema } from '../../../core/utils/common-schemas';

export const updateMenuItemSchema = z.object({
  params: z.object({
    restaurantId: cuidSchema,
    itemId: cuidSchema,
  }),
  body: z
    .object({
      name: createSanitizedString(1, 100).optional(),
      description: createSanitizedString(1, 500).optional().nullable(),
      basePrice: priceSchema.optional(),
      isAvailable: z.boolean().optional(),
      isPopular: z.boolean().optional(),
      displayOrder: z.number().int().min(0).optional(),
      aliases: z.array(z.string().trim().min(1).max(100)).max(10).optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: 'At least one field must be provided for update',
    }),
});

export type UpdateMenuItemDto = z.infer<typeof updateMenuItemSchema>['body'];

export const menuItemParamsSchema = z.object({
  params: z.object({
    restaurantId: cuidSchema,
    itemId: cuidSchema,
  }),
});

export const listItemsQuerySchema = z.object({
  params: z.object({
    restaurantId: cuidSchema,
  }),
  query: z.object({
    categoryId: cuidSchema.optional(),
    isAvailable: z
      .string()
      .optional()
      .transform((val) => (val === 'true' ? true : val === 'false' ? false : undefined)),
    isPopular: z
      .string()
      .optional()
      .transform((val) => (val === 'true' ? true : val === 'false' ? false : undefined)),
  }),
});
