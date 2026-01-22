import { Router } from 'express';
import * as cacheController from '../controllers/cache.controller';

const router = Router();

// Search cache routes
router.get('/search', cacheController.getSearchCache);
router.post('/search', cacheController.saveSearchCache);

// Restaurant routes
router.get('/restaurant/:placeId', cacheController.getRestaurant);
router.post('/restaurant', cacheController.saveRestaurant);

// Stats and maintenance
router.get('/stats', cacheController.getCacheStats);
router.delete('/cleanup', cacheController.cleanupCache);

export default router;
