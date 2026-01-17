import { z } from 'zod';
import {
  phoneSchema,
  emailSchema,
  createSanitizedString,
} from '../../../core/utils/common-schemas';

export const createCustomerSchema = z.object({
  body: z
    .object({
      phone: phoneSchema.optional(),
      email: emailSchema.optional(),
      name: createSanitizedString(1, 100).optional(),
    })
    .refine((data) => data.phone || data.email, {
      message: 'Either phone or email must be provided',
    }),
});

export type CreateCustomerDto = z.infer<typeof createCustomerSchema>['body'];
