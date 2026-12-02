import { Hono } from 'hono'
import { cors } from "hono/cors";

// npm i @hono/zod-validator drizzle-orm drizzle-zod zod
// npm i -D @cloudflare/workers-types drizzle-kit wrangler

const app = new Hono()

app.use(
    "*",
    cors({
        origin: [
            "http://localhost:4321", // 로컬 개발 환경
            "https://xn--te8b.xn--mk1bu44c" // 👈 대문자 XN--을 모두 소문자 xn--로 변경
        ],
        allowMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
        allowHeaders: ["Content-Type", "Authorization"],
        exposeHeaders: ["Content-Length"],
        maxAge: 600,
        credentials: true // 쿠키나 인증 헤더를 사용하는 경우 필수
    })
);

app.get('/', (c) => {
  return c.text('Hello Hono! Danbi Project')
})

export default app
