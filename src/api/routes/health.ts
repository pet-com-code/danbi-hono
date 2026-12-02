import { Hono } from 'hono';
import type { ApiBindings } from '../../types';

export const healthRoutes = new Hono<{ Bindings: ApiBindings }>().get('/health', (c) =>
  c.json({ ok: true, service: 'pet-platform-api' }),
);
