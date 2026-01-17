import { z } from 'zod';

// Common reusable schemas
export const emailSchema = z.string().email('Invalid email address').trim().toLowerCase();

export const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(100, 'Password is too long')
  .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
  .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
  .regex(/[0-9]/, 'Password must contain at least one number')
  .regex(/[^A-Za-z0-9]/, 'Password must contain at least one special character');

export const cuidSchema = z.string().cuid('Invalid ID format');

export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
});

// Helper function to create sanitized string with custom validations
export const createSanitizedString = (minLength = 1, maxLength = 255) => {
  return z
    .string()
    .trim()
    .min(minLength, `Must be at least ${minLength} character(s)`)
    .max(maxLength, `Must be at most ${maxLength} characters`)
    .transform((val) => val.replace(/\s+/g, ' ')); // Replace multiple spaces with single space
};

// Phone number validation (US format or international)
export const phoneSchema = z
  .string()
  .trim()
  .min(10, 'Phone number must be at least 10 digits')
  .max(20, 'Phone number is too long')
  .regex(/^[\d\s\-+()]+$/, 'Invalid phone number format');

// ZIP code validation (US format)
export const zipCodeSchema = z
  .string()
  .trim()
  .regex(/^\d{5}(-\d{4})?$/, 'Invalid ZIP code format (use 12345 or 12345-6789)');

// Price validation (non-negative decimal)
export const priceSchema = z
  .union([z.string(), z.number()])
  .transform((val) => {
    const num = typeof val === 'string' ? parseFloat(val) : val;
    if (isNaN(num)) throw new Error('Invalid price');
    return num;
  })
  .refine((val) => val >= 0, 'Price must be non-negative')
  .refine((val) => Number.isFinite(val), 'Price must be a valid number');

// Order status enum
export const orderStatusSchema = z.enum([
  'PENDING',
  'CONFIRMED',
  'PREPARING',
  'READY',
  'OUT_FOR_DELIVERY',
  'COMPLETED',
  'CANCELLED',
]);

// Order type enum
export const orderTypeSchema = z.enum(['PICKUP', 'DELIVERY']);

// Message role enum
export const messageRoleSchema = z.enum(['AI', 'USER', 'SYSTEM']);

// Modifier type enum
export const modifierTypeSchema = z.enum(['SINGLE_SELECT', 'MULTI_SELECT']);
