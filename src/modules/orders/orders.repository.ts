import { prisma } from '../../core/database/prisma.client';
import { Order, OrderStatus, Prisma, MenuItem, Modifier } from '@prisma/client';
import { OrderWithDetails, CreateOrderData } from './types/order.types';

export class OrdersRepository {
  async create(
    data: CreateOrderData,
    orderNumber: string,
    calculations: {
      subtotal: number;
      deliveryFee: number;
      tax: number;
      total: number;
    },
    itemDetails: Array<{
      menuItemId: string;
      quantity: number;
      unitPrice: number;
      totalPrice: number;
      specialInstructions?: string;
      modifiers: Array<{
        modifierId: string;
        priceModifier: number;
      }>;
    }>,
    estimatedTimes: {
      estimatedPickupTime?: Date;
      estimatedDeliveryTime?: Date;
    }
  ): Promise<Order> {
    return prisma.order.create({
      data: {
        restaurantId: data.restaurantId,
        customerId: data.customerId,
        customerAddressId: data.customerAddressId,
        orderNumber,
        orderType: data.orderType,
        deliveryZipCode: data.deliveryZipCode,
        deliveryAddress: data.deliveryAddress,
        specialInstructions: data.specialInstructions,
        subtotal: new Prisma.Decimal(calculations.subtotal),
        deliveryFee: new Prisma.Decimal(calculations.deliveryFee),
        tax: new Prisma.Decimal(calculations.tax),
        total: new Prisma.Decimal(calculations.total),
        estimatedPickupTime: estimatedTimes.estimatedPickupTime,
        estimatedDeliveryTime: estimatedTimes.estimatedDeliveryTime,
        orderItems: {
          create: itemDetails.map((item) => ({
            menuItemId: item.menuItemId,
            quantity: item.quantity,
            unitPrice: new Prisma.Decimal(item.unitPrice),
            totalPrice: new Prisma.Decimal(item.totalPrice),
            specialInstructions: item.specialInstructions,
            modifiers: {
              create: item.modifiers.map((mod) => ({
                modifierId: mod.modifierId,
                priceModifier: new Prisma.Decimal(mod.priceModifier),
              })),
            },
          })),
        },
      },
    });
  }

  async findById(id: string): Promise<OrderWithDetails | null> {
    return prisma.order.findUnique({
      where: { id },
      include: {
        orderItems: {
          include: {
            menuItem: true,
            modifiers: {
              include: {
                modifier: true,
              },
            },
          },
        },
      },
    });
  }

  async findByOrderNumber(orderNumber: string): Promise<OrderWithDetails | null> {
    return prisma.order.findUnique({
      where: { orderNumber },
      include: {
        orderItems: {
          include: {
            menuItem: true,
            modifiers: {
              include: {
                modifier: true,
              },
            },
          },
        },
      },
    });
  }

  async findByRestaurantId(
    restaurantId: string,
    filters: { status?: OrderStatus; page: number; limit: number }
  ): Promise<{ orders: OrderWithDetails[]; total: number }> {
    const where: Prisma.OrderWhereInput = {
      restaurantId,
      ...(filters.status && { status: filters.status }),
    };

    const [orders, total] = await prisma.$transaction([
      prisma.order.findMany({
        where,
        include: {
          orderItems: {
            include: {
              menuItem: true,
              modifiers: {
                include: {
                  modifier: true,
                },
              },
            },
          },
        },
        skip: (filters.page - 1) * filters.limit,
        take: filters.limit,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.order.count({ where }),
    ]);

    return { orders, total };
  }

  async updateStatus(id: string, status: OrderStatus): Promise<Order> {
    return prisma.order.update({
      where: { id },
      data: { status },
    });
  }

  async getLastOrderNumber(): Promise<string | null> {
    const lastOrder = await prisma.order.findFirst({
      orderBy: { createdAt: 'desc' },
      select: { orderNumber: true },
    });
    return lastOrder?.orderNumber ?? null;
  }

  async getMenuItemsWithModifiers(
    itemIds: string[]
  ): Promise<Map<string, MenuItem & { modifierGroups: { modifiers: Modifier[] }[] }>> {
    const items = await prisma.menuItem.findMany({
      where: { id: { in: itemIds } },
      include: {
        modifierGroups: {
          include: {
            modifiers: true,
          },
        },
      },
    });

    return new Map(items.map((item) => [item.id, item]));
  }

  async getModifiers(modifierIds: string[]): Promise<Map<string, Modifier>> {
    const modifiers = await prisma.modifier.findMany({
      where: { id: { in: modifierIds } },
    });

    return new Map(modifiers.map((mod) => [mod.id, mod]));
  }

  async orderBelongsToRestaurant(orderId: string, restaurantId: string): Promise<boolean> {
    const order = await prisma.order.findFirst({
      where: { id: orderId, restaurantId },
    });
    return !!order;
  }
}
