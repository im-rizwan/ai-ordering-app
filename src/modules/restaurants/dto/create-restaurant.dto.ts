import { z } from 'zod';
import {
  createSanitizedString,
  phoneSchema,
  zipCodeSchema,
  emailSchema,
} from '../../../core/utils/common-schemas';

export const createRestaurantSchema = z.object({
  body: z.object({
    name: createSanitizedString(1, 100),
    slug: z
      .string()
      .trim()
      .min(1, 'Slug is required')
      .max(100)
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug must be lowercase with hyphens only'),
    description: createSanitizedString(1, 500).optional(),
    phone: phoneSchema,
    email: emailSchema.optional(),
    address: createSanitizedString(1, 200),
    city: createSanitizedString(1, 100),
    state: createSanitizedString(2, 50),
    zipCode: zipCodeSchema,
    aiGreetingMessage: createSanitizedString(1, 500).optional(),
    aiVoiceId: z.string().trim().max(100).optional(),
  }),
});

export type CreateRestaurantDto = z.infer<typeof createRestaurantSchema>['body'];
