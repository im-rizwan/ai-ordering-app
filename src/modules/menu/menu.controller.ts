import { Request, Response, NextFunction } from 'express';
import { MenuService } from './menu.service';
import { asyncHandler } from '../../core/utils/async-handler';
import { sendSuccess, sendCreated, sendNoContent } from '../../core/utils/response';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';
import { CreateMenuItemDto } from './dto/create-menu-item.dto';
import { UpdateMenuItemDto } from './dto/update-menu-item.dto';
import { CreateModifierGroupDto } from './dto/create-modifier-group.dto';

export class MenuController {
  private service: MenuService;

  constructor() {
    this.service = new MenuService();
  }

  // Category endpoints
  createCategory = asyncHandler(async (req: Request, res: Response, _next: NextFunction) => {
    const userId = req.user!.id;
    const restaurantId = req.params.restaurantId as string;
    const data = req.body as CreateCategoryDto;
    const category = await this.service.createCategory(restaurantId, userId, data);
    sendCreated(res, category, 'Category created successfully');
  });

  listCategories = asyncHandler(async (req: Request, res: Response, _next: NextFunction) => {
    const restaurantId = req.params.restaurantId as string;
    const categories = await this.service.listCategories(restaurantId);
    sendSuccess(res, categories, 'Categories retrieved successfully');
  });

  updateCategory = asyncHandler(async (req: Request, res: Response, _next: NextFunction) => {
    const userId = req.user!.id;
    const restaurantId = req.params.restaurantId as string;
    const categoryId = req.params.categoryId as string;
    const data = req.body as UpdateCategoryDto;
    const category = await this.service.updateCategory(restaurantId, categoryId, userId, data);
    sendSuccess(res, category, 'Category updated successfully');
  });

  deleteCategory = asyncHandler(async (req: Request, res: Response, _next: NextFunction) => {
    const userId = req.user!.id;
    const restaurantId = req.params.restaurantId as string;
    const categoryId = req.params.categoryId as string;
    await this.service.deleteCategory(restaurantId, categoryId, userId);
    sendNoContent(res);
  });

  // Menu item endpoints
  createMenuItem = asyncHandler(async (req: Request, res: Response, _next: NextFunction) => {
    const userId = req.user!.id;
    const restaurantId = req.params.restaurantId as string;
    const categoryId = req.params.categoryId as string;
    const data = req.body as CreateMenuItemDto;
    const item = await this.service.createMenuItem(restaurantId, categoryId, userId, data);
    sendCreated(res, item, 'Menu item created successfully');
  });

  listMenuItems = asyncHandler(async (req: Request, res: Response, _next: NextFunction) => {
    const restaurantId = req.params.restaurantId as string;
    const filters = {
      categoryId: req.query.categoryId as string | undefined,
      isAvailable:
        req.query.isAvailable === 'true'
          ? true
          : req.query.isAvailable === 'false'
            ? false
            : undefined,
      isPopular:
        req.query.isPopular === 'true' ? true : req.query.isPopular === 'false' ? false : undefined,
    };
    const items = await this.service.listMenuItems(restaurantId, filters);
    sendSuccess(res, items, 'Menu items retrieved successfully');
  });

  updateMenuItem = asyncHandler(async (req: Request, res: Response, _next: NextFunction) => {
    const userId = req.user!.id;
    const restaurantId = req.params.restaurantId as string;
    const itemId = req.params.itemId as string;
    const data = req.body as UpdateMenuItemDto;
    const item = await this.service.updateMenuItem(restaurantId, itemId, userId, data);
    sendSuccess(res, item, 'Menu item updated successfully');
  });

  deleteMenuItem = asyncHandler(async (req: Request, res: Response, _next: NextFunction) => {
    const userId = req.user!.id;
    const restaurantId = req.params.restaurantId as string;
    const itemId = req.params.itemId as string;
    await this.service.deleteMenuItem(restaurantId, itemId, userId);
    sendNoContent(res);
  });

  // Modifier group endpoints
  createModifierGroup = asyncHandler(async (req: Request, res: Response, _next: NextFunction) => {
    const userId = req.user!.id;
    const restaurantId = req.params.restaurantId as string;
    const itemId = req.params.itemId as string;
    const data = req.body as CreateModifierGroupDto;
    const group = await this.service.createModifierGroup(restaurantId, itemId, userId, data);
    sendCreated(res, group, 'Modifier group created successfully');
  });

  listModifierGroups = asyncHandler(async (req: Request, res: Response, _next: NextFunction) => {
    const restaurantId = req.params.restaurantId as string;
    const itemId = req.params.itemId as string;
    const groups = await this.service.listModifierGroups(restaurantId, itemId);
    sendSuccess(res, groups, 'Modifier groups retrieved successfully');
  });
}
