import { eventBus, MenuUpdatedPayload } from '../../core/utils/event-bus';
import { VoiceKnowledgeBaseService } from './voice.knowledge-base.service';
import { logger } from '../../core/utils/logger';

const knowledgeBaseService = new VoiceKnowledgeBaseService();

// Debounce map to prevent multiple rapid syncs for the same restaurant
const syncDebounceMap = new Map<string, NodeJS.Timeout>();
const DEBOUNCE_DELAY_MS = 5000; // Wait 5 seconds after last update before syncing

function handleMenuUpdated(payload: MenuUpdatedPayload): void {
  const { restaurantId, updateType, action } = payload;

  logger.info('Menu update event received', { restaurantId, updateType, action });

  // Clear existing debounce timer for this restaurant
  const existingTimer = syncDebounceMap.get(restaurantId);
  if (existingTimer) {
    clearTimeout(existingTimer);
  }

  // Set new debounce timer
  const timer = setTimeout(async () => {
    syncDebounceMap.delete(restaurantId);

    try {
      logger.info('Syncing knowledge base after menu update', { restaurantId });
      await knowledgeBaseService.syncRestaurantKnowledgeBase(restaurantId);
      logger.info('Knowledge base sync completed', { restaurantId });
    } catch (error) {
      logger.error('Failed to sync knowledge base after menu update', {
        restaurantId,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  }, DEBOUNCE_DELAY_MS);

  syncDebounceMap.set(restaurantId, timer);
}

export function registerVoiceEventHandlers(): void {
  eventBus.onMenuUpdated(handleMenuUpdated);
  logger.info('Voice event handlers registered');
}
