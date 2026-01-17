import { VoiceRepository } from './voice.repository';
import { OrderUpdate } from './types/voice.types';

const TAX_RATE = 0.0875; // 8.75% tax rate

interface ToolCallResult {
  success: boolean;
  message: string;
  orderUpdate?: OrderUpdate;
  data?: Record<string, unknown>;
}

export class VoiceOrderStateHandler {
  private orderId: string;
  private restaurantId: string;
  private repository: VoiceRepository;

  constructor(orderId: string, restaurantId: string) {
    this.orderId = orderId;
    this.restaurantId = restaurantId;
    this.repository = new VoiceRepository();
  }

  async handleToolCall(toolName: string, parameters: Record<string, unknown>): Promise<ToolCallResult> {
    switch (toolName) {
      case 'add_item':
        return this.addItem(parameters);
      case 'remove_item':
        return this.removeItem(parameters);
      case 'modify_item':
        return this.modifyItem(parameters);
      case 'set_order_type':
        return this.setOrderType(parameters);
      case 'check_delivery':
        return this.checkDelivery(parameters);
      case 'set_delivery_address':
        return this.setDeliveryAddress(parameters);
      case 'get_order_summary':
        return this.getOrderSummary();
      case 'confirm_order':
        return this.confirmOrder(parameters);
      default:
        return {
          success: false,
          message: `Unknown tool: ${toolName}`,
        };
    }
  }

  private async addItem(params: Record<string, unknown>): Promise<ToolCallResult> {
    const itemName = params.item_name as string;
    const quantity = (params.quantity as number) || 1;
    const modifierNames = params.modifiers
      ? (params.modifiers as string).split(',').map((m) => m.trim().toLowerCase())
      : [];
    const specialInstructions = params.special_instructions as string | undefined;

    // Find menu item by name or alias
    const menuItem = await this.findMenuItem(itemName);
    if (!menuItem) {
      return {
        success: false,
        message: `Sorry, I couldn't find "${itemName}" on our menu. Could you please try a different item or ask me what's available?`,
      };
    }

    if (!menuItem.isAvailable) {
      return {
        success: false,
        message: `Sorry, "${menuItem.name}" is currently unavailable. Would you like to try something else?`,
      };
    }

    // Find modifiers if specified
    const matchedModifiers: Array<{ modifierId: string; priceModifier: number }> = [];
    for (const modName of modifierNames) {
      const modifier = await this.repository.findModifierByName(menuItem.id, modName);
      if (modifier) {
        matchedModifiers.push({
          modifierId: modifier.id,
          priceModifier: Number(modifier.priceModifier),
        });
      }
    }

    // Calculate unit price with modifiers
    let unitPrice = Number(menuItem.basePrice);
    for (const mod of matchedModifiers) {
      unitPrice += mod.priceModifier;
    }
    const totalPrice = unitPrice * quantity;

    // Create order item
    const orderItem = await this.repository.createOrderItem({
      orderId: this.orderId,
      menuItemId: menuItem.id,
      quantity,
      unitPrice,
      totalPrice,
      specialInstructions,
      modifiers: matchedModifiers,
    });

    // Recalculate order totals
    await this.recalculateTotals();

    const orderUpdate = await this.getOrderUpdate();

    const modifierList =
      orderItem.modifiers.length > 0
        ? ` with ${orderItem.modifiers.map((m) => m.modifier.name).join(', ')}`
        : '';

    return {
      success: true,
      message: `Added ${quantity} ${menuItem.name}${modifierList} to your order. The item total is $${totalPrice.toFixed(2)}.`,
      orderUpdate,
    };
  }

  private async removeItem(params: Record<string, unknown>): Promise<ToolCallResult> {
    const itemName = params.item_name as string;
    const quantity = params.quantity as number | undefined;

    // Find the order item
    const orderItem = await this.findOrderItem(itemName);
    if (!orderItem) {
      return {
        success: false,
        message: `I couldn't find "${itemName}" in your order. Would you like me to read back your current order?`,
      };
    }

    if (quantity && quantity < orderItem.quantity) {
      // Reduce quantity
      const newQuantity = orderItem.quantity - quantity;
      const newTotalPrice = Number(orderItem.unitPrice) * newQuantity;

      await this.repository.updateOrderItemQuantity(orderItem.id, newQuantity, newTotalPrice);
    } else {
      // Remove entire item
      await this.repository.deleteOrderItem(orderItem.id);
    }

    await this.recalculateTotals();
    const orderUpdate = await this.getOrderUpdate();

    return {
      success: true,
      message: `Removed ${quantity || 'all'} ${orderItem.menuItem.name} from your order.`,
      orderUpdate,
    };
  }

