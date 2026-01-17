import { Router } from 'express';
import { OrdersController } from './orders.controller';
import { validate } from '../../core/middleware/validator';
import { authenticate } from '../../core/middleware/auth.middleware';
import { createOrderSchema, restaurantParamsSchema } from './dto/create-order.dto';
import { updateOrderStatusSchema, orderIdParamSchema } from './dto/update-order-status.dto';

const router = Router({ mergeParams: true });
const controller = new OrdersController();

/**
 * @openapi
 * /v1/restaurants/{restaurantId}/orders:
 *   post:
 *     tags:
 *       - Orders
 *     summary: Create an order
 *     description: Create a new order for a restaurant (public)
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
 *               - orderType
 *               - items
 *             properties:
 *               customerId:
 *                 type: string
 *               customerAddressId:
 *                 type: string
 *               orderType:
 *                 type: string
 *                 enum: [PICKUP, DELIVERY]
 *               deliveryZipCode:
 *                 type: string
 *                 example: "10001"
 *               deliveryAddress:
 *                 type: string
 *                 example: 123 Main St, Apt 4B
 *               specialInstructions:
 *                 type: string
 *               items:
 *                 type: array
 *                 items:
 *                   type: object
 *                   required:
 *                     - menuItemId
 *                     - quantity
 *                   properties:
 *                     menuItemId:
 *                       type: string
 *                     quantity:
 *                       type: integer
 *                       minimum: 1
 *                     specialInstructions:
 *                       type: string
 *                     modifierIds:
 *                       type: array
 *                       items:
 *                         type: string
 *     responses:
 *       201:
 *         description: Order created successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   $ref: '#/components/schemas/OrderWithDetails'
 *       400:
 *         description: Bad request (item not available, delivery not available, etc.)
 *       404:
 *         description: Restaurant or item not found
 *       422:
 *         description: Validation error
 */
router.post(
  '/restaurants/:restaurantId/orders',
  validate(createOrderSchema),
  controller.create
);

/**
 * @openapi
 * /v1/restaurants/{restaurantId}/orders:
 *   get:
 *     tags:
 *       - Orders
 *     summary: List restaurant orders
 *     description: Get all orders for a restaurant with optional filters (auth required)
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: restaurantId
 *         required: true
 *         schema:
 *           type: string
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [PENDING, CONFIRMED, PREPARING, READY, OUT_FOR_DELIVERY, COMPLETED, CANCELLED]
 *         description: Filter by order status
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *           maximum: 100
 *     responses:
 *       200:
 *         description: Orders retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: object
 *                   properties:
 *                     orders:
 *                       type: array
 *                       items:
 *                         $ref: '#/components/schemas/OrderWithDetails'
 *                     pagination:
 *                       $ref: '#/components/schemas/Pagination'
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden
 *       404:
 *         description: Restaurant not found
 */
router.get(
  '/restaurants/:restaurantId/orders',
  authenticate,
  validate(restaurantParamsSchema),
  controller.list
);

/**
 * @openapi
 * /v1/orders/{orderId}:
 *   get:
 *     tags:
 *       - Orders
 *     summary: Get order by ID
 *     description: Get order details by ID (public)
 *     parameters:
 *       - in: path
 *         name: orderId
 *         required: true
 *         schema:
 *           type: string
 *         description: Order ID
 *     responses:
 *       200:
 *         description: Order retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   $ref: '#/components/schemas/OrderWithDetails'
 *       404:
 *         description: Order not found
 */
router.get('/orders/:orderId', validate(orderIdParamSchema), controller.getById);

/**
 * @openapi
 * /v1/orders/{orderId}/status:
 *   patch:
 *     tags:
 *       - Orders
 *     summary: Update order status
 *     description: Update the status of an order (auth required, restaurant owner only)
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: orderId
 *         required: true
 *         schema:
 *           type: string
 *         description: Order ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - status
 *             properties:
 *               status:
 *                 type: string
 *                 enum: [PENDING, CONFIRMED, PREPARING, READY, OUT_FOR_DELIVERY, COMPLETED, CANCELLED]
 *     responses:
 *       200:
 *         description: Order status updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   $ref: '#/components/schemas/Order'
 *       400:
 *         description: Invalid status transition
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden
 *       404:
 *         description: Order not found
 */
router.patch(
  '/orders/:orderId/status',
  authenticate,
  validate(updateOrderStatusSchema),
  controller.updateStatus
);

export default router;
