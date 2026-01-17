import { z } from 'zod';

export const initSessionSchema = z.object({
  body: z.object({
    restaurantId: z.string().min(1, 'Restaurant ID is required'),
    customerId: z.string().optional(),
  }),
});

export type InitSessionDto = z.infer<typeof initSessionSchema>['body'];
