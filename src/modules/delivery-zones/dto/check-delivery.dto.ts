import { z } from 'zod';
import { cuidSchema, zipCodeSchema } from '../../../core/utils/common-schemas';

export const checkDeliverySchema = z.object({
  params: z.object({
    restaurantId: cuidSchema,
  }),
  body: z.object({
    zipCode: zipCodeSchema,
  }),
});

export type CheckDeliveryDto = z.infer<typeof checkDeliverySchema>['body'];
