import { Request, Response } from 'express';
import * as cacheService from '../services/cache.service';

/**
 * GET /api/cache/search
 */
export async function getSearchCache(req: Request, res: Response) {
    try {
        const { location, tags, radius } = req.query;

        if (!location || !tags) {
            return res.status(400).json({
                error: 'Missing required parameters: location, tags'
            });
        }

        const tagsArray = typeof tags === 'string' ? tags.split(',') : [];
        const radiusNum = radius ? parseInt(radius as string) : undefined;

        const results = await cacheService.getSearchCache(
            location as string,
            tagsArray,
            radiusNum
        );

        res.json({ data: results });
    } catch (error: any) {
        console.error('Error in getSearchCache:', error);
        res.status(500).json({ error: 'Internal server error', details: error.message });
    }
}

/**
 * POST /api/cache/search
 */
export async function saveSearchCache(req: Request, res: Response) {
    try {
        const { location, tags, suggestions, radius } = req.body;

        if (!location || !tags || !suggestions) {
            return res.status(400).json({
                error: 'Missing required fields: location, tags, suggestions'
            });
        }

        await cacheService.saveSearchCache(location, tags, suggestions, radius);

        res.json({ success: true });
    } catch (error: any) {
        console.error('Error in saveSearchCache:', error);
        res.status(500).json({ error: 'Internal server error', details: error.message });
    }
}

/**
 * GET /api/cache/restaurant/:placeId
 */
export async function getRestaurant(req: Request, res: Response) {
    try {
        const { placeId } = req.params;

        const restaurant = await cacheService.getRestaurant(placeId);

        res.json({ data: restaurant });
    } catch (error: any) {
        console.error('Error in getRestaurant:', error);
        res.status(500).json({ error: 'Internal server error', details: error.message });
    }
}

/**
 * POST /api/cache/restaurant
 */
export async function saveRestaurant(req: Request, res: Response) {
    try {
        const data = req.body;

        if (!data.placeId || !data.name) {
            return res.status(400).json({
                error: 'Missing required fields: placeId, name'
            });
        }

        await cacheService.saveRestaurant(data);

        res.json({ success: true });
    } catch (error: any) {
        console.error('Error in saveRestaurant:', error);
        res.status(500).json({ error: 'Internal server error', details: error.message });
    }
}

/**
 * GET /api/cache/stats
 */
export async function getCacheStats(req: Request, res: Response) {
    try {
        const stats = await cacheService.getCacheStats();
        res.json(stats);
    } catch (error: any) {
        console.error('Error in getCacheStats:', error);
        res.status(500).json({ error: 'Internal server error', details: error.message });
    }
}

/**
 * DELETE /api/cache/cleanup
 */
export async function cleanupCache(req: Request, res: Response) {
    try {
        const deletedCount = await cacheService.cleanupExpiredCache();
        res.json({ deletedCount });
    } catch (error: any) {
        console.error('Error in cleanupCache:', error);
        res.status(500).json({ error: 'Internal server error', details: error.message });
    }
}
