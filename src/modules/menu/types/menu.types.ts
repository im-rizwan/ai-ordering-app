import { MenuCategory, MenuItem, ModifierGroup, Modifier, ModifierType } from '@prisma/client';

export interface CategoryWithItems extends MenuCategory {
  menuItems: MenuItemWithModifiers[];
}

export interface MenuItemWithModifiers extends MenuItem {
  modifierGroups: ModifierGroupWithModifiers[];
}

export interface ModifierGroupWithModifiers extends ModifierGroup {
  modifiers: Modifier[];
}

export interface CreateCategoryData {
  restaurantId: string;
  name: string;
  description?: string;
  displayOrder?: number;
  isActive?: boolean;
}

export interface UpdateCategoryData {
  name?: string;
  description?: string | null;
  displayOrder?: number;
  isActive?: boolean;
}

export interface CreateMenuItemData {
  categoryId: string;
  name: string;
  description?: string;
  basePrice: number;
  isAvailable?: boolean;
  isPopular?: boolean;
  displayOrder?: number;
  aliases?: string[];
}

export interface UpdateMenuItemData {
  name?: string;
  description?: string | null;
  basePrice?: number;
  isAvailable?: boolean;
  isPopular?: boolean;
  displayOrder?: number;
  aliases?: string[];
}

export interface CreateModifierGroupData {
  menuItemId: string;
  name: string;
  type?: ModifierType;
  isRequired?: boolean;
  displayOrder?: number;
  modifiers: CreateModifierData[];
}

export interface CreateModifierData {
  name: string;
  priceModifier?: number;
  isDefault?: boolean;
  displayOrder?: number;
}

export interface MenuItemFilters {
  categoryId?: string;
  isAvailable?: boolean;
  isPopular?: boolean;
}
