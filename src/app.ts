import { Hono } from 'hono';
import { aiRoutes } from './api/routes/ai';
import { healthRoutes } from './api/routes/health';
import type { ApiBindings } from './types';

const api = new Hono<{ Bindings: ApiBindings }>();

api.route('/api', healthRoutes);
api.route('/api/ai', aiRoutes);
api.notFound((c) => c.json({ ok: false, error: { code: 'NOT_FOUND' } }, 404));

export default api;
