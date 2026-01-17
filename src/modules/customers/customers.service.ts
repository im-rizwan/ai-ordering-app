import { Customer, CustomerAddress } from '@prisma/client';
import { NotFoundError } from '../../core/errors/app-error';
import { CustomersRepository } from './customers.repository';
import { CreateCustomerDto } from './dto/create-customer.dto';
import { CreateCustomerAddressDto } from './dto/create-customer-address.dto';
import { CustomerWithAddresses } from './types/customer.types';

export class CustomersService {
  private repository: CustomersRepository;

  constructor() {
    this.repository = new CustomersRepository();
  }

  async findOrCreate(data: CreateCustomerDto): Promise<{ customer: Customer; isNew: boolean }> {
    // Try to find existing customer
    const existing = await this.repository.findByPhoneOrEmail(data.phone, data.email);

    if (existing) {
      return { customer: existing, isNew: false };
    }

    // Create new customer
    const customer = await this.repository.create({
      phone: data.phone,
      email: data.email,
      name: data.name,
      isGuest: true,
    });

    return { customer, isNew: true };
  }

  async getById(customerId: string): Promise<CustomerWithAddresses> {
    const customer = await this.repository.findById(customerId);

    if (!customer) {
      throw new NotFoundError('Customer not found');
    }

    return customer;
  }

  async addAddress(customerId: string, data: CreateCustomerAddressDto): Promise<CustomerAddress> {
    // Verify customer exists
    const customer = await this.repository.findById(customerId);
    if (!customer) {
      throw new NotFoundError('Customer not found');
    }

    return this.repository.createAddress({
      customerId,
      ...data,
    });
  }
}
