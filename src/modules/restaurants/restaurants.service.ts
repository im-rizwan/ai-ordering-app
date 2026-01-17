import { Restaurant } from '@prisma/client';
import { ConflictError, NotFoundError, ForbiddenError } from '../../core/errors/app-error';
import { RestaurantsRepository } from './restaurants.repository';
import { CreateRestaurantDto } from './dto/create-restaurant.dto';
import { UpdateRestaurantDto } from './dto/update-restaurant.dto';
import { PaginatedRestaurants, RestaurantResponse } from './types/restaurant.types';

export class RestaurantsService {
  private repository: RestaurantsRepository;

  constructor() {
    this.repository = new RestaurantsRepository();
  }

  private formatRestaurant(restaurant: Restaurant): RestaurantResponse {
    const { ownerId, ...rest } = restaurant;
    return rest;
  }

  async create(userId: string, data: CreateRestaurantDto): Promise<RestaurantResponse> {
    // Check if slug already exists
    const slugExists = await this.repository.checkSlugExists(data.slug);
    if (slugExists) {
      throw new ConflictError('A restaurant with this slug already exists');
    }

    const restaurant = await this.repository.create({
      ownerId: userId,
      ...data,
    });

    return this.formatRestaurant(restaurant);
  }

  async list(userId: string, page: number, limit: number): Promise<PaginatedRestaurants> {
    const { restaurants, total } = await this.repository.findByOwnerId(userId, page, limit);

    return {
      restaurants: restaurants.map((r) => this.formatRestaurant(r)),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async getById(restaurantId: string, userId: string): Promise<RestaurantResponse> {
    const restaurant = await this.repository.findById(restaurantId);

    if (!restaurant) {
      throw new NotFoundError('Restaurant not found');
    }

    if (restaurant.ownerId !== userId) {
      throw new ForbiddenError('Not authorized to access this restaurant');
    }

    return this.formatRestaurant(restaurant);
  }

  async update(
    restaurantId: string,
    userId: string,
    data: UpdateRestaurantDto
  ): Promise<RestaurantResponse> {
    const restaurant = await this.repository.findById(restaurantId);

    if (!restaurant) {
      throw new NotFoundError('Restaurant not found');
    }

    if (restaurant.ownerId !== userId) {
      throw new ForbiddenError('Not authorized to update this restaurant');
    }

    // If updating slug, check uniqueness
    if (data.slug && data.slug !== restaurant.slug) {
      const slugExists = await this.repository.checkSlugExists(data.slug, restaurantId);
      if (slugExists) {
        throw new ConflictError('A restaurant with this slug already exists');
      }
    }

    const updated = await this.repository.update(restaurantId, data);
    return this.formatRestaurant(updated);
  }

  async delete(restaurantId: string, userId: string): Promise<void> {
    const restaurant = await this.repository.findById(restaurantId);

    if (!restaurant) {
      throw new NotFoundError('Restaurant not found');
    }

    if (restaurant.ownerId !== userId) {
      throw new ForbiddenError('Not authorized to delete this restaurant');
    }

    await this.repository.softDelete(restaurantId);
  }
}
