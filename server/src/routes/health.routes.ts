import { Request, Response, Router } from 'express';
import { pool } from '../config/database';

const router = Router();

router.get('/', async (req: Request, res: Response) => {
    try {
        // Test database connection
        await pool.query('SELECT NOW()');

        res.json({
            status: 'healthy',
            timestamp: new Date().toISOString(),
            database: 'connected'
        });
    } catch (error) {
        res.status(503).json({
            status: 'unhealthy',
            timestamp: new Date().toISOString(),
            database: 'disconnected',
            error: error instanceof Error ? error.message : 'Unknown error'
        });
    }
});

export default router;
