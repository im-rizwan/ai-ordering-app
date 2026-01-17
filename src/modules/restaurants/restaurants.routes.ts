import { Router } from 'express';
import { RestaurantsController } from './restaurants.controller';
import { validate } from '../../core/middleware/validator';
import { authenticate } from '../../core/middleware/auth.middleware';
import { createRestaurantSchema } from './dto/create-restaurant.dto';
import { updateRestaurantSchema, restaurantIdParamSchema } from './dto/update-restaurant.dto';

const router = Router();
const controller = new RestaurantsController();

/**
 * @openapi
 * /v1/restaurants:
 *   post:
 *     tags:
 *       - Restaurants
 *     summary: Create a new restaurant
 *     description: Create a new restaurant owned by the authenticated user
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *               - slug
 *               - phone
 *               - address
 *               - city
 *               - state
 *               - zipCode
 *             properties:
 *               name:
 *                 type: string
 *                 example: Joe's Pizza
 *               slug:
 *                 type: string
 *                 example: joes-pizza
 *               description:
 *                 type: string
 *                 example: Best pizza in town
 *               phone:
 *                 type: string
 *                 example: 555-123-4567
 *               email:
 *                 type: string
 *                 format: email
 *                 example: contact@joespizza.com
 *               address:
 *                 type: string
 *                 example: 123 Main Street
 *               city:
 *                 type: string
 *                 example: New York
 *               state:
 *                 type: string
 *                 example: NY
 *               zipCode:
 *                 type: string
 *                 example: "10001"
 *               aiGreetingMessage:
 *                 type: string
 *                 example: Welcome to Joe's Pizza! How can I help you today?
 *               aiVoiceId:
 *                 type: string
 *                 example: voice_abc123
 *     responses:
 *       201:
 *         description: Restaurant created successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   $ref: '#/components/schemas/Restaurant'
 *                 message:
 *                   type: string
 *                   example: Restaurant created successfully
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       409:
 *         description: Slug already exists
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       422:
 *         description: Validation error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.post('/', authenticate, validate(createRestaurantSchema), controller.create);

/**
 * @openapi
 * /v1/restaurants:
 *   get:
 *     tags:
 *       - Restaurants
 *     summary: List owner's restaurants
 *     description: Get a paginated list of restaurants owned by the authenticated user
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *         description: Page number
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *           maximum: 100
 *         description: Number of items per page
 *     responses:
 *       200:
 *         description: Restaurants retrieved successfully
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
 *                     restaurants:
 *                       type: array
 *                       items:
 *                         $ref: '#/components/schemas/Restaurant'
 *                     pagination:
 *                       $ref: '#/components/schemas/Pagination'
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.get('/', authenticate, controller.list);

/**
 * @openapi
 * /v1/restaurants/{restaurantId}:
 *   get:
 *     tags:
 *       - Restaurants
 *     summary: Get restaurant by ID
 *     description: Get a specific restaurant by ID (owner only)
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
 *         description: Restaurant retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   $ref: '#/components/schemas/Restaurant'
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       403:
 *         description: Forbidden - not the owner
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       404:
 *         description: Restaurant not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.get('/:restaurantId', authenticate, validate(restaurantIdParamSchema), controller.getById);

/**
 * @openapi
 * /v1/restaurants/{restaurantId}:
 *   patch:
 *     tags:
 *       - Restaurants
 *     summary: Update restaurant
 *     description: Update a restaurant (owner only)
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
 *             properties:
 *               name:
 *                 type: string
 *               slug:
 *                 type: string
 *               description:
 *                 type: string
 *               phone:
 *                 type: string
 *               email:
 *                 type: string
 *                 format: email
 *               address:
 *                 type: string
 *               city:
 *                 type: string
 *               state:
 *                 type: string
 *               zipCode:
 *                 type: string
 *               isActive:
 *                 type: boolean
 *               defaultPickupTimeMin:
 *                 type: integer
 *               defaultDeliveryTimeMin:
 *                 type: integer
 *               aiGreetingMessage:
 *                 type: string
 *               aiVoiceId:
 *                 type: string
 *     responses:
 *       200:
 *         description: Restaurant updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   $ref: '#/components/schemas/Restaurant'
 *                 message:
 *                   type: string
 *                   example: Restaurant updated successfully
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       403:
 *         description: Forbidden - not the owner
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       404:
 *         description: Restaurant not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       409:
 *         description: Slug already exists
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.patch(
  '/:restaurantId',
  authenticate,
  validate(updateRestaurantSchema),
  controller.update
);

/**
 * @openapi
 * /v1/restaurants/{restaurantId}:
 *   delete:
 *     tags:
 *       - Restaurants
 *     summary: Delete restaurant
 *     description: Soft delete a restaurant (owner only)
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
 *       204:
 *         description: Restaurant deleted successfully
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       403:
 *         description: Forbidden - not the owner
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       404:
 *         description: Restaurant not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.delete(
  '/:restaurantId',
  authenticate,
  validate(restaurantIdParamSchema),
  controller.delete
);

export default router;
