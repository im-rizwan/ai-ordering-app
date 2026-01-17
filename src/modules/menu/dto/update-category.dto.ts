import { z } from 'zod';
import { createSanitizedString, cuidSchema } from '../../../core/utils/common-schemas';

export const updateCategorySchema = z.object({
  params: z.object({
    restaurantId: cuidSchema,
    categoryId: cuidSchema,
  }),
  body: z
    .object({
      name: createSanitizedString(1, 100).optional(),
      description: createSanitizedString(1, 500).optional().nullable(),
      displayOrder: z.number().int().min(0).optional(),
      isActive: z.boolean().optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: 'At least one field must be provided for update',
    }),
});

export type UpdateCategoryDto = z.infer<typeof updateCategorySchema>['body'];

export const categoryParamsSchema = z.object({
  params: z.object({
    restaurantId: cuidSchema,
    categoryId: cuidSchema,
  }),
});

export const restaurantParamsSchema = z.object({
  params: z.object({
    restaurantId: cuidSchema,
  }),
});
