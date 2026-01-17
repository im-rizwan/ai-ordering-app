import { prisma } from '../../core/database/prisma.client';
import { DeliveryZone, Prisma } from '@prisma/client';
import { CreateDeliveryZoneData } from './types/delivery-zone.types';

export class DeliveryZonesRepository {
  async create(data: CreateDeliveryZoneData): Promise<DeliveryZone> {
    return prisma.deliveryZone.create({
      data: {
        restaurantId: data.restaurantId,
        zipCode: data.zipCode,
        deliveryFee: new Prisma.Decimal(data.deliveryFee || 0),
        minOrderAmount: data.minOrderAmount ? new Prisma.Decimal(data.minOrderAmount) : null,
        isActive: data.isActive ?? true,
      },
    });
  }

  async findById(id: string): Promise<DeliveryZone | null> {
    return prisma.deliveryZone.findUnique({
      where: { id },
    });
  }

  async findByRestaurantId(restaurantId: string): Promise<DeliveryZone[]> {
    return prisma.deliveryZone.findMany({
      where: { restaurantId },
      orderBy: { zipCode: 'asc' },
    });
  }

  async findByRestaurantAndZipCode(
    restaurantId: string,
    zipCode: string
  ): Promise<DeliveryZone | null> {
    return prisma.deliveryZone.findUnique({
      where: {
        restaurantId_zipCode: {
          restaurantId,
          zipCode,
        },
      },
    });
  }

  async delete(id: string): Promise<void> {
    await prisma.deliveryZone.delete({
      where: { id },
    });
  }

  async zoneBelongsToRestaurant(zoneId: string, restaurantId: string): Promise<boolean> {
    const zone = await prisma.deliveryZone.findFirst({
      where: { id: zoneId, restaurantId },
    });
    return !!zone;
  }
}
