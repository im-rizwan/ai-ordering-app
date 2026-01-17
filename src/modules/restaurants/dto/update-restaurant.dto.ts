import { z } from 'zod';
import {
  createSanitizedString,
  phoneSchema,
  zipCodeSchema,
  emailSchema,
  cuidSchema,
} from '../../../core/utils/common-schemas';

export const updateRestaurantSchema = z.object({
  params: z.object({
    restaurantId: cuidSchema,
  }),
  body: z
    .object({
      name: createSanitizedString(1, 100).optional(),
      slug: z
        .string()
        .trim()
        .min(1)
        .max(100)
        .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug must be lowercase with hyphens only')
        .optional(),
      description: createSanitizedString(1, 500).optional().nullable(),
      phone: phoneSchema.optional(),
      email: emailSchema.optional().nullable(),
      address: createSanitizedString(1, 200).optional(),
      city: createSanitizedString(1, 100).optional(),
      state: createSanitizedString(2, 50).optional(),
      zipCode: zipCodeSchema.optional(),
      isActive: z.boolean().optional(),
      defaultPickupTimeMin: z.number().int().min(1).max(180).optional(),
      defaultDeliveryTimeMin: z.number().int().min(1).max(180).optional(),
      aiGreetingMessage: createSanitizedString(1, 500).optional().nullable(),
      aiVoiceId: z.string().trim().max(100).optional().nullable(),
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: 'At least one field must be provided for update',
    }),
});

export type UpdateRestaurantDto = z.infer<typeof updateRestaurantSchema>['body'];

export const restaurantIdParamSchema = z.object({
  params: z.object({
    restaurantId: cuidSchema,
  }),
});
