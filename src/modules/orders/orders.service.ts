import { Order, OrderStatus } from '@prisma/client';
import { NotFoundError, BadRequestError } from '../../core/errors/app-error';
import { verifyRestaurantOwnership } from '../../core/utils/auth-helpers';
import { OrdersRepository } from './orders.repository';
import { CreateOrderDto } from './dto/create-order.dto';
import { OrderWithDetails, STATUS_TRANSITIONS } from './types/order.types';
import { prisma } from '../../core/database/prisma.client';

const TAX_RATE = 0.0875; // 8.75% tax rate

export class OrdersService {
  private repository: OrdersRepository;

  constructor() {
    this.repository = new OrdersRepository();
  }

  private async generateOrderNumber(): Promise<string> {
    const lastOrderNumber = await this.repository.getLastOrderNumber();

    if (!lastOrderNumber) {
      return 'ORD-1001';
    }

    const lastNumber = parseInt(lastOrderNumber.replace('ORD-', ''), 10);
    return `ORD-${lastNumber + 1}`;
  }

  async create(restaurantId: string, data: CreateOrderDto): Promise<OrderWithDetails> {
    // Get restaurant for timing info
    const restaurant = await prisma.restaurant.findUnique({
      where: { id: restaurantId },
    });

    if (!restaurant) {
      throw new NotFoundError('Restaurant not found');
    }

    if (!restaurant.isActive) {
      throw new BadRequestError('Restaurant is not accepting orders');
    }

    // Get all menu items and validate
    const menuItemIds = data.items.map((item) => item.menuItemId);
    const menuItemsMap = await this.repository.getMenuItemsWithModifiers(menuItemIds);

    // Validate all items exist and are available
    for (const item of data.items) {
      const menuItem = menuItemsMap.get(item.menuItemId);
      if (!menuItem) {
        throw new BadRequestError(`Menu item ${item.menuItemId} not found`);
      }
      if (!menuItem.isAvailable) {
        throw new BadRequestError(`Menu item "${menuItem.name}" is not available`);
      }
    }

    // Get all modifiers
    const allModifierIds = data.items.flatMap((item) => item.modifierIds || []);
    const modifiersMap =
      allModifierIds.length > 0 ? await this.repository.getModifiers(allModifierIds) : new Map();

    // Calculate prices and build item details
    let subtotal = 0;
    const itemDetails = data.items.map((item) => {
      const menuItem = menuItemsMap.get(item.menuItemId)!;
      let unitPrice = Number(menuItem.basePrice);

      // Add modifier prices
      const modifierDetails: Array<{ modifierId: string; priceModifier: number }> = [];
      if (item.modifierIds) {
        for (const modifierId of item.modifierIds) {
          const modifier = modifiersMap.get(modifierId);
          if (!modifier) {
            throw new BadRequestError(`Modifier ${modifierId} not found`);
          }
          const priceModifier = Number(modifier.priceModifier);
          unitPrice += priceModifier;
          modifierDetails.push({ modifierId, priceModifier });
        }
      }

      const totalPrice = unitPrice * item.quantity;
      subtotal += totalPrice;

      return {
        menuItemId: item.menuItemId,
        quantity: item.quantity,
        unitPrice,
        totalPrice,
        specialInstructions: item.specialInstructions,
        modifiers: modifierDetails,
      };
    });

    // Calculate delivery fee if delivery order
    let deliveryFee = 0;
    if (data.orderType === 'DELIVERY') {
      const zipCode = data.deliveryZipCode;
      if (zipCode) {
        const deliveryZone = await prisma.deliveryZone.findUnique({
          where: {
            restaurantId_zipCode: { restaurantId, zipCode },
          },
        });
        if (!deliveryZone || !deliveryZone.isActive) {
          throw new BadRequestError(`Delivery not available for ZIP code ${zipCode}`);
        }
        if (deliveryZone.minOrderAmount && subtotal < Number(deliveryZone.minOrderAmount)) {
          throw new BadRequestError(
            `Minimum order amount for delivery is $${deliveryZone.minOrderAmount}`
          );
        }
        deliveryFee = Number(deliveryZone.deliveryFee);
      }
    }

    // Calculate tax and total
    const tax = Math.round(subtotal * TAX_RATE * 100) / 100;
    const total = subtotal + deliveryFee + tax;

    // Generate order number
    const orderNumber = await this.generateOrderNumber();

    // Calculate estimated times
    const now = new Date();
    const estimatedPickupTime = new Date(
      now.getTime() + restaurant.defaultPickupTimeMin * 60 * 1000
    );
    const estimatedDeliveryTime =
      data.orderType === 'DELIVERY'
        ? new Date(now.getTime() + restaurant.defaultDeliveryTimeMin * 60 * 1000)
        : undefined;

    // Create order with transaction
    const order = await this.repository.create(
      { ...data, restaurantId },
      orderNumber,
      {
        subtotal: Math.round(subtotal * 100) / 100,
        deliveryFee: Math.round(deliveryFee * 100) / 100,
        tax,
        total: Math.round(total * 100) / 100,
      },
      itemDetails,
      { estimatedPickupTime, estimatedDeliveryTime }
    );

    // Update customer stats if customer exists
    if (data.customerId) {
      await prisma.customer.update({
        where: { id: data.customerId },
        data: {
          lastOrderAt: new Date(),
          totalOrders: { increment: 1 },
        },
      });
    }

    // Get full order details
    const orderDetails = await this.repository.findById(order.id);
    return orderDetails!;
  }

  async listByRestaurant(
    restaurantId: string,
    userId: string,
    filters: { status?: string; page: number; limit: number }
  ): Promise<{
    orders: OrderWithDetails[];
    pagination: { page: number; limit: number; total: number; totalPages: number };
  }> {
    await verifyRestaurantOwnership(restaurantId, userId);

    const statusFilter = filters.status as OrderStatus | undefined;
    const { orders, total } = await this.repository.findByRestaurantId(restaurantId, {
      status: statusFilter,
      page: filters.page,
      limit: filters.limit,
    });

    return {
      orders,
      pagination: {
        page: filters.page,
        limit: filters.limit,
        total,
        totalPages: Math.ceil(total / filters.limit),
      },
    };
  }

  async getById(orderId: string): Promise<OrderWithDetails> {
    const order = await this.repository.findById(orderId);

    if (!order) {
      throw new NotFoundError('Order not found');
    }

    return order;
  }

  async updateStatus(orderId: string, userId: string, newStatus: OrderStatus): Promise<Order> {
    const order = await this.repository.findById(orderId);

    if (!order) {
      throw new NotFoundError('Order not found');
    }

    // Verify restaurant ownership
    await verifyRestaurantOwnership(order.restaurantId, userId);

    // Validate status transition
    const allowedTransitions = STATUS_TRANSITIONS[order.status];
    if (!allowedTransitions.includes(newStatus)) {
      throw new BadRequestError(
        `Cannot transition from ${order.status} to ${newStatus}. Allowed: ${allowedTransitions.join(', ') || 'none'}`
      );
    }

    return this.repository.updateStatus(orderId, newStatus);
  }
}
