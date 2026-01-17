import { z } from 'zod';
import { cuidSchema, zipCodeSchema, priceSchema } from '../../../core/utils/common-schemas';

export const createDeliveryZoneSchema = z.object({
  params: z.object({
    restaurantId: cuidSchema,
  }),
  body: z.object({
    zipCode: zipCodeSchema,
    deliveryFee: priceSchema.optional().default(0),
    minOrderAmount: priceSchema.optional(),
    isActive: z.boolean().optional().default(true),
  }),
});

export type CreateDeliveryZoneDto = z.infer<typeof createDeliveryZoneSchema>['body'];

export const deliveryZoneParamsSchema = z.object({
  params: z.object({
    restaurantId: cuidSchema,
    zoneId: cuidSchema,
  }),
});

export const restaurantParamsSchema = z.object({
  params: z.object({
    restaurantId: cuidSchema,
  }),
});
