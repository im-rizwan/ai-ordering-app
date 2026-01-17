import { Customer, CustomerAddress } from '@prisma/client';

export interface CustomerWithAddresses extends Customer {
  addresses: CustomerAddress[];
}

export interface CreateCustomerData {
  phone?: string;
  email?: string;
  name?: string;
  isGuest?: boolean;
}

export interface CreateCustomerAddressData {
  customerId: string;
  label?: string;
  addressLine1: string;
  addressLine2?: string;
  city: string;
  state: string;
  zipCode: string;
  isDefault?: boolean;
}
