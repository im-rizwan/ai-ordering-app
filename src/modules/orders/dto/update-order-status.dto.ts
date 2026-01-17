import { z } from 'zod';
import { cuidSchema, orderStatusSchema } from '../../../core/utils/common-schemas';

export const updateOrderStatusSchema = z.object({
  params: z.object({
    orderId: cuidSchema,
  }),
  body: z.object({
    status: orderStatusSchema,
  }),
});

export type UpdateOrderStatusDto = z.infer<typeof updateOrderStatusSchema>['body'];

export const orderIdParamSchema = z.object({
  params: z.object({
    orderId: cuidSchema,
  }),
});
