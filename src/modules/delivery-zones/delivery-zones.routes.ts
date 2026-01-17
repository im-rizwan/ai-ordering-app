import { Router } from 'express';
import { DeliveryZonesController } from './delivery-zones.controller';
import { validate } from '../../core/middleware/validator';
import { authenticate } from '../../core/middleware/auth.middleware';
import {
  createDeliveryZoneSchema,
  deliveryZoneParamsSchema,
  restaurantParamsSchema,
} from './dto/create-delivery-zone.dto';
import { checkDeliverySchema } from './dto/check-delivery.dto';

const router = Router({ mergeParams: true });
const controller = new DeliveryZonesController();

/**
 * @openapi
 * /v1/restaurants/{restaurantId}/delivery-zones:
 *   post:
 *     tags:
 *       - Delivery Zones
 *     summary: Add delivery zone
 *     description: Add a new delivery zone for a restaurant
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: restaurantId
 *         required: true
 *         schema:
 *           type: string
 *         description: Restaurant ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - zipCode
 *             properties:
 *               zipCode:
 *                 type: string
 *                 example: "10001"
 *               deliveryFee:
 *                 type: number
 *                 example: 3.99
 *               minOrderAmount:
 *                 type: number
 *                 example: 15.00
 *               isActive:
 *                 type: boolean
 *                 default: true
 *     responses:
 *       201:
 *         description: Delivery zone created successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   $ref: '#/components/schemas/DeliveryZone'
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden - not the owner
 *       404:
 *         description: Restaurant not found
 *       409:
 *         description: ZIP code already exists
 */
router.post(
  '/:restaurantId/delivery-zones',
  authenticate,
  validate(createDeliveryZoneSchema),
  controller.create
);

/**
 * @openapi
 * /v1/restaurants/{restaurantId}/delivery-zones:
 *   get:
 *     tags:
 *       - Delivery Zones
 *     summary: List delivery zones
 *     description: Get all delivery zones for a restaurant
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: restaurantId
 *         required: true
 *         schema:
 *           type: string
 *         description: Restaurant ID
 *     responses:
 *       200:
 *         description: Delivery zones retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/DeliveryZone'
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden
 *       404:
 *         description: Restaurant not found
 */
router.get(
  '/:restaurantId/delivery-zones',
  authenticate,
  validate(restaurantParamsSchema),
  controller.list
);

/**
 * @openapi
 * /v1/restaurants/{restaurantId}/delivery-zones/check:
 *   post:
 *     tags:
 *       - Delivery Zones
 *     summary: Check delivery availability
 *     description: Check if delivery is available for a ZIP code (public)
 *     parameters:
 *       - in: path
 *         name: restaurantId
 *         required: true
 *         schema:
 *           type: string
 *         description: Restaurant ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - zipCode
 *             properties:
 *               zipCode:
 *                 type: string
 *                 example: "10001"
 *     responses:
 *       200:
 *         description: Delivery check completed
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: object
 *                   properties:
 *                     available:
 *                       type: boolean
 *                       example: true
 *                     deliveryFee:
 *                       type: number
 *                       example: 3.99
 *                     minOrderAmount:
 *                       type: number
 *                       example: 15.00
 */
router.post(
  '/:restaurantId/delivery-zones/check',
  validate(checkDeliverySchema),
  controller.checkDelivery
);

/**
 * @openapi
 * /v1/restaurants/{restaurantId}/delivery-zones/{zoneId}:
 *   delete:
 *     tags:
 *       - Delivery Zones
 *     summary: Delete delivery zone
 *     description: Delete a delivery zone
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: restaurantId
 *         required: true
 *         schema:
 *           type: string
 *       - in: path
 *         name: zoneId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       204:
 *         description: Delivery zone deleted successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden
 *       404:
 *         description: Delivery zone not found
 */
router.delete(
  '/:restaurantId/delivery-zones/:zoneId',
  authenticate,
  validate(deliveryZoneParamsSchema),
  controller.delete
);

export default router;
