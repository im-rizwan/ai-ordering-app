import { prisma } from '../../core/database/prisma.client';
import { MenuCategory, MenuItem, Prisma } from '@prisma/client';
import {
  CreateCategoryData,
  UpdateCategoryData,
  CreateMenuItemData,
  UpdateMenuItemData,
  CreateModifierGroupData,
  CategoryWithItems,
  MenuItemWithModifiers,
  ModifierGroupWithModifiers,
  MenuItemFilters,
} from './types/menu.types';

export class MenuRepository {
  // Category operations
  async createCategory(data: CreateCategoryData): Promise<MenuCategory> {
    return prisma.menuCategory.create({
      data,
    });
  }

  async findCategoryById(id: string): Promise<MenuCategory | null> {
    return prisma.menuCategory.findUnique({
      where: { id },
    });
  }

  async findCategoriesByRestaurantId(restaurantId: string): Promise<CategoryWithItems[]> {
    return prisma.menuCategory.findMany({
      where: { restaurantId },
      include: {
        menuItems: {
          orderBy: { displayOrder: 'asc' },
          include: {
            modifierGroups: {
              orderBy: { displayOrder: 'asc' },
              include: {
                modifiers: {
                  orderBy: { displayOrder: 'asc' },
                },
              },
            },
          },
        },
      },
      orderBy: { displayOrder: 'asc' },
    });
  }

  async updateCategory(id: string, data: UpdateCategoryData): Promise<MenuCategory> {
    return prisma.menuCategory.update({
      where: { id },
      data,
    });
  }

  async deleteCategory(id: string): Promise<void> {
    await prisma.menuCategory.delete({
      where: { id },
    });
  }

  // Menu item operations
  async createMenuItem(data: CreateMenuItemData): Promise<MenuItem> {
    return prisma.menuItem.create({
      data: {
        ...data,
        basePrice: new Prisma.Decimal(data.basePrice),
      },
    });
  }

  async findMenuItemById(id: string): Promise<MenuItemWithModifiers | null> {
    return prisma.menuItem.findUnique({
      where: { id },
      include: {
        modifierGroups: {
          orderBy: { displayOrder: 'asc' },
          include: {
            modifiers: {
              orderBy: { displayOrder: 'asc' },
            },
          },
        },
      },
    });
  }

  async findMenuItemsByRestaurantId(
    restaurantId: string,
    filters: MenuItemFilters = {}
  ): Promise<MenuItemWithModifiers[]> {
    const where: Prisma.MenuItemWhereInput = {
      category: { restaurantId },
      ...(filters.categoryId && { categoryId: filters.categoryId }),
      ...(filters.isAvailable !== undefined && { isAvailable: filters.isAvailable }),
      ...(filters.isPopular !== undefined && { isPopular: filters.isPopular }),
    };

    return prisma.menuItem.findMany({
      where,
      include: {
        modifierGroups: {
          orderBy: { displayOrder: 'asc' },
          include: {
            modifiers: {
              orderBy: { displayOrder: 'asc' },
            },
          },
        },
      },
      orderBy: { displayOrder: 'asc' },
    });
  }

  async updateMenuItem(id: string, data: UpdateMenuItemData): Promise<MenuItem> {
    return prisma.menuItem.update({
      where: { id },
      data: {
        ...data,
        ...(data.basePrice !== undefined && {
          basePrice: new Prisma.Decimal(data.basePrice),
        }),
      },
    });
  }

  async deleteMenuItem(id: string): Promise<void> {
    await prisma.menuItem.delete({
      where: { id },
    });
  }

  // Modifier group operations
  async createModifierGroupWithModifiers(
    data: CreateModifierGroupData
  ): Promise<ModifierGroupWithModifiers> {
    return prisma.modifierGroup.create({
      data: {
        menuItemId: data.menuItemId,
        name: data.name,
        type: data.type,
        isRequired: data.isRequired,
        displayOrder: data.displayOrder,
        modifiers: {
          create: data.modifiers.map((mod) => ({
            name: mod.name,
            priceModifier: new Prisma.Decimal(mod.priceModifier || 0),
            isDefault: mod.isDefault || false,
            displayOrder: mod.displayOrder || 0,
          })),
        },
      },
      include: {
        modifiers: {
          orderBy: { displayOrder: 'asc' },
        },
      },
    });
  }

  async findModifierGroupsByItemId(itemId: string): Promise<ModifierGroupWithModifiers[]> {
    return prisma.modifierGroup.findMany({
      where: { menuItemId: itemId },
      include: {
        modifiers: {
          orderBy: { displayOrder: 'asc' },
        },
      },
      orderBy: { displayOrder: 'asc' },
    });
  }

  // Validation helpers
  async categoryBelongsToRestaurant(categoryId: string, restaurantId: string): Promise<boolean> {
    const category = await prisma.menuCategory.findFirst({
      where: { id: categoryId, restaurantId },
    });
    return !!category;
  }

  async menuItemBelongsToRestaurant(itemId: string, restaurantId: string): Promise<boolean> {
    const item = await prisma.menuItem.findFirst({
      where: {
        id: itemId,
        category: { restaurantId },
      },
    });
    return !!item;
  }
}
