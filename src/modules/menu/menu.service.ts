import { NotFoundError } from '../../core/errors/app-error';
import { verifyRestaurantOwnership } from '../../core/utils/auth-helpers';
import { eventBus } from '../../core/utils/event-bus';
import { MenuRepository } from './menu.repository';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';
import { CreateMenuItemDto } from './dto/create-menu-item.dto';
import { UpdateMenuItemDto } from './dto/update-menu-item.dto';
import { CreateModifierGroupDto } from './dto/create-modifier-group.dto';
import {
  CategoryWithItems,
  MenuItemWithModifiers,
  ModifierGroupWithModifiers,
  MenuItemFilters,
} from './types/menu.types';
import { MenuCategory, MenuItem } from '@prisma/client';

export class MenuService {
  private repository: MenuRepository;

  constructor() {
    this.repository = new MenuRepository();
  }

  // Category operations
  async createCategory(
    restaurantId: string,
    userId: string,
    data: CreateCategoryDto
  ): Promise<MenuCategory> {
    await verifyRestaurantOwnership(restaurantId, userId);

    const category = await this.repository.createCategory({
      restaurantId,
      ...data,
    });

    eventBus.emitMenuUpdated({ restaurantId, updateType: 'category', action: 'create' });

    return category;
  }

  async listCategories(restaurantId: string): Promise<CategoryWithItems[]> {
    return this.repository.findCategoriesByRestaurantId(restaurantId);
  }

  async updateCategory(
    restaurantId: string,
    categoryId: string,
    userId: string,
    data: UpdateCategoryDto
  ): Promise<MenuCategory> {
    await verifyRestaurantOwnership(restaurantId, userId);

    const belongs = await this.repository.categoryBelongsToRestaurant(categoryId, restaurantId);
    if (!belongs) {
      throw new NotFoundError('Category not found');
    }

    const category = await this.repository.updateCategory(categoryId, data);

    eventBus.emitMenuUpdated({ restaurantId, updateType: 'category', action: 'update' });

    return category;
  }

  async deleteCategory(restaurantId: string, categoryId: string, userId: string): Promise<void> {
    await verifyRestaurantOwnership(restaurantId, userId);

    const belongs = await this.repository.categoryBelongsToRestaurant(categoryId, restaurantId);
    if (!belongs) {
      throw new NotFoundError('Category not found');
    }

    await this.repository.deleteCategory(categoryId);

    eventBus.emitMenuUpdated({ restaurantId, updateType: 'category', action: 'delete' });
  }

  // Menu item operations
  async createMenuItem(
    restaurantId: string,
    categoryId: string,
    userId: string,
    data: CreateMenuItemDto
  ): Promise<MenuItem> {
    await verifyRestaurantOwnership(restaurantId, userId);

    const belongs = await this.repository.categoryBelongsToRestaurant(categoryId, restaurantId);
    if (!belongs) {
      throw new NotFoundError('Category not found');
    }

    const menuItem = await this.repository.createMenuItem({
      categoryId,
      ...data,
    });

    eventBus.emitMenuUpdated({ restaurantId, updateType: 'item', action: 'create' });

    return menuItem;
  }

  async listMenuItems(
    restaurantId: string,
    filters: MenuItemFilters = {}
  ): Promise<MenuItemWithModifiers[]> {
    return this.repository.findMenuItemsByRestaurantId(restaurantId, filters);
  }

  async updateMenuItem(
    restaurantId: string,
    itemId: string,
    userId: string,
    data: UpdateMenuItemDto
  ): Promise<MenuItem> {
    await verifyRestaurantOwnership(restaurantId, userId);

    const belongs = await this.repository.menuItemBelongsToRestaurant(itemId, restaurantId);
    if (!belongs) {
      throw new NotFoundError('Menu item not found');
    }

    const menuItem = await this.repository.updateMenuItem(itemId, data);

    eventBus.emitMenuUpdated({ restaurantId, updateType: 'item', action: 'update' });

    return menuItem;
  }

  async deleteMenuItem(restaurantId: string, itemId: string, userId: string): Promise<void> {
    await verifyRestaurantOwnership(restaurantId, userId);

    const belongs = await this.repository.menuItemBelongsToRestaurant(itemId, restaurantId);
    if (!belongs) {
      throw new NotFoundError('Menu item not found');
    }

    await this.repository.deleteMenuItem(itemId);

    eventBus.emitMenuUpdated({ restaurantId, updateType: 'item', action: 'delete' });
  }

  // Modifier group operations
  async createModifierGroup(
    restaurantId: string,
    itemId: string,
    userId: string,
    data: CreateModifierGroupDto
  ): Promise<ModifierGroupWithModifiers> {
    await verifyRestaurantOwnership(restaurantId, userId);

    const belongs = await this.repository.menuItemBelongsToRestaurant(itemId, restaurantId);
    if (!belongs) {
      throw new NotFoundError('Menu item not found');
    }

    const modifierGroup = await this.repository.createModifierGroupWithModifiers({
      menuItemId: itemId,
      name: data.name,
      type: data.type,
      isRequired: data.isRequired,
      displayOrder: data.displayOrder,
      modifiers: data.modifiers,
    });

    eventBus.emitMenuUpdated({ restaurantId, updateType: 'modifier', action: 'create' });

    return modifierGroup;
  }

  async listModifierGroups(
    restaurantId: string,
    itemId: string
  ): Promise<ModifierGroupWithModifiers[]> {
    const belongs = await this.repository.menuItemBelongsToRestaurant(itemId, restaurantId);
    if (!belongs) {
      throw new NotFoundError('Menu item not found');
    }

    return this.repository.findModifierGroupsByItemId(itemId);
  }
}
