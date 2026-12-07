import { Hono } from 'hono'
import { cors } from "hono/cors";
import authRouter from '@/routes/auth.router';
import accountRouter from '@/routes/account.router';
import type { ApiBindings } from '@/types';

// npm i @hono/zod-validator drizzle-orm drizzle-zod zod
// npm i -D @cloudflare/workers-types drizzle-kit wrangler

const app = new Hono<{ Bindings: ApiBindings }>()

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
        exposeHeaders: ["Content-Length"],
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