  private async modifyItem(params: Record<string, unknown>): Promise<ToolCallResult> {
    const itemName = params.item_name as string;
    const newQuantity = params.new_quantity as number | undefined;
    const specialInstructions = params.special_instructions as string | undefined;

    const orderItem = await this.findOrderItem(itemName);
    if (!orderItem) {
      return {
        success: false,
        message: `I couldn't find "${itemName}" in your order.`,
      };
    }

    if (newQuantity !== undefined) {
      const newTotalPrice = Number(orderItem.unitPrice) * newQuantity;
      await this.repository.updateOrderItemQuantity(orderItem.id, newQuantity, newTotalPrice);
    }

    if (specialInstructions !== undefined) {
      await this.repository.updateOrderItemInstructions(orderItem.id, specialInstructions);
    }

    await this.recalculateTotals();
    const orderUpdate = await this.getOrderUpdate();

    return {
      success: true,
      message: `Updated ${orderItem.menuItem.name} in your order.`,
      orderUpdate,
    };
  }

  private async setOrderType(params: Record<string, unknown>): Promise<ToolCallResult> {
    const orderType = params.order_type as string;

    if (orderType !== 'PICKUP' && orderType !== 'DELIVERY') {
      return {
        success: false,
        message: 'Order type must be either PICKUP or DELIVERY.',
      };
    }

    await this.repository.updateOrderType(this.orderId, orderType);

    const orderUpdate = await this.getOrderUpdate();

    return {
      success: true,
      message: `Your order is set for ${orderType.toLowerCase()}.`,
      orderUpdate,
    };
  }

  private async checkDelivery(params: Record<string, unknown>): Promise<ToolCallResult> {
    const zipCode = params.zip_code as string;

    const deliveryZone = await this.repository.findDeliveryZone(this.restaurantId, zipCode);

    if (!deliveryZone || !deliveryZone.isActive) {
      return {
        success: true,
        message: `Sorry, we don't deliver to ${zipCode}. Would you like to place a pickup order instead?`,
        data: { available: false, zipCode },
      };
    }

    const fee = Number(deliveryZone.deliveryFee);
    const minOrder = deliveryZone.minOrderAmount ? Number(deliveryZone.minOrderAmount) : null;

    let message = `Great news! We deliver to ${zipCode}. The delivery fee is $${fee.toFixed(2)}.`;
    if (minOrder) {
      message += ` There's a minimum order of $${minOrder.toFixed(2)} for delivery.`;
    }

    return {
      success: true,
      message,
      data: {
        available: true,
        zipCode,
        deliveryFee: fee,
        minOrderAmount: minOrder,
      },
    };
  }

  private async setDeliveryAddress(params: Record<string, unknown>): Promise<ToolCallResult> {
    const address = params.address as string;
    const zipCode = params.zip_code as string;

    // Verify delivery zone
    const deliveryZone = await this.repository.findDeliveryZone(this.restaurantId, zipCode);

    if (!deliveryZone || !deliveryZone.isActive) {
      return {
        success: false,
        message: `Sorry, we don't deliver to ${zipCode}. Please choose a different address or switch to pickup.`,
      };
    }

    await this.repository.updateOrderDelivery(this.orderId, {
      address,
      zipCode,
      deliveryFee: deliveryZone.deliveryFee,
    });

    await this.recalculateTotals();
    const orderUpdate = await this.getOrderUpdate();

    return {
      success: true,
      message: `I've set your delivery address to ${address}. The delivery fee is $${Number(deliveryZone.deliveryFee).toFixed(2)}.`,
      orderUpdate,
    };
  }

  private async getOrderSummary(): Promise<ToolCallResult> {
    const order = await this.repository.findOrderById(this.orderId);

    if (!order) {
      return {
        success: false,
        message: 'Order not found.',
      };
    }

    if (order.orderItems.length === 0) {
      return {
        success: true,
        message: "Your order is currently empty. What would you like to add?",
        data: { items: [], total: 0 },
      };
    }

    const itemDescriptions = order.orderItems.map((item) => {
      const modifiers =
        item.modifiers.length > 0
          ? ` (${item.modifiers.map((m) => m.modifier.name).join(', ')})`
          : '';
      return `${item.quantity}x ${item.menuItem.name}${modifiers} - $${Number(item.totalPrice).toFixed(2)}`;
    });

    const summary = [
      `Here's your order:`,
      ...itemDescriptions,
      `Subtotal: $${Number(order.subtotal).toFixed(2)}`,
      order.orderType === 'DELIVERY' && Number(order.deliveryFee) > 0
        ? `Delivery Fee: $${Number(order.deliveryFee).toFixed(2)}`
        : null,
      `Tax: $${Number(order.tax).toFixed(2)}`,
      `Total: $${Number(order.total).toFixed(2)}`,
    ]
      .filter(Boolean)
      .join('\n');

    const orderUpdate = await this.getOrderUpdate();

    return {
      success: true,
      message: summary,
      orderUpdate,
    };
  }

