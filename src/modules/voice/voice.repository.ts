import { prisma } from '../../core/database/prisma.client';
import { Prisma, Order, Conversation, ConversationMessage, MessageRole, OrderStatus, OrderType, Customer } from '@prisma/client';

// Types for repository methods
export interface CreateOrderData {
  restaurantId: string;
  customerId?: string;
  orderNumber: string;
}

export interface CreateConversationData {
  orderId: string;
  userAgent?: string;
  ipAddress?: string;
}

export interface OrderItemCreateData {
  orderId: string;
  menuItemId: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  specialInstructions?: string;
  modifiers: Array<{ modifierId: string; priceModifier: number }>;
}

export interface RestaurantWithMenu {
  id: string;
  name: string;
  isActive: boolean;
  aiGreetingMessage: string | null;
  aiVoiceId: string | null;
  aiKnowledgeBaseId: string | null;
  defaultPickupTimeMin: number;
  defaultDeliveryTimeMin: number;
  menuCategories: Array<{
    name: string;
    menuItems: Array<{
      name: string;
      basePrice: Prisma.Decimal;
    }>;
  }>;
  deliveryZones: Array<{ zipCode: string }>;
}

export interface MenuItemWithModifiers {
  id: string;
  name: string;
  basePrice: Prisma.Decimal;
  isAvailable: boolean;
  aliases: string[];
  modifierGroups: Array<{
    id: string;
    name: string;
    modifiers: Array<{
      id: string;
      name: string;
      priceModifier: Prisma.Decimal;
    }>;
  }>;
}

export interface OrderItemWithDetails {
  id: string;
  quantity: number;
  unitPrice: Prisma.Decimal;
  totalPrice: Prisma.Decimal;
  specialInstructions: string | null;
  menuItem: {
    id: string;
    name: string;
  };
  modifiers: Array<{
    modifier: {
      id: string;
      name: string;
    };
  }>;
}

export interface OrderWithItems {
  id: string;
  orderNumber: string;
  orderType: OrderType | null;
  status: OrderStatus;
  subtotal: Prisma.Decimal;
  tax: Prisma.Decimal;
  deliveryFee: Prisma.Decimal;
  total: Prisma.Decimal;
  deliveryAddress: string | null;
  deliveryZipCode: string | null;
  customerId: string | null;
  orderItems: OrderItemWithDetails[];
  restaurant: {
    defaultPickupTimeMin: number;
    defaultDeliveryTimeMin: number;
  };
}

export class VoiceRepository {
  // Restaurant operations
  async findRestaurantById(id: string): Promise<{ id: string; name: string; isActive: boolean } | null> {
    return prisma.restaurant.findUnique({
      where: { id },
      select: { id: true, name: true, isActive: true },
    });
  }

