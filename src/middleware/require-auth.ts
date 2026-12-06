import type { MiddlewareHandler } from 'hono';
import { createAuth } from '@/lib/auth';
import type { ApiBindings } from '@/types';

export type AuthSession = NonNullable<
  Awaited<ReturnType<ReturnType<typeof createAuth>['api']['getSession']>>
>;
export type AuthEnv = {
  Bindings: ApiBindings;
  Variables: { auth: AuthSession };
};

export const requireAuth: MiddlewareHandler<AuthEnv> = async (c, next) => {
  const session = await createAuth(c.env, c.executionCtx).api.getSession({
    headers: c.req.raw.headers,
  });
  if (!session) {
    return c.json({ error: { code: 'UNAUTHORIZED', message: 'Login required' } }, 401);
  }
  c.set('auth', session);
  await next();
};
