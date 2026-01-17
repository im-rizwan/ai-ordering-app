import { z } from 'zod';
import {
  cuidSchema,
  orderTypeSchema,
  zipCodeSchema,
  createSanitizedString,
} from '../../../core/utils/common-schemas';

const orderItemSchema = z.object({
  menuItemId: cuidSchema,
  quantity: z.number().int().min(1).max(99),
  specialInstructions: createSanitizedString(1, 500).optional(),
  modifierIds: z.array(cuidSchema).optional(),
});

export const createOrderSchema = z.object({
  params: z.object({
    restaurantId: cuidSchema,
  }),
  body: z
    .object({
      customerId: cuidSchema.optional(),
      customerAddressId: cuidSchema.optional(),
      orderType: orderTypeSchema,
      deliveryZipCode: zipCodeSchema.optional(),
      deliveryAddress: createSanitizedString(1, 500).optional(),
      specialInstructions: createSanitizedString(1, 500).optional(),
      items: z.array(orderItemSchema).min(1, 'At least one item is required'),
    })
    .refine(
      (data) => {
        // If delivery, either customerAddressId or deliveryZipCode+deliveryAddress required
        if (data.orderType === 'DELIVERY') {
          return data.customerAddressId || (data.deliveryZipCode && data.deliveryAddress);
        }
        return true;
      },
      {
        message:
          'For delivery orders, either customerAddressId or deliveryZipCode and deliveryAddress are required',
      }
    ),
});

export type CreateOrderDto = z.infer<typeof createOrderSchema>['body'];

export const restaurantParamsSchema = z.object({
  params: z.object({
    restaurantId: cuidSchema,
  }),
  query: z.object({
    status: z.string().optional(),
    page: z.coerce.number().int().min(1).optional().default(1),
    limit: z.coerce.number().int().min(1).max(100).optional().default(10),
  }),
});
