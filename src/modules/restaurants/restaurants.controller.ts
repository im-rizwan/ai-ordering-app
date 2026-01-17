import { Request, Response, NextFunction } from 'express';
import { RestaurantsService } from './restaurants.service';
import { asyncHandler } from '../../core/utils/async-handler';
import { sendSuccess, sendCreated, sendNoContent } from '../../core/utils/response';
import { CreateRestaurantDto } from './dto/create-restaurant.dto';
import { UpdateRestaurantDto } from './dto/update-restaurant.dto';

export class RestaurantsController {
  private service: RestaurantsService;

  constructor() {
    this.service = new RestaurantsService();
  }

  create = asyncHandler(async (req: Request, res: Response, _next: NextFunction) => {
    const userId = req.user!.id;
    const data = req.body as CreateRestaurantDto;
    const restaurant = await this.service.create(userId, data);
    sendCreated(res, restaurant, 'Restaurant created successfully');
  });

  list = asyncHandler(async (req: Request, res: Response, _next: NextFunction) => {
    const userId = req.user!.id;
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;
    const result = await this.service.list(userId, page, limit);
    sendSuccess(res, result, 'Restaurants retrieved successfully');
  });

  getById = asyncHandler(async (req: Request, res: Response, _next: NextFunction) => {
    const userId = req.user!.id;
    const restaurantId = req.params.restaurantId as string;
    const restaurant = await this.service.getById(restaurantId, userId);
    sendSuccess(res, restaurant, 'Restaurant retrieved successfully');
  });

  update = asyncHandler(async (req: Request, res: Response, _next: NextFunction) => {
    const userId = req.user!.id;
    const restaurantId = req.params.restaurantId as string;
    const data = req.body as UpdateRestaurantDto;
    const restaurant = await this.service.update(restaurantId, userId, data);
    sendSuccess(res, restaurant, 'Restaurant updated successfully');
  });

  delete = asyncHandler(async (req: Request, res: Response, _next: NextFunction) => {
    const userId = req.user!.id;
    const restaurantId = req.params.restaurantId as string;
    await this.service.delete(restaurantId, userId);
    sendNoContent(res);
  });
}
