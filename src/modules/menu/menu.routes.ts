import { Router } from 'express';
import { MenuController } from './menu.controller';
import { validate } from '../../core/middleware/validator';
import { authenticate } from '../../core/middleware/auth.middleware';
import { createCategorySchema } from './dto/create-category.dto';
import {
  updateCategorySchema,
  categoryParamsSchema,
  restaurantParamsSchema,
} from './dto/update-category.dto';
import { createMenuItemSchema } from './dto/create-menu-item.dto';
import {
  updateMenuItemSchema,
  menuItemParamsSchema,
  listItemsQuerySchema,
} from './dto/update-menu-item.dto';
import { createModifierGroupSchema, modifierGroupParamsSchema } from './dto/create-modifier-group.dto';

const router = Router({ mergeParams: true });
const controller = new MenuController();

/**
 * @openapi
 * /v1/restaurants/{restaurantId}/categories:
 *   post:
 *     tags:
 *       - Menu
 *     summary: Create a menu category
 *     description: Create a new menu category for a restaurant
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
 *               - name
 *             properties:
 *               name:
 *                 type: string
 *                 example: Appetizers
 *               description:
 *                 type: string
 *                 example: Start your meal right
 *               displayOrder:
 *                 type: integer
 *                 example: 1
 *               isActive:
 *                 type: boolean
 *                 default: true
 *     responses:
 *       201:
 *         description: Category created successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   $ref: '#/components/schemas/MenuCategory'
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden - not the owner
 *       404:
 *         description: Restaurant not found
 */
router.post(
  '/:restaurantId/categories',
  authenticate,
  validate(createCategorySchema),
  controller.createCategory
);

/**
 * @openapi
 * /v1/restaurants/{restaurantId}/categories:
 *   get:
 *     tags:
 *       - Menu
 *     summary: List menu categories
 *     description: Get all menu categories with items for a restaurant (public)
 *     parameters:
 *       - in: path
 *         name: restaurantId
 *         required: true
 *         schema:
 *           type: string
 *         description: Restaurant ID
 *     responses:
 *       200:
 *         description: Categories retrieved successfully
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
 *                     $ref: '#/components/schemas/MenuCategoryWithItems'
 */
router.get(
  '/:restaurantId/categories',
  validate(restaurantParamsSchema),
  controller.listCategories
);

/**
 * @openapi
 * /v1/restaurants/{restaurantId}/categories/{categoryId}:
 *   patch:
 *     tags:
 *       - Menu
 *     summary: Update a category
 *     description: Update a menu category
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: restaurantId
 *         required: true
 *         schema:
 *           type: string
 *       - in: path
 *         name: categoryId
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *               description:
 *                 type: string
 *               displayOrder:
 *                 type: integer
 *               isActive:
 *                 type: boolean
 *     responses:
 *       200:
 *         description: Category updated successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden
 *       404:
 *         description: Category not found
 */
router.patch(
  '/:restaurantId/categories/:categoryId',
  authenticate,
  validate(updateCategorySchema),
  controller.updateCategory
);

/**
 * @openapi
 * /v1/restaurants/{restaurantId}/categories/{categoryId}:
 *   delete:
 *     tags:
 *       - Menu
 *     summary: Delete a category
 *     description: Delete a menu category and all its items
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: restaurantId
 *         required: true
 *         schema:
 *           type: string
 *       - in: path
 *         name: categoryId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       204:
 *         description: Category deleted successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden
 *       404:
 *         description: Category not found
 */
router.delete(
  '/:restaurantId/categories/:categoryId',
  authenticate,
  validate(categoryParamsSchema),
  controller.deleteCategory
);

/**
 * @openapi
 * /v1/restaurants/{restaurantId}/categories/{categoryId}/items:
 *   post:
 *     tags:
 *       - Menu
 *     summary: Create a menu item
 *     description: Create a new menu item in a category
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: restaurantId
 *         required: true
 *         schema:
 *           type: string
 *       - in: path
 *         name: categoryId
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *               - basePrice
 *             properties:
 *               name:
 *                 type: string
 *                 example: Margherita Pizza
 *               description:
 *                 type: string
 *                 example: Classic tomato and mozzarella
 *               basePrice:
 *                 type: number
 *                 example: 12.99
 *               isAvailable:
 *                 type: boolean
 *                 default: true
 *               isPopular:
 *                 type: boolean
 *                 default: false
 *               displayOrder:
 *                 type: integer
 *               aliases:
 *                 type: array
 *                 items:
 *                   type: string
 *                 example: ["margarita", "cheese pizza"]
 *     responses:
 *       201:
 *         description: Menu item created successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden
 *       404:
 *         description: Category not found
 */
