import { Request, Response, NextFunction } from 'express';
import { DeliveryZonesService } from './delivery-zones.service';
import { asyncHandler } from '../../core/utils/async-handler';
import { sendSuccess, sendCreated, sendNoContent } from '../../core/utils/response';
import { CreateDeliveryZoneDto } from './dto/create-delivery-zone.dto';
import { CheckDeliveryDto } from './dto/check-delivery.dto';

export class DeliveryZonesController {
  private service: DeliveryZonesService;

  constructor() {
    this.service = new DeliveryZonesService();
  }

  create = asyncHandler(async (req: Request, res: Response, _next: NextFunction) => {
    const userId = req.user!.id;
    const restaurantId = req.params.restaurantId as string;
    const data = req.body as CreateDeliveryZoneDto;
    const zone = await this.service.create(restaurantId, userId, data);
    sendCreated(res, zone, 'Delivery zone created successfully');
  });

  list = asyncHandler(async (req: Request, res: Response, _next: NextFunction) => {
    const userId = req.user!.id;
    const restaurantId = req.params.restaurantId as string;
    const zones = await this.service.list(restaurantId, userId);
    sendSuccess(res, zones, 'Delivery zones retrieved successfully');
  });

  checkDelivery = asyncHandler(async (req: Request, res: Response, _next: NextFunction) => {
    const restaurantId = req.params.restaurantId as string;
    const { zipCode } = req.body as CheckDeliveryDto;
    const result = await this.service.checkDelivery(restaurantId, zipCode);
    sendSuccess(res, result, 'Delivery check completed');
  });

  delete = asyncHandler(async (req: Request, res: Response, _next: NextFunction) => {
    const userId = req.user!.id;
    const restaurantId = req.params.restaurantId as string;
    const zoneId = req.params.zoneId as string;
    await this.service.delete(restaurantId, zoneId, userId);
    sendNoContent(res);
  });
}
