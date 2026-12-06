# DanBi Hono API

DanBi의 Hono 기반 Cloudflare Worker API 및 D1 데이터 계층입니다. Astro 프런트엔드는 별도 저장소 `danbi-astro`에서 관리합니다.

## 시작

```sh
npm ci
npm run dev
```

## 주요 명령

- `npm run build`: Wrangler dry-run 배포 빌드
- `npm run cf-typegen`: Wrangler 설정에서 Cloudflare 타입 생성
- `npm run db:generate`: Drizzle migration 생성
- `npm run db:migrate:local`: 로컬 D1 migration 적용
- `npm run db:migrate:remote`: 원격 D1 migration 적용
- `npm run deploy`: Cloudflare Worker 배포

원격 migration이나 배포 전 대상 환경과 변경 내용을 확인하세요.

## 프로젝트 기록

구성, 현재 점검 결과, 미결정 항목은 [`PROJECT_CONTEXT.md`](./PROJECT_CONTEXT.md)에 있습니다. 작업 전 이 문서와 [`AGENTS.md`](./AGENTS.md)를 확인하고 새 점검 결과·계획·결정·규칙을 날짜와 상태와 함께 기록하세요.

## 인증 로컬 설정

Hono API와 Astro UI는 각 저장소에서 별도로 실행합니다.

1. 이 프로젝트에서 `.dev.vars.example`을 `.dev.vars`로 복사하고 `BETTER_AUTH_SECRET`을 32자 이상의 임의 값으로 교체합니다.
2. Astro 프로젝트에서 `.env.example`을 `.env`로 복사합니다. 기본 API 주소는 `http://localhost:8787`입니다.
3. 인증 테이블 migration을 로컬 D1에 적용합니다: `npm run db:migrate:local`.
4. API는 `npm run dev`, 프런트엔드는 Astro 저장소에서 `npm run dev`로 실행합니다.

로컬에서는 `AUTH_EMAIL_MODE=console`로 비밀번호 재설정 코드와 이메일 확인 링크를 Wrangler 터미널에 출력합니다. 비밀번호는 Better Auth Email OTP 6자리 코드(5분 만료, 최대 3회 입력)로 재설정합니다. 실제 발송에는 Resend를 사용하도록 연결되어 있으며 `AUTH_EMAIL_MODE=resend`, `RESEND_API_KEY`, 검증된 발신 주소 `AUTH_EMAIL_FROM`이 필요합니다. 로컬 키는 `.dev.vars`에, 운영 키는 `wrangler secret put RESEND_API_KEY`로 설정합니다. SNS provider는 아직 설정하지 않았으며, `GET /api/auth/providers`는 현재 빈 목록을 반환합니다. Better Auth의 공통 `/api/auth/sign-in/social` endpoint는 provider 설정을 추가한 뒤 사용할 수 있습니다.

운영 배포 전에는 Cloudflare Worker variables에 `BETTER_AUTH_URL`, `FRONTEND_ORIGIN`을 설정하고 `BETTER_AUTH_SECRET`은 `wrangler secret put BETTER_AUTH_SECRET`로 저장합니다. 운영 D1 migration은 변경 내용을 검토한 뒤 별도로 적용합니다.
