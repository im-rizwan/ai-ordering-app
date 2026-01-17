import { prisma } from '../../core/database/prisma.client';
import { Restaurant } from '@prisma/client';
import { CreateRestaurantData, UpdateRestaurantData } from './types/restaurant.types';

export class RestaurantsRepository {
  async create(data: CreateRestaurantData): Promise<Restaurant> {
    return prisma.restaurant.create({
      data,
    });
  }

  async findById(id: string): Promise<Restaurant | null> {
    return prisma.restaurant.findUnique({
      where: { id },
    });
  }

  async findBySlug(slug: string): Promise<Restaurant | null> {
    return prisma.restaurant.findUnique({
      where: { slug },
    });
  }

  async findByOwnerId(
    ownerId: string,
    page: number,
    limit: number
  ): Promise<{ restaurants: Restaurant[]; total: number }> {
    const [restaurants, total] = await prisma.$transaction([
      prisma.restaurant.findMany({
        where: { ownerId },
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.restaurant.count({
        where: { ownerId },
      }),
    ]);

    return { restaurants, total };
  }

  async update(id: string, data: UpdateRestaurantData): Promise<Restaurant> {
    return prisma.restaurant.update({
      where: { id },
      data,
    });
  }

  async softDelete(id: string): Promise<Restaurant> {
    return prisma.restaurant.update({
      where: { id },
      data: { isActive: false },
    });
  }

  async checkSlugExists(slug: string, excludeId?: string): Promise<boolean> {
    const restaurant = await prisma.restaurant.findFirst({
      where: {
        slug,
        ...(excludeId && { id: { not: excludeId } }),
      },
    });
    return !!restaurant;
  }
}
