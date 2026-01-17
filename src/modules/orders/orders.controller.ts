import { Request, Response, NextFunction } from 'express';
import { OrdersService } from './orders.service';
import { asyncHandler } from '../../core/utils/async-handler';
import { sendSuccess, sendCreated } from '../../core/utils/response';
import { CreateOrderDto } from './dto/create-order.dto';
import { UpdateOrderStatusDto } from './dto/update-order-status.dto';
import { OrderStatus } from '@prisma/client';

export class OrdersController {
  private service: OrdersService;

  constructor() {
    this.service = new OrdersService();
  }

  create = asyncHandler(async (req: Request, res: Response, _next: NextFunction) => {
    const restaurantId = req.params.restaurantId as string;
    const data = req.body as CreateOrderDto;
    const order = await this.service.create(restaurantId, data);
    sendCreated(res, order, 'Order created successfully');
  });

  list = asyncHandler(async (req: Request, res: Response, _next: NextFunction) => {
    const userId = req.user!.id;
    const restaurantId = req.params.restaurantId as string;
    const filters = {
      status: req.query.status as string | undefined,
      page: parseInt(req.query.page as string) || 1,
      limit: parseInt(req.query.limit as string) || 10,
    };
    const result = await this.service.listByRestaurant(restaurantId, userId, filters);
    sendSuccess(res, result, 'Orders retrieved successfully');
  });

  getById = asyncHandler(async (req: Request, res: Response, _next: NextFunction) => {
    const orderId = req.params.orderId as string;
    const order = await this.service.getById(orderId);
    sendSuccess(res, order, 'Order retrieved successfully');
  });

  updateStatus = asyncHandler(async (req: Request, res: Response, _next: NextFunction) => {
    const userId = req.user!.id;
    const orderId = req.params.orderId as string;
    const { status } = req.body as UpdateOrderStatusDto;
    const order = await this.service.updateStatus(orderId, userId, status as OrderStatus);
    sendSuccess(res, order, 'Order status updated successfully');
  });
}
