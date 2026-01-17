import { DeliveryZone } from '@prisma/client';
import { ConflictError, NotFoundError } from '../../core/errors/app-error';
import { verifyRestaurantOwnership } from '../../core/utils/auth-helpers';
import { DeliveryZonesRepository } from './delivery-zones.repository';
import { CreateDeliveryZoneDto } from './dto/create-delivery-zone.dto';
import { DeliveryCheckResult } from './types/delivery-zone.types';

export class DeliveryZonesService {
  private repository: DeliveryZonesRepository;

  constructor() {
    this.repository = new DeliveryZonesRepository();
  }

  async create(
    restaurantId: string,
    userId: string,
    data: CreateDeliveryZoneDto
  ): Promise<DeliveryZone> {
    await verifyRestaurantOwnership(restaurantId, userId);

    // Check if ZIP code already exists for this restaurant
    const existing = await this.repository.findByRestaurantAndZipCode(restaurantId, data.zipCode);
    if (existing) {
      throw new ConflictError('Delivery zone for this ZIP code already exists');
    }

    return this.repository.create({
      restaurantId,
      ...data,
    });
  }

  async list(restaurantId: string, userId: string): Promise<DeliveryZone[]> {
    await verifyRestaurantOwnership(restaurantId, userId);
    return this.repository.findByRestaurantId(restaurantId);
  }

  async checkDelivery(restaurantId: string, zipCode: string): Promise<DeliveryCheckResult> {
    const zone = await this.repository.findByRestaurantAndZipCode(restaurantId, zipCode);

    if (!zone || !zone.isActive) {
      return { available: false };
    }

    return {
      available: true,
      deliveryFee: Number(zone.deliveryFee),
      minOrderAmount: zone.minOrderAmount ? Number(zone.minOrderAmount) : undefined,
    };
  }

  async delete(restaurantId: string, zoneId: string, userId: string): Promise<void> {
    await verifyRestaurantOwnership(restaurantId, userId);

    const belongs = await this.repository.zoneBelongsToRestaurant(zoneId, restaurantId);
    if (!belongs) {
      throw new NotFoundError('Delivery zone not found');
    }

    await this.repository.delete(zoneId);
  }
}
