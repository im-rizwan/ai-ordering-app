import { z } from 'zod';
import {
  createSanitizedString,
  cuidSchema,
  priceSchema,
  modifierTypeSchema,
} from '../../../core/utils/common-schemas';

const modifierSchema = z.object({
  name: createSanitizedString(1, 100),
  priceModifier: priceSchema.optional().default(0),
  isDefault: z.boolean().optional().default(false),
  displayOrder: z.number().int().min(0).optional().default(0),
});

export const createModifierGroupSchema = z.object({
  params: z.object({
    restaurantId: cuidSchema,
    itemId: cuidSchema,
  }),
  body: z.object({
    name: createSanitizedString(1, 100),
    type: modifierTypeSchema.optional().default('SINGLE_SELECT'),
    isRequired: z.boolean().optional().default(false),
    displayOrder: z.number().int().min(0).optional().default(0),
    modifiers: z.array(modifierSchema).min(1, 'At least one modifier is required'),
  }),
});

export type CreateModifierGroupDto = z.infer<typeof createModifierGroupSchema>['body'];

export const modifierGroupParamsSchema = z.object({
  params: z.object({
    restaurantId: cuidSchema,
    itemId: cuidSchema,
  }),
});
