import { Hono } from 'hono';
import type { ApiBindings } from '../../types';

// Reserved for future AI-assisted API features. Ollama is not called yet.
export const aiRoutes = new Hono<{ Bindings: ApiBindings }>().post('/assist', (c) =>
  c.json(
    {
      ok: false,
      error: {
        code: 'AI_NOT_CONFIGURED',
        message: 'AI assistance is planned but has not been configured yet.',
      },
    },
    501,
  ),
);
