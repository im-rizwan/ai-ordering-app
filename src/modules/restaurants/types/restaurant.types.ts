import { Restaurant } from '@prisma/client';

export type RestaurantResponse = Omit<Restaurant, 'ownerId'>;

export interface PaginatedRestaurants {
  restaurants: RestaurantResponse[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface CreateRestaurantData {
  ownerId: string;
  name: string;
  slug: string;
  description?: string;
  phone: string;
  email?: string;
  address: string;
  city: string;
  state: string;
  zipCode: string;
  aiGreetingMessage?: string;
  aiVoiceId?: string;
}

export interface UpdateRestaurantData {
  name?: string;
  slug?: string;
  description?: string | null;
  phone?: string;
  email?: string | null;
  address?: string;
  city?: string;
  state?: string;
  zipCode?: string;
  isActive?: boolean;
  defaultPickupTimeMin?: number;
  defaultDeliveryTimeMin?: number;
  aiGreetingMessage?: string | null;
  aiVoiceId?: string | null;
}
