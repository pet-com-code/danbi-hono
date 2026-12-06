# DanBi Cloudflare 운영 배포 계획

작성: 2026-12-07 · 상태: Hono/Astro Worker 배포 완료(사용자 보고), 운영 설정 점검과 사용자 도메인 연결은 남음

Astro와 Hono는 별도 GitHub 저장소와 Worker로 배포합니다. 권장 주소 형태는 프런트엔드 `https://<서비스도메인>`과 API `https://api.<서비스도메인>`입니다. 예시는 실제 보유 도메인에 맞춰 치환합니다.

## 배포 현황 — 2026-12-07

사용자가 Cloudflare에 두 Worker를 배포했다고 확인했습니다.

- Astro 프런트엔드: `https://danbi-astro.pet-com-code.workers.dev`
- Hono API: `https://danbi-hono.pet-com-code.workers.dev`
- 현재는 Workers.dev 주소이며 별도 사용자 도메인 연결은 아직 보고되지 않았습니다.
- 이 작업에서는 Cloudflare 응답을 직접 검증할 수 없어 URL의 실제 HTTP 상태, D1 remote migration 적용 여부, Worker variables/secrets, KV/Images 바인딩 상태는 미확인입니다.

우선 Workers.dev 주소로 인증 흐름을 연결하려면 Hono Worker의 일반 변수 `BETTER_AUTH_URL=https://danbi-hono.pet-com-code.workers.dev`, `FRONTEND_ORIGIN=https://danbi-astro.pet-com-code.workers.dev`를 설정하고, Astro 빌드 변수 `PUBLIC_AUTH_API_URL=https://danbi-hono.pet-com-code.workers.dev`를 설정합니다. 가입/복구/검증 메일을 실제 사용자에게 보내려면 Hono의 `AUTH_EMAIL_MODE=resend`, `AUTH_EMAIL_FROM`과 secrets `BETTER_AUTH_SECRET`, `RESEND_API_KEY`도 필요합니다.

## 필요한 서비스와 설정

- Cloudflare 계정과 Cloudflare DNS에 연결된 도메인(등록기관에서 Cloudflare nameserver로 위임하거나 기존 Cloudflare zone 사용)
- Hono API용 Cloudflare Worker와 인증/서비스 데이터를 위한 D1 데이터베이스
- Astro SSR용 Cloudflare Worker, Astro Cloudflare adapter의 `SESSION` KV namespace 바인딩 및 현재 `astro.config.mjs`의 `IMAGES` 바인딩
- 가입/비밀번호 복구/주소 확인 메일을 보내기 위한 Resend 계정, 검증된 발신 도메인, API key
- GitHub 연속 배포를 사용할 경우 Cloudflare Workers Builds GitHub 연결. 대신 각 repo에서 Wrangler CLI 수동 배포도 가능

## 순서

1. Cloudflare dashboard에서 서비스 도메인 zone을 활성화하고 소유권/네임서버 상태를 확인합니다.
2. Hono repo의 D1 설정을 확인합니다. 현재 `wrangler.jsonc`는 `danbi` D1 ID를 가리킵니다. 신규/별도 운영 DB를 쓸 경우 `wrangler d1 create danbi-prod`로 만든 ID로 설정하고 local DB와 운영 DB를 분리합니다.
3. 운영 DB 대상과 migration을 검토한 후 Hono repo에서 `npm run db:migrate:remote`를 실행합니다. 이 명령은 원격 데이터베이스를 바꾸므로 초기 배포 체크리스트를 확인한 뒤 수동 실행합니다.
4. Resend에서 발신 도메인을 추가하고 DNS 인증 레코드를 Cloudflare DNS에 입력해 Verified 상태를 확인합니다.
5. Hono Worker 변수에 `BETTER_AUTH_URL=https://api.<서비스도메인>`, `FRONTEND_ORIGIN=https://<서비스도메인>`, `AUTH_EMAIL_MODE=resend`, `AUTH_EMAIL_FROM=<검증된 발신 주소>`를 설정합니다. `BETTER_AUTH_SECRET`과 `RESEND_API_KEY`는 Cloudflare secrets로 저장하며 Git에 넣지 않습니다.
6. Hono에 `npm run deploy`로 배포하고 `api.<서비스도메인>` Custom Domain을 연결합니다. Workers Custom Domain은 DNS 레코드와 TLS 인증서를 Cloudflare가 관리합니다.
7. Astro `PUBLIC_AUTH_API_URL=https://api.<서비스도메인>`을 build 환경변수로 지정하고, `SESSION` KV namespace와 현재 이미지 설정에 필요한 `IMAGES` 바인딩을 Astro Worker에 구성합니다. 그런 다음 Astro 프로젝트를 Cloudflare Worker로 배포하고 서비스 도메인 Custom Domain을 연결합니다.
8. GitHub에 각 프로젝트 저장소를 별도로 연결하여 main push 배포를 켜거나, 이후 CI/CD를 연결합니다. 두 프로젝트가 별도이므로 두 저장소/Worker 배포를 각각 설정합니다.
9. HTTPS에서 가입, 메일 링크, 로그인, 로그아웃, 이메일 OTP 비밀번호 복구, 이메일 변경, 보호 API, CORS와 쿠키를 실제 브라우저로 점검합니다.

## 중요한 주소 및 보안 조건

- Hono CORS allowlist와 Better Auth trusted origins의 프런트엔드 주소는 `FRONTEND_ORIGIN`과 일치해야 합니다.
- Astro에서 빌드한 `PUBLIC_AUTH_API_URL`은 공개 주소이므로 환경변수로 관리합니다. 비밀이 아닙니다.
- `BETTER_AUTH_SECRET`, `RESEND_API_KEY`는 각각 Worker secret으로 등록합니다. 로컬 `.dev.vars`나 실제 키는 커밋하지 않습니다.
- 로컬 테스트 D1과 운영 D1을 혼용하지 않도록 Wrangler `database_id`를 배포 전에 확인합니다. 현재 Hono 설정의 ID를 그대로 사용할지 별도 운영 DB를 만들지 결정이 필요합니다.
- 운영 D1에 인증 사용자/데이터가 이미 있는 경우 백업과 migration 검토 없이 신규 migration을 실행하지 않습니다.
- 로컬 console 이메일 모드는 실사용자에게 메일을 보내지 않습니다. 운영은 Resend의 검증된 발신 도메인과 API key가 있어야 합니다.

## 현재 제한

- 실제 운영 도메인과 Cloudflare 계정 소유/권한 상태는 이 작업에서 확인하지 않았습니다.
- `danbi` D1이 현재 local 개발용인지 운영용인지는 별도 확인이 필요합니다. database ID는 `wrangler.jsonc`에서 확인합니다.
- Astro의 현재 빌드가 `SESSION` KV와 `IMAGES` binding을 요구합니다. 배포 전에 계정 리소스와 바인딩을 맞춰야 합니다.
- 체크아웃/주문 기능과 회원가입 API의 주문 유효성 결속은 아직 구현되지 않았습니다.
