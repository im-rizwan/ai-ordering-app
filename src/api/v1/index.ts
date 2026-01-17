import { Router, Request, Response, NextFunction } from 'express';
import authRoutes from '../../modules/auth/auth.routes';
import usersRoutes from '../../modules/users/users.routes';
import healthRoutes from '../../modules/health/health.routes';
import restaurantsRoutes from '../../modules/restaurants/restaurants.routes';
import menuRoutes from '../../modules/menu/menu.routes';
import deliveryZonesRoutes from '../../modules/delivery-zones/delivery-zones.routes';
import customersRoutes from '../../modules/customers/customers.routes';
import ordersRoutes from '../../modules/orders/orders.routes';
import conversationsRoutes from '../../modules/conversations/conversations.routes';
import { createVoiceRoutes } from '../../modules/voice/voice.routes';
import { VoiceSessionManager } from '../../modules/voice/voice.session-manager';

const router = Router();

// Mount module routes
router.use('/auth', authRoutes);
router.use('/users', usersRoutes);
router.use('/health', healthRoutes);

// Restaurant ordering system routes
router.use('/restaurants', restaurantsRoutes);
router.use('/restaurants', menuRoutes);
router.use('/restaurants', deliveryZonesRoutes);
router.use('/customers', customersRoutes);
router.use('/', ordersRoutes);
router.use('/conversations', conversationsRoutes);

// Voice routes - dynamically use session manager from app
router.use('/voice', (req: Request, res: Response, next: NextFunction) => {
  const sessionManager = req.app.get('voiceSessionManager') as VoiceSessionManager;
  if (!sessionManager) {
    return res.status(503).json({
      success: false,
      error: { message: 'Voice service not available' },
    });
  }
  const voiceRouter = createVoiceRoutes(sessionManager);
  return voiceRouter(req, res, next);
});

export default router;