  async findRestaurantWithMenuAndZones(id: string): Promise<RestaurantWithMenu | null> {
    return prisma.restaurant.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        isActive: true,
        aiGreetingMessage: true,
        aiVoiceId: true,
        aiKnowledgeBaseId: true,
        defaultPickupTimeMin: true,
        defaultDeliveryTimeMin: true,
        menuCategories: {
          where: { isActive: true },
          select: {
            name: true,
            menuItems: {
              where: { isAvailable: true },
              orderBy: { displayOrder: 'asc' },
              select: { name: true, basePrice: true },
            },
          },
          orderBy: { displayOrder: 'asc' },
        },
        deliveryZones: {
          where: { isActive: true },
          select: { zipCode: true },
        },
      },
    });
  }

  // Order operations
  async getLastOrderNumber(): Promise<string | null> {
    const lastOrder = await prisma.order.findFirst({
      orderBy: { createdAt: 'desc' },
      select: { orderNumber: true },
    });
    return lastOrder?.orderNumber ?? null;
  }

  async createOrder(data: CreateOrderData): Promise<Order> {
    return prisma.order.create({
      data: {
        restaurantId: data.restaurantId,
        customerId: data.customerId,
        orderNumber: data.orderNumber,
        orderType: 'PICKUP',
        status: 'PENDING',
        subtotal: new Prisma.Decimal(0),
        tax: new Prisma.Decimal(0),
        total: new Prisma.Decimal(0),
      },
    });
  }

  async findOrderById(id: string): Promise<OrderWithItems | null> {
    return prisma.order.findUnique({
      where: { id },
      select: {
        id: true,
        orderNumber: true,
        orderType: true,
        status: true,
        subtotal: true,
        tax: true,
        deliveryFee: true,
        total: true,
        deliveryAddress: true,
        deliveryZipCode: true,
        customerId: true,
        orderItems: {
          select: {
            id: true,
            quantity: true,
            unitPrice: true,
            totalPrice: true,
            specialInstructions: true,
            menuItem: {
              select: { id: true, name: true },
            },
            modifiers: {
              select: {
                modifier: {
                  select: { id: true, name: true },
                },
              },
            },
          },
        },
        restaurant: {
          select: {
            defaultPickupTimeMin: true,
            defaultDeliveryTimeMin: true,
          },
        },
      },
    });
  }

  async findOrderByIdSimple(id: string): Promise<{ orderNumber: string } | null> {
    return prisma.order.findUnique({
      where: { id },
      select: { orderNumber: true },
    });
  }

  async updateOrderType(orderId: string, orderType: OrderType): Promise<void> {
    await prisma.order.update({
      where: { id: orderId },
      data: { orderType },
    });
  }

  async updateOrderDelivery(
    orderId: string,
    data: { address: string; zipCode: string; deliveryFee: Prisma.Decimal }
  ): Promise<void> {
    await prisma.order.update({
      where: { id: orderId },
      data: {
        orderType: 'DELIVERY',
        deliveryAddress: data.address,
        deliveryZipCode: data.zipCode,
        deliveryFee: data.deliveryFee,
      },
    });
  }

  async updateOrderTotals(
    orderId: string,
    totals: { subtotal: number; tax: number; total: number }
  ): Promise<void> {
    await prisma.order.update({
      where: { id: orderId },
      data: {
        subtotal: new Prisma.Decimal(totals.subtotal),
        tax: new Prisma.Decimal(totals.tax),
        total: new Prisma.Decimal(totals.total),
      },
    });
  }

  async confirmOrder(
    orderId: string,
    data: {
      customerId?: string;
      estimatedPickupTime: Date;
      estimatedDeliveryTime?: Date | null;
    }
  ): Promise<void> {
    await prisma.order.update({
      where: { id: orderId },
      data: {
        status: OrderStatus.CONFIRMED,
        customerId: data.customerId,
        estimatedPickupTime: data.estimatedPickupTime,
        estimatedDeliveryTime: data.estimatedDeliveryTime,
      },
    });
  }

  // Order item operations
  async createOrderItem(data: OrderItemCreateData): Promise<OrderItemWithDetails> {
    return prisma.orderItem.create({
      data: {
        orderId: data.orderId,
        menuItemId: data.menuItemId,
        quantity: data.quantity,
        unitPrice: new Prisma.Decimal(data.unitPrice),
        totalPrice: new Prisma.Decimal(data.totalPrice),
        specialInstructions: data.specialInstructions,
        modifiers: {
          create: data.modifiers.map((mod) => ({
            modifierId: mod.modifierId,
            priceModifier: new Prisma.Decimal(mod.priceModifier),
          })),
        },
      },
      select: {
        id: true,
        quantity: true,
        unitPrice: true,
        totalPrice: true,
        specialInstructions: true,
        menuItem: {
          select: { id: true, name: true },
        },
        modifiers: {
          select: {
            modifier: {
              select: { id: true, name: true },
            },
          },
        },
      },
    });
  }

  async findOrderItems(orderId: string): Promise<OrderItemWithDetails[]> {
    return prisma.orderItem.findMany({
      where: { orderId },
      select: {
        id: true,
        quantity: true,
        unitPrice: true,
        totalPrice: true,
        specialInstructions: true,
        menuItem: {
          select: { id: true, name: true },
        },
        modifiers: {
          select: {
            modifier: {
              select: { id: true, name: true },
            },
          },
        },
      },
    });
  }

  async updateOrderItemQuantity(
    itemId: string,
    quantity: number,
    totalPrice: number
  ): Promise<void> {
    await prisma.orderItem.update({
      where: { id: itemId },
      data: {
        quantity,
        totalPrice: new Prisma.Decimal(totalPrice),
      },
    });
  }

  async updateOrderItemInstructions(itemId: string, specialInstructions: string): Promise<void> {
    await prisma.orderItem.update({
      where: { id: itemId },
      data: { specialInstructions },
    });
  }

  async deleteOrderItem(itemId: string): Promise<void> {
    await prisma.orderItem.delete({
      where: { id: itemId },
    });
  }

  async getOrderSubtotal(orderId: string): Promise<number> {
    const items = await prisma.orderItem.findMany({
      where: { orderId },
      select: { totalPrice: true },
    });
    return items.reduce((sum, item) => sum + Number(item.totalPrice), 0);
  }

  // Menu item operations
  async findMenuItemByName(restaurantId: string, name: string): Promise<MenuItemWithModifiers | null> {
    // Try exact match first
    let item = await prisma.menuItem.findFirst({
      where: {
        category: { restaurantId },
        name: { mode: 'insensitive', equals: name },
        isAvailable: true,
      },
      select: {
        id: true,
        name: true,
        basePrice: true,
        isAvailable: true,
        aliases: true,
        modifierGroups: {
          select: {
            id: true,
            name: true,
            modifiers: {
              select: { id: true, name: true, priceModifier: true },
            },
          },
        },
      },
    });

    if (item) return item;

    // Try contains match
    item = await prisma.menuItem.findFirst({
      where: {
        category: { restaurantId },
        name: { mode: 'insensitive', contains: name },
        isAvailable: true,
      },
      select: {
        id: true,
        name: true,
        basePrice: true,
        isAvailable: true,
        aliases: true,
        modifierGroups: {
          select: {
            id: true,
            name: true,
            modifiers: {
              select: { id: true, name: true, priceModifier: true },
            },
          },
        },
      },
    });

    return item;
  }

  async findAllMenuItems(restaurantId: string): Promise<MenuItemWithModifiers[]> {
    return prisma.menuItem.findMany({
      where: {
        category: { restaurantId },
        isAvailable: true,
      },
      select: {
        id: true,
        name: true,
        basePrice: true,
        isAvailable: true,
        aliases: true,
        modifierGroups: {
          select: {
            id: true,
            name: true,
            modifiers: {
              select: { id: true, name: true, priceModifier: true },
            },
          },
        },
      },
    });
  }

  async findModifierByName(
    menuItemId: string,
    modifierName: string
  ): Promise<{ id: string; priceModifier: Prisma.Decimal } | null> {
    const groups = await prisma.modifierGroup.findMany({
      where: { menuItemId },
      select: {
        modifiers: {
          select: { id: true, name: true, priceModifier: true },
        },
      },
    });

    const searchName = modifierName.toLowerCase();
    for (const group of groups) {
      for (const modifier of group.modifiers) {
        if (modifier.name.toLowerCase().includes(searchName)) {
          return { id: modifier.id, priceModifier: modifier.priceModifier };
        }
      }
    }

    return null;
  }

  // Delivery zone operations
  async findDeliveryZone(
    restaurantId: string,
    zipCode: string
  ): Promise<{ deliveryFee: Prisma.Decimal; minOrderAmount: Prisma.Decimal | null; isActive: boolean } | null> {
    return prisma.deliveryZone.findUnique({
      where: {
        restaurantId_zipCode: { restaurantId, zipCode },
      },
      select: {
        deliveryFee: true,
        minOrderAmount: true,
        isActive: true,
      },
    });
  }

  // Customer operations
  async findCustomerByPhone(phone: string): Promise<Customer | null> {
    return prisma.customer.findUnique({
      where: { phone },
    });
  }

  async createCustomer(phone: string, name?: string): Promise<Customer> {
    return prisma.customer.create({
      data: {
        phone,
        name,
        isGuest: true,
      },
    });
  }

  async updateCustomerName(customerId: string, name: string): Promise<Customer> {
    return prisma.customer.update({
      where: { id: customerId },
      data: { name },
    });
  }

  async updateCustomerOrderStats(customerId: string): Promise<void> {
    await prisma.customer.update({
      where: { id: customerId },
      data: {
        lastOrderAt: new Date(),
        totalOrders: { increment: 1 },
      },
    });
  }

  // Conversation operations
  async createConversation(data: CreateConversationData): Promise<Conversation> {
    return prisma.conversation.create({
      data: {
        orderId: data.orderId,
        userAgent: data.userAgent,
        ipAddress: data.ipAddress,
      },
    });
  }

  async createConversationMessage(
    conversationId: string,
    role: MessageRole,
    content: string
  ): Promise<ConversationMessage> {
    return prisma.conversationMessage.create({
      data: {
        conversationId,
        role,
        content,
      },
    });
  }

  async endConversation(conversationId: string, duration: number): Promise<void> {
    await prisma.conversation.update({
      where: { id: conversationId },
      data: {
        duration,
        endedAt: new Date(),
      },
    });
  }

  async updateConversationElevenLabsId(conversationId: string, elevenLabsId: string): Promise<void> {
    await prisma.conversation.update({
      where: { id: conversationId },
      data: { conversationId: elevenLabsId },
    });
  }

  async getConversationMessageCount(conversationId: string): Promise<number> {
    return prisma.conversationMessage.count({
      where: { conversationId },
    });
  }

  // Transaction helper for creating order and conversation together
  async createOrderWithConversation(
    orderData: CreateOrderData,
    conversationData: Omit<CreateConversationData, 'orderId'>
  ): Promise<{ order: Order; conversation: Conversation }> {
    return prisma.$transaction(async (tx) => {
      const order = await tx.order.create({
        data: {
          restaurantId: orderData.restaurantId,
          customerId: orderData.customerId,
          orderNumber: orderData.orderNumber,
          orderType: 'PICKUP',
          status: 'PENDING',
          subtotal: new Prisma.Decimal(0),
          tax: new Prisma.Decimal(0),
          total: new Prisma.Decimal(0),
        },
      });

      const conversation = await tx.conversation.create({
        data: {
          orderId: order.id,
          userAgent: conversationData.userAgent,
          ipAddress: conversationData.ipAddress,
        },
      });

      return { order, conversation };
    });
  }
}
