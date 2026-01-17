import { Request, Response, NextFunction } from 'express';
import { CustomersService } from './customers.service';
import { asyncHandler } from '../../core/utils/async-handler';
import { sendSuccess, sendCreated } from '../../core/utils/response';
import { CreateCustomerDto } from './dto/create-customer.dto';
import { CreateCustomerAddressDto } from './dto/create-customer-address.dto';

export class CustomersController {
  private service: CustomersService;

  constructor() {
    this.service = new CustomersService();
  }

  findOrCreate = asyncHandler(async (req: Request, res: Response, _next: NextFunction) => {
    const data = req.body as CreateCustomerDto;
    const { customer, isNew } = await this.service.findOrCreate(data);

    if (isNew) {
      sendCreated(res, customer, 'Customer created successfully');
    } else {
      sendSuccess(res, customer, 'Customer found');
    }
  });

  getById = asyncHandler(async (req: Request, res: Response, _next: NextFunction) => {
    const customerId = req.params.customerId as string;
    const customer = await this.service.getById(customerId);
    sendSuccess(res, customer, 'Customer retrieved successfully');
  });

  addAddress = asyncHandler(async (req: Request, res: Response, _next: NextFunction) => {
    const customerId = req.params.customerId as string;
    const data = req.body as CreateCustomerAddressDto;
    const address = await this.service.addAddress(customerId, data);
    sendCreated(res, address, 'Address added successfully');
  });
}
