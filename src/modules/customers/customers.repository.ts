import { prisma } from '../../core/database/prisma.client';
import { Customer, CustomerAddress } from '@prisma/client';
import {
  CreateCustomerData,
  CreateCustomerAddressData,
  CustomerWithAddresses,
} from './types/customer.types';

export class CustomersRepository {
  async create(data: CreateCustomerData): Promise<Customer> {
    return prisma.customer.create({
      data,
    });
  }

  async findById(id: string): Promise<CustomerWithAddresses | null> {
    return prisma.customer.findUnique({
      where: { id },
      include: {
        addresses: {
          orderBy: { isDefault: 'desc' },
        },
      },
    });
  }

  async findByPhone(phone: string): Promise<Customer | null> {
    return prisma.customer.findUnique({
      where: { phone },
    });
  }

  async findByEmail(email: string): Promise<Customer | null> {
    return prisma.customer.findUnique({
      where: { email },
    });
  }

  async findByPhoneOrEmail(phone?: string, email?: string): Promise<Customer | null> {
    if (phone) {
      const customer = await this.findByPhone(phone);
      if (customer) return customer;
    }

    if (email) {
      const customer = await this.findByEmail(email);
      if (customer) return customer;
    }

    return null;
  }

  async createAddress(data: CreateCustomerAddressData): Promise<CustomerAddress> {
    // If this is the default address, unset any existing default
    if (data.isDefault) {
      await prisma.customerAddress.updateMany({
        where: { customerId: data.customerId, isDefault: true },
        data: { isDefault: false },
      });
    }

    return prisma.customerAddress.create({
      data,
    });
  }

  async updateOrderStats(customerId: string): Promise<void> {
    await prisma.customer.update({
      where: { id: customerId },
      data: {
        lastOrderAt: new Date(),
        totalOrders: { increment: 1 },
      },
    });
  }
}