router.post(
  '/:restaurantId/categories/:categoryId/items',
  authenticate,
  validate(createMenuItemSchema),
  controller.createMenuItem
);

/**
 * @openapi
 * /v1/restaurants/{restaurantId}/items:
 *   get:
 *     tags:
 *       - Menu
 *     summary: List menu items
 *     description: Get all menu items for a restaurant with optional filters (public)
 *     parameters:
 *       - in: path
 *         name: restaurantId
 *         required: true
 *         schema:
 *           type: string
 *       - in: query
 *         name: categoryId
 *         schema:
 *           type: string
 *         description: Filter by category
 *       - in: query
 *         name: isAvailable
 *         schema:
 *           type: boolean
 *         description: Filter by availability
 *       - in: query
 *         name: isPopular
 *         schema:
 *           type: boolean
 *         description: Filter by popularity
 *     responses:
 *       200:
 *         description: Menu items retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/MenuItemWithModifiers'
 */
router.get(
  '/:restaurantId/items',
  validate(listItemsQuerySchema),
  controller.listMenuItems
);

/**
 * @openapi
 * /v1/restaurants/{restaurantId}/items/{itemId}:
 *   patch:
 *     tags:
 *       - Menu
 *     summary: Update a menu item
 *     description: Update a menu item
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: restaurantId
 *         required: true
 *         schema:
 *           type: string
 *       - in: path
 *         name: itemId
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *               description:
 *                 type: string
 *               basePrice:
 *                 type: number
 *               isAvailable:
 *                 type: boolean
 *               isPopular:
 *                 type: boolean
 *               displayOrder:
 *                 type: integer
 *               aliases:
 *                 type: array
 *                 items:
 *                   type: string
 *     responses:
 *       200:
 *         description: Menu item updated successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden
 *       404:
 *         description: Menu item not found
 */
router.patch(
  '/:restaurantId/items/:itemId',
  authenticate,
  validate(updateMenuItemSchema),
  controller.updateMenuItem
);

/**
 * @openapi
 * /v1/restaurants/{restaurantId}/items/{itemId}:
 *   delete:
 *     tags:
 *       - Menu
 *     summary: Delete a menu item
 *     description: Delete a menu item
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: restaurantId
 *         required: true
 *         schema:
 *           type: string
 *       - in: path
 *         name: itemId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       204:
 *         description: Menu item deleted successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden
 *       404:
 *         description: Menu item not found
 */
router.delete(
  '/:restaurantId/items/:itemId',
  authenticate,
  validate(menuItemParamsSchema),
  controller.deleteMenuItem
);

/**
 * @openapi
 * /v1/restaurants/{restaurantId}/items/{itemId}/modifier-groups:
 *   post:
 *     tags:
 *       - Menu
 *     summary: Create a modifier group
 *     description: Create a modifier group with modifiers for a menu item
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: restaurantId
 *         required: true
 *         schema:
 *           type: string
 *       - in: path
 *         name: itemId
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *               - modifiers
 *             properties:
 *               name:
 *                 type: string
 *                 example: Size
 *               type:
 *                 type: string
 *                 enum: [SINGLE_SELECT, MULTI_SELECT]
 *                 default: SINGLE_SELECT
 *               isRequired:
 *                 type: boolean
 *                 default: false
 *               displayOrder:
 *                 type: integer
 *               modifiers:
 *                 type: array
 *                 items:
 *                   type: object
 *                   required:
 *                     - name
 *                   properties:
 *                     name:
 *                       type: string
 *                       example: Large
 *                     priceModifier:
 *                       type: number
 *                       example: 2.00
 *                     isDefault:
 *                       type: boolean
 *                     displayOrder:
 *                       type: integer
 *     responses:
 *       201:
 *         description: Modifier group created successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden
 *       404:
 *         description: Menu item not found
 */
router.post(
  '/:restaurantId/items/:itemId/modifier-groups',
  authenticate,
  validate(createModifierGroupSchema),
  controller.createModifierGroup
);

/**
 * @openapi
 * /v1/restaurants/{restaurantId}/items/{itemId}/modifier-groups:
 *   get:
 *     tags:
 *       - Menu
 *     summary: Get modifier groups
 *     description: Get all modifier groups for a menu item (public)
 *     parameters:
 *       - in: path
 *         name: restaurantId
 *         required: true
 *         schema:
 *           type: string
 *       - in: path
 *         name: itemId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Modifier groups retrieved successfully
 *       404:
 *         description: Menu item not found
 */
router.get(
  '/:restaurantId/items/:itemId/modifier-groups',
  validate(modifierGroupParamsSchema),
  controller.listModifierGroups
);

export default router;
