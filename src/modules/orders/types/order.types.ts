import {
  Order,
  OrderItem,
  OrderItemModifier,
  OrderStatus,
  OrderType,
  MenuItem,
  Modifier,
} from '@prisma/client';

export interface OrderItemModifierWithDetails extends OrderItemModifier {
  modifier: Modifier;
}

export interface OrderItemWithDetails extends OrderItem {
  menuItem: MenuItem;
  modifiers: OrderItemModifierWithDetails[];
}

export interface OrderWithDetails extends Order {
  orderItems: OrderItemWithDetails[];
}

export interface CreateOrderItemData {
  menuItemId: string;
  quantity: number;
  specialInstructions?: string;
  modifierIds?: string[];
}

export interface CreateOrderData {
  restaurantId: string;
  customerId?: string;
  customerAddressId?: string;
  orderType: OrderType;
  deliveryZipCode?: string;
  deliveryAddress?: string;
  specialInstructions?: string;
  items: CreateOrderItemData[];
}

export interface OrderCalculation {
  subtotal: number;
  deliveryFee: number;
  tax: number;
  total: number;
}

export const STATUS_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  PENDING: ['CONFIRMED', 'CANCELLED'],
  CONFIRMED: ['PREPARING', 'CANCELLED'],
  PREPARING: ['READY', 'OUT_FOR_DELIVERY', 'CANCELLED'],
  READY: ['COMPLETED', 'OUT_FOR_DELIVERY', 'CANCELLED'],
  OUT_FOR_DELIVERY: ['COMPLETED', 'CANCELLED'],
  COMPLETED: [],
  CANCELLED: [],
};
