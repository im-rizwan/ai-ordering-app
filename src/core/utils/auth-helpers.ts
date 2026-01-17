import { Restaurant } from '@prisma/client';
import { prisma } from '../database/prisma.client';
import { NotFoundError, ForbiddenError } from '../errors/app-error';

/**
 * Verify that a user owns a specific restaurant
 * @param restaurantId - The restaurant ID to check
 * @param userId - The user ID to verify ownership
 * @returns The restaurant if found and owned by the user
 * @throws NotFoundError if restaurant doesn't exist
 * @throws ForbiddenError if user doesn't own the restaurant
 */
export async function verifyRestaurantOwnership(
  restaurantId: string,
  userId: string
): Promise<Restaurant> {
  const restaurant = await prisma.restaurant.findUnique({
    where: { id: restaurantId },
  });

  if (!restaurant) {
    throw new NotFoundError('Restaurant not found');
  }

  if (restaurant.ownerId !== userId) {
    throw new ForbiddenError('Not authorized to access this restaurant');
  }

  return restaurant;
}
