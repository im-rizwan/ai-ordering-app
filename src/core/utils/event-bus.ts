import { EventEmitter } from 'events';

// Application-wide event types
export enum AppEvent {
  MENU_UPDATED = 'menu:updated',
}

export interface MenuUpdatedPayload {
  restaurantId: string;
  updateType: 'category' | 'item' | 'modifier';
  action: 'create' | 'update' | 'delete';
}

// Singleton event bus for cross-module communication
class AppEventBus extends EventEmitter {
  private static instance: AppEventBus;

  private constructor() {
    super();
    this.setMaxListeners(20);
  }

  static getInstance(): AppEventBus {
    if (!AppEventBus.instance) {
      AppEventBus.instance = new AppEventBus();
    }
    return AppEventBus.instance;
  }

  emitMenuUpdated(payload: MenuUpdatedPayload): void {
    this.emit(AppEvent.MENU_UPDATED, payload);
  }

  onMenuUpdated(handler: (payload: MenuUpdatedPayload) => void): void {
    this.on(AppEvent.MENU_UPDATED, handler);
  }
}

export const eventBus = AppEventBus.getInstance();
