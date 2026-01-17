import { z } from 'zod';
import {
  cuidSchema,
  zipCodeSchema,
  createSanitizedString,
} from '../../../core/utils/common-schemas';

export const createCustomerAddressSchema = z.object({
  params: z.object({
    customerId: cuidSchema,
  }),
  body: z.object({
    label: createSanitizedString(1, 50).optional(),
    addressLine1: createSanitizedString(1, 200),
    addressLine2: createSanitizedString(1, 200).optional(),
    city: createSanitizedString(1, 100),
    state: createSanitizedString(2, 50),
    zipCode: zipCodeSchema,
    isDefault: z.boolean().optional().default(false),
  }),
});

export type CreateCustomerAddressDto = z.infer<typeof createCustomerAddressSchema>['body'];

export const customerIdParamSchema = z.object({
  params: z.object({
    customerId: cuidSchema,
  }),
});
