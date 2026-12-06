import { Hono } from 'hono';
import { requireAuth, type AuthEnv } from '@/middleware/require-auth';

const router = new Hono<AuthEnv>();

router.get('/me', requireAuth, (c) => c.json({ user: c.get('auth').user }));

export default router;
