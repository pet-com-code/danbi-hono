import { Hono } from 'hono'
import { cors } from "hono/cors";
import authRouter from '@/routes/auth.router';
import accountRouter from '@/routes/account.router';
import type { ApiBindings } from '@/types';

// npm i @hono/zod-validator drizzle-orm drizzle-zod zod
// npm i -D @cloudflare/workers-types drizzle-kit wrangler

const app = new Hono<{
    Bindings: ApiBindings;
    Variables: { requestId: string };
}>()

function redactErrorText(value: string): string {
    return value
        .replace(/(password|token|secret|authorization|cookie)\s*[:=]\s*[^\s,;]+/gi, '$1=[REDACTED]')
        .slice(0, 1_000);
}

function getSafeErrorDetails(error: unknown) {
    if (!(error instanceof Error)) {
        return { errorName: typeof error, errorMessage: 'A non-Error value was thrown.' };
    }

    return {
        errorName: error.name,
        errorMessage: redactErrorText(error.message),
        stack: error.stack
            ? redactErrorText(error.stack.split('\n').slice(0, 8).join('\n'))
            : undefined,
    };
}

// Temporary diagnostics for authentication/account requests. Never log request
// bodies, passwords, email addresses, cookies, authorization headers or secrets.
app.use('*', async (c, next) => {
    const path = new URL(c.req.url).pathname;
    if (!path.startsWith('/api/auth/') && !path.startsWith('/api/account/')) {
        return next();
    }

    const requestId = c.req.header('cf-ray') ?? crypto.randomUUID();
    const startedAt = Date.now();
    c.set('requestId', requestId);
    console.info('[api-request:start]', {
        requestId,
        method: c.req.method,
        path,
        origin: c.req.header('origin') ?? null,
    });

    await next();

    c.header('X-Request-ID', requestId);
    console.info('[api-request:end]', {
        requestId,
        method: c.req.method,
        path,
        status: c.res.status,
        elapsedMs: Date.now() - startedAt,
    });
});

app.onError((error, c) => {
    const requestId = c.get('requestId') ?? c.req.header('cf-ray') ?? 'unknown';
    console.error('[api-request:error]', {
        requestId,
        method: c.req.method,
        path: new URL(c.req.url).pathname,
        ...getSafeErrorDetails(error),
    });
    c.header('X-Request-ID', requestId);
    return c.json({ error: 'Internal Server Error', requestId }, 500);
});

function normalizeOrigin(value?: string): string | null {
    if (!value) return null;
    try {
        return new URL(value).origin;
    } catch {
        return null;
    }
}

app.use(
    "*",
    cors({
        origin: (origin, c) => {
            const authApiUrl = c.env.BETTER_AUTH_URL
                ? new URL(c.env.BETTER_AUTH_URL)
                : null;
            const isLocalApi = authApiUrl?.hostname === "localhost"
                || authApiUrl?.hostname === "127.0.0.1";
            const allowedOrigins = [
                "http://localhost:4321", // Astro 로컬 개발 서버
                normalizeOrigin(c.env.FRONTEND_ORIGIN),
                "https://xn--555b57q.xn--mk1bu44c", // 펫줍.닷컴 운영 origin
            ].filter((value): value is string => value !== null);
            if (isLocalApi) allowedOrigins.push("http://127.0.0.1:4321");
            return allowedOrigins.includes(origin) ? origin : null;
        },
        allowMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
        allowHeaders: ["Content-Type", "Authorization"],
        exposeHeaders: ["Content-Length", "X-Request-ID"],
        maxAge: 600,
        credentials: true // 쿠키나 인증 헤더를 사용하는 경우 필수
    })
);

app.route('/api/auth', authRouter);
app.route('/api/account', accountRouter);

app.get('/', (c) => {
  return c.text('Hello Hono! Danbi Project')
})

export default app