  private async confirmOrder(params: Record<string, unknown>): Promise<ToolCallResult> {
    const customerName = params.customer_name as string | undefined;
    const customerPhone = params.customer_phone as string | undefined;

    const order = await this.repository.findOrderById(this.orderId);

    if (!order) {
      return { success: false, message: 'Order not found.' };
    }

    if (order.orderItems.length === 0) {
      return {
        success: false,
        message: "Your order is empty. Please add some items before confirming.",
      };
    }

    // Check order type
    if (!order.orderType) {
      return {
        success: false,
        message: 'Please specify if this is for pickup or delivery.',
      };
    }

    // For delivery, check address
    if (order.orderType === 'DELIVERY' && !order.deliveryAddress) {
      return {
        success: false,
        message: 'Please provide a delivery address.',
      };
    }

    // Create/update customer if info provided
    let customerId = order.customerId;
    if (customerPhone || customerName) {
      const customer = await this.findOrCreateCustomer(customerPhone, customerName);
      if (customer) {
        customerId = customer.id;
      }
    }

    // Calculate estimated times
    const now = new Date();
    const estimatedPickupTime = new Date(now.getTime() + order.restaurant.defaultPickupTimeMin * 60 * 1000);
    const estimatedDeliveryTime =
      order.orderType === 'DELIVERY'
        ? new Date(now.getTime() + order.restaurant.defaultDeliveryTimeMin * 60 * 1000)
        : null;

    // Update order status to confirmed
    await this.repository.confirmOrder(this.orderId, {
      customerId: customerId || undefined,
      estimatedPickupTime,
      estimatedDeliveryTime,
    });

    // Update customer stats if exists
    if (customerId) {
      await this.repository.updateCustomerOrderStats(customerId);
    }

    const orderUpdate = await this.getOrderUpdate();
    const timeEstimate =
      order.orderType === 'PICKUP'
        ? `${order.restaurant.defaultPickupTimeMin} minutes`
        : `${order.restaurant.defaultDeliveryTimeMin} minutes`;

    return {
      success: true,
      message: `Your order is confirmed! Order number is ${order.orderNumber}. Your ${order.orderType.toLowerCase()} will be ready in approximately ${timeEstimate}. Thank you for your order!`,
      orderUpdate,
      data: {
        orderNumber: order.orderNumber,
        estimatedTime: timeEstimate,
        total: Number(order.total),
      },
    };
  }

  private async findMenuItem(name: string) {
    const searchName = name.toLowerCase();

    // First try direct match
    let item = await this.repository.findMenuItemByName(this.restaurantId, name);
    if (item) return item;

    // Try alias match
    const items = await this.repository.findAllMenuItems(this.restaurantId);
    for (const menuItem of items) {
      if (menuItem.aliases.some((alias) => alias.toLowerCase().includes(searchName))) {
        return menuItem;
      }
    }

    return null;
  }

  private async findOrderItem(itemName: string) {
    const searchName = itemName.toLowerCase();

    const orderItems = await this.repository.findOrderItems(this.orderId);

    // Try exact match first
    for (const item of orderItems) {
      if (item.menuItem.name.toLowerCase() === searchName) {
        return item;
      }
    }

    // Try contains match
    for (const item of orderItems) {
      if (item.menuItem.name.toLowerCase().includes(searchName)) {
        return item;
      }
    }

    return null;
  }

  private async findOrCreateCustomer(phone?: string, name?: string) {
    if (!phone) return null;

    let customer = await this.repository.findCustomerByPhone(phone);

    if (!customer) {
      customer = await this.repository.createCustomer(phone, name);
    } else if (name && !customer.name) {
      customer = await this.repository.updateCustomerName(customer.id, name);
    }

    return customer;
  }

  private async recalculateTotals(): Promise<void> {
    const order = await this.repository.findOrderById(this.orderId);
    if (!order) return;

    const subtotal = await this.repository.getOrderSubtotal(this.orderId);
    const deliveryFee = Number(order.deliveryFee);
    const tax = Math.round(subtotal * TAX_RATE * 100) / 100;
    const total = Math.round((subtotal + deliveryFee + tax) * 100) / 100;

    await this.repository.updateOrderTotals(this.orderId, { subtotal, tax, total });
  }

  private async getOrderUpdate(): Promise<OrderUpdate> {
    const order = await this.repository.findOrderById(this.orderId);

    if (!order) {
      throw new Error('Order not found');
    }

    return {
      orderId: order.id,
      items: order.orderItems.map((item) => ({
        id: item.id,
        name: item.menuItem.name,
        quantity: item.quantity,
        unitPrice: Number(item.unitPrice),
        totalPrice: Number(item.totalPrice),
        modifiers: item.modifiers.map((m) => m.modifier.name),
        specialInstructions: item.specialInstructions || undefined,
      })),
      subtotal: Number(order.subtotal),
      tax: Number(order.tax),
      deliveryFee: Number(order.deliveryFee),
      total: Number(order.total),
      orderType: order.orderType || undefined,
      status: order.status,
    };
  }
}
