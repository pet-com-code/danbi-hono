import { Hono } from 'hono';
import { createAuth } from '@/lib/auth';
import type { ApiBindings } from '@/types';

const router = new Hono<{ Bindings: ApiBindings }>();

router.get('/providers', (c) =>
  c.json({ emailPassword: true, social: [] as string[] }),
);

// Keep the user-facing signup fields to email/password; Better Auth requires a name.
router.post('/sign-up/email', async (c) => {
  const input = (await c.req.json().catch(() => ({}))) as {
    email?: unknown;
    password?: unknown;
    callbackURL?: unknown;
  };
  const headers = new Headers(c.req.raw.headers);
  headers.set('Content-Type', 'application/json');
  headers.delete('Content-Length');
  const normalizedRequest = new Request(c.req.url, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      email: input.email,
      password: input.password,
      name: 'DanBi 회원',
      callbackURL: typeof input.callbackURL === 'string' ? input.callbackURL : undefined,
    }),
  });
  return createAuth(c.env, c.executionCtx).handler(normalizedRequest);
});

router.all('/*', (c) => createAuth(c.env, c.executionCtx).handler(c.req.raw));

export default router;
