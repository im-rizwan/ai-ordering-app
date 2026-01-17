import { DeliveryZone } from '@prisma/client';

export interface CreateDeliveryZoneData {
  restaurantId: string;
  zipCode: string;
  deliveryFee?: number;
  minOrderAmount?: number;
  isActive?: boolean;
}

export interface DeliveryCheckResult {
  available: boolean;
  deliveryFee?: number;
  minOrderAmount?: number;
}

export type DeliveryZoneResponse = Omit<DeliveryZone, 'restaurantId'>;
