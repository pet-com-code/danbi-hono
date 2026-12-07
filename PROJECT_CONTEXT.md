# DanBi Hono 프로젝트 기록

운영 환경 구성 순서는 [`DEPLOYMENT_PLAN.md`](./DEPLOYMENT_PLAN.md)에 있습니다. 2026-12-07 사용자 확인으로 Hono/Astro Worker가 각각 Workers.dev에 배포됐습니다. 원격 설정과 D1 migration 상태는 이 작업에서 확인하지 않았습니다.

## 목적과 경계

DanBi 웹사이트의 Hono API 및 데이터 계층입니다. Cloudflare Workers에서 실행하고 Cloudflare D1을 SQLite 데이터베이스로 사용하며 Drizzle ORM/Kit과 Zod로 데이터 접근 및 검증을 구성합니다. Astro 프런트엔드는 별도 저장소 `danbi-astro`에서 독립적으로 관리합니다.

## 웹사이트 기획 — 2026-12-02

DanBi는 강아지와 고양이를 위한 쇼핑몰입니다. 주된 서비스는 다음 세 부분입니다.

1. **펫줍** — 유기견 찾아 주기
2. **펫쇼츠** — 반려동물 쇼츠 및 쇼핑 쇼츠
3. **펫쇼핑** — 반려동물 용품과 음식 판매

세 서비스를 하나씩 추가하며 웹사이트를 완성합니다. 추가 순서와 상세 기능 범위는 아직 미정입니다. API와 데이터 구조는 서비스별 기능이 구체화될 때 점진적으로 추가하며, 현재 설치된 기반이 해당 기능을 이미 제공하는 것으로 간주하지 않습니다.

2026-12-04에 네 영역(공통·펫줍·펫쇼츠·펫쇼핑)으로 기능을 나눈 초안을 추가했습니다. 상세 목록과 순서 제안은 `PRODUCT_PLAN.md`를 확인합니다. 사용자 지정 공통 우선순위는 분석 기준, 코드 실행 방법, 인증 방법, 예외 처리 방법입니다. 세부안과 서비스 순서는 합의 전입니다.

2026-12-04 결정: Better Auth + Hono + D1/Drizzle을 인증 구조로 선택했습니다. 2026-12-06 결정: 첫 로그인은 이메일·비밀번호, 가입 입력은 이메일·비밀번호만 받고 주문 시 가입 유도, SNS provider는 미설정 상태로 공통 API 경계를 남깁니다. Better Auth가 인증 흐름을, Hono가 서비스별 인가를 담당합니다. 가입 메일 검증은 필수로 구현했고, 발송 서비스는 local console 모드입니다. 세부 설계 및 현재 구현 범위는 `AUTH_PLAN.md`에 있습니다.

2026-12-06 구현 현황: Better Auth 1.7.29와 Drizzle adapter를 설치했습니다. 인증 설정과 API를 `src/routes/auth.router.ts`에 모으고, `src/index.ts`에서 `/api/auth`로 마운트합니다. 인증 schema는 `src/db/auth-schema.ts`에 두며 imports는 `@/` alias를 사용합니다. `drizzle/0001_better_auth.sql`, `drizzle/0002_verification_timestamps.sql`을 추가하고 local D1에 migration을 적용했습니다. 원격 D1에는 적용하지 않았습니다. Wrangler dry-run build가 성공해 라우터 경로와 alias가 번들에서 해석됨을 확인했습니다. 이메일 검증은 발송 서비스가 없어 꺼져 있으므로 주문 기능을 실제로 열기 전에 구성해야 합니다. `drizzle.config.ts`가 현재 작업 트리에서 삭제된 `src/db/schema.ts`를 가리키는 상태는 별도로 정리해야 합니다. npm 설치가 7개 취약점을 보고했습니다. 가입 폼 노출은 checkout intent로 제한했지만 가입 API 자체를 유효한 주문과 결속하는 서버 정책은 체크아웃 구현 시 추가 검토가 필요합니다.

## 현재 상태 — 2026-12-02

기본 항목을 설치하고 초기 설정한 단계입니다. 제품 기능 구현은 아직 시작하지 않았습니다.

- Hono 4, Zod 4, `@hono/zod-validator`, Drizzle ORM/Kit이 설치되어 있습니다.
- Wrangler 설정에 Worker 진입점 `src/index.ts`, D1 바인딩 `DB`, migration 폴더 `./drizzle`가 지정되어 있습니다.
- Git `origin` 확인값: `https://github.com/pet-com-code/danbi-hono.git` (fetch/push). Astro 주소는 별도 저장소 `https://github.com/pet-com-code/danbi-astro.git`으로 확인 완료했습니다.
- `src/db/schema.ts`, Drizzle 설정, 초기 SQL migration이 있습니다.
- Zod 스키마 파일은 있지만 현재 라우트에서 `zValidator`를 실제 사용하지는 않습니다.
- 발견 사항: `src/app.ts`에는 `/api/health`, `/api/ai/assist` 라우트가 구성되어 있지만 Wrangler 진입점인 `src/index.ts`가 이 앱을 가져다 사용하지 않고 별도의 간단한 앱을 만듭니다. 타입도 `ApiBindings`가 앱에서 연결되지 않았습니다. 라우트 통합 전에 진입 구조를 확인해야 합니다.
- 발견 사항: 저장소에는 npm `package-lock.json`과 pnpm workspace 설정이 함께 있습니다. 기본 작업은 npm 기준으로 하고, 불필요한 pnpm 설정 제거 여부를 결정해야 합니다.
- 로컬 API의 CORS 허용 origin은 `http://localhost:4321` 및 현재 설정의 운영 도메인입니다. 프런트엔드 도메인 결정 후 양쪽을 함께 맞춥니다.
- `wrangler.jsonc`에 D1 database ID가 설정되어 있습니다. 원격 migration은 별도 명시 없이 수행하지 않습니다.
- 확인 당시 `src/index.ts` 수정과 `src/api/routes/ai.ts`, `src/api/routes/health.ts`, `src/db/client.ts`, `src/db/schema.ts`, `src/validation/pets.ts` 삭제 변경이 있었습니다. 모두 사용자 작업일 수 있으므로 보존하고 후속 수정 전에 diff를 확인합니다.

## 실행 명령

프로젝트 루트(`source/danbi-hono`)에서 실행합니다.

```sh
npm ci
npm run dev
```

기타 스크립트: `npm run build`, `npm run db:generate`, `npm run db:migrate:local`, `npm run db:migrate:remote`, `npm run cf-typegen`. 원격 DB 변경 전 대상 계정과 migration을 확인합니다.

## 다음 점검 및 계획

아래는 아직 실행하지 않은 권장 항목입니다. 실행 또는 결정 후 상태와 날짜를 갱신합니다.

1. `src/index.ts`와 `src/app.ts`의 역할을 정리하고 Worker 진입점에서 API 앱과 `ApiBindings`를 연결합니다.
2. 유효성 검사가 필요한 요청 라우트에 Zod schema와 `zValidator`를 연결합니다.
3. npm/pnpm 중 패키지 관리자를 확정하고 workspace 설정과 lockfile을 일치시킵니다.
4. 로컬/운영 D1 환경 분리 및 migration 적용 절차를 결정합니다.
5. 프런트엔드와 API의 로컬/운영 도메인, CORS, 환경 변수 방식을 맞춥니다.

## 기록 규칙

사전 점검, 구현 계획, 아키텍처 결정, 프로젝트 규칙, 실행 결과가 생기면 이 파일에 날짜와 상태(예: 미정, 계획, 진행 중, 완료)를 기록합니다. 결정이 바뀌면 이전 내용을 지우지 말고 변경 이유를 남깁니다. 공유 아키텍처 결정은 Astro 저장소의 `PROJECT_CONTEXT.md`에도 반영합니다. 실행 방법이나 기여 규칙 변경은 `README.md` 및 `AGENTS.md`에도 반영합니다.


2026-12-06 로컬 테스트 계정 생성: danbi-test@example.com을 local D1에 추가했습니다. Better Auth credential 방식으로 저장했으며 이메일 미검증 상태입니다. 실제 메일 발송이나 원격 D1 변경은 없습니다. 비밀번호는 저장소 문서에 기록하지 않았습니다.

2026-12-06 인증 점검: src/index.ts가 src/routes/auth.router.ts를 /api/auth에 마운트하고, 라우터의 catch-all handler가 /sign-in/email을 Better Auth에 전달합니다. 테스트 계정은 초기 생성 때 credential account_id가 임의 값이었고, 이메일로 바꾼 수정도 올바르지 않았습니다. Better Auth 1.7.29 로그인 코드에서 credential account_id가 user.id와 일치해야 함을 확인해 local D1 값을 user.id로 고쳤습니다. 저장된 암호 해시는 입력 비밀번호와 일치합니다. 실제 API 로그인 완료는 아직 재확인하지 않았습니다.


2026-12-06 Astro 로그인 연결 점검: 로그인 화면의 일반 연결 오류는 API 미실행, API URL 불일치, CORS 거부를 모두 포함합니다. 로컬 Astro를 localhost:4321 또는 127.0.0.1:4321로 열어도 Hono 개발 API가 요청을 받을 수 있도록 로컬 API일 때 두 origin을 Hono CORS와 Better Auth trustedOrigins에 허용했습니다. 두 서버를 각각 실행해야 합니다.



2026-12-06 로그인 WARN 진단: 로그에 출력된 입력 이메일은 테스트 계정과 일치했습니다. Better Auth 1.7.29는 user 이메일과 credential account를 함께 조회하며, credential account_id가 user.id와 다르면 같은 WARN User not found와 401을 반환합니다. local D1의 account_id를 user.id로 수정했습니다.



2026-12-06 임시 인증 디버그: 로컬 .dev.vars에서 AUTH_DEBUG_CREDENTIALS=true일 때만 POST /api/auth/sign-in/email의 이메일·비밀번호를 Wrangler 터미널에 출력하도록 추가했습니다. BETTER_AUTH_URL이 localhost/127.0.0.1인 경우에만 작동합니다. 입력값이 확인되면 이 변수를 false로 바꾸거나 삭제해 평문 비밀번호 로깅을 중단합니다.



2026-12-06 로그인 로그 대조: 로그에 전달된 테스트 이메일과 비밀번호는 앞서 생성한 값과 일치했습니다. 설치된 Better Auth 1.7.29 소스에서 로그인 시 credential account의 account_id를 user.id와 대조하는 것을 확인했습니다. local D1의 테스트 계정 account_id를 user.id로 수정했고, 디버그 비밀번호 출력 스위치는 false로 껐습니다. 로그인 성공 여부는 다시 요청해 확인해야 합니다.



2026-12-07 인증 복구 구현 중: Better Auth 비밀번호 재설정 메일 콜백, 일회용 1시간 토큰, 비밀번호 변경 시 기존 세션 회수 옵션을 설정했습니다. 이메일 변경은 로그인 세션, 현재 이메일 확인(기존 메일 검증 계정), 새 주소 검증을 사용합니다. 로컬 메일은 Wrangler 콘솔 출력이며 운영용 발송은 Resend REST API 어댑터와 AUTH_EMAIL_MODE/RESEND_API_KEY/AUTH_EMAIL_FROM 설정을 추가했습니다. 실제 Resend 키와 발신 도메인은 아직 미설정입니다.



2026-12-07 인증 복구 빌드 점검: Hono Wrangler dry-run build와 Astro Cloudflare build가 모두 통과했습니다. Astro sitemap은 site 설정이 없어 기존대로 생성을 건너뛴다는 경고가 있습니다. Resend 키와 발신 도메인은 아직 없어 실제 메일 전송/링크 완료 흐름은 실행하지 않았습니다.



2026-12-07 검증 링크 재사용 진단: local D1에서 테스트 계정 이메일은 변경되어 있었고 email_verified는 false였습니다. 동일 이메일 변경 검증 URL이 반복 호출되면 첫 요청이 변경을 반영한 뒤 다음 요청은 이전 주소 기준 토큰이 되어 INVALID_TOKEN으로 돌아올 수 있습니다. 미검증 계정은 이메일 변경 후에도 email_verified=false로 유지되므로 Astro 계정 보안 페이지에 현재 주소 검증 링크 요청 버튼을 추가했습니다. 현재 페이지에서 검증 상태를 확인하고 새 검증 메일을 요청할 수 있습니다.



2026-12-07 비밀번호 재설정 UX 변경: 링크 토큰 직접 열기 방식 대신 Better Auth Email OTP를 선택했습니다. /reset-password에서 이메일 요청, 6자리 코드 요청, 코드 확인 후에만 새 비밀번호 입력란을 보여줍니다. OTP 유효시간은 5분, 허용 실패 시도는 3회, endpoint rate limit은 분당 3회이며 OTP는 해시 저장합니다. 재설정 후 세션을 회수합니다. 코드 메일은 AUTH_EMAIL_MODE=console일 때 Wrangler 터미널에 출력됩니다. Email OTP는 기존 verification 테이블을 사용하며 D1 migration은 추가하지 않았습니다. /forgot-password는 /reset-password로 이동합니다.

# 인증 루틴 현황 — 2026-12-07

`src/lib/auth.ts`에 Better Auth 설정을 두고, `src/routes/auth.router.ts`에서 `/api/auth`를 처리합니다. 인증 API는 이메일 검증을 가입/로그인 시 발송하고 검증 전 로그인은 차단합니다. `emailOTP` 비밀번호 재설정은 6자리·5분·3회 실패 제한이며 hashed 저장을 사용합니다. 로그인 계정의 비밀번호 변경과 이메일 변경은 Better Auth 경로를 이용합니다.

세션 보호 재사용 경로는 `src/middleware/require-auth.ts`이며, `GET /api/account/me`에서 사용합니다. 클라이언트에서도 보안 설정 페이지가 이 API로 로그인 상태를 확인합니다. 평문 인증정보를 출력하던 로컬 디버그 환경변수와 로그 루틴은 제거했습니다.

메일은 현재 `.dev.vars`의 console 모드라 Wrangler 터미널에 출력됩니다. Resend 실발송 자격 증명/발신 주소는 아직 없습니다. 신규 가입 UI 노출은 checkout intent에 제한되어 있지만 실제 주문 검증은 주문 기능 구현 때 추가해야 합니다. SNS provider는 미설정입니다. 2026-12-07 Hono dry-run build 및 Astro build 통과; 실제 메일 발송과 OTP 전체 HTTP 왕복은 미검증입니다.

2026-12-07 운영 CORS 수정: c.env.FRONTEND_ORIGIN은 Unicode 도메인 문자열로 제공될 수 있지만 브라우저 Origin은 IDNA 퓨니코드로 전송됩니다. CORS 비교 전에 new URL(value).origin으로 정규화하도록 src/index.ts를 수정했습니다. 운영 퓨니코드 Origin은 https://xn--555b57q.xn--mk1bu44c 입니다. Wrangler dry-run build 성공(로그 경로 EPERM 경고는 있었으나 Worker 번들 생성 및 종료 코드는 성공). 이제 main에 반영하고 Cloudflare 자동 배포 및 OPTIONS 응답을 확인합니다.

2026-12-07 CORS 수정 배포 완료: 커밋 6b50dbe를 GitHub origin/main에 push했고 Cloudflare Production에 반영됐습니다. Hono API에 Origin `https://xn--555b57q.xn--mk1bu44c`를 보내 OPTIONS preflight한 결과 204와 동일한 Access-Control-Allow-Origin, Access-Control-Allow-Credentials: true, GET/POST/PUT/DELETE/OPTIONS 허용을 확인했습니다. 로그인 전체 성공은 아직 확인되지 않았습니다. 운영 Astro 로그인 페이지의 data-api-base가 이전 관찰에서 `http://localhost:8787`이었고 Hono get-session/account/me는 500을 반환했으므로, Astro 빌드 변수와 Worker 런타임 오류를 별도 해결해야 합니다.

2026-12-07 로그인 오류용 임시 진단 로그 추가: 인증/계정 요청의 요청 ID(Cloudflare cf-ray 또는 UUID), method, path, Origin, 응답 status, elapsed time과 uncaught error의 name/message/stack 일부를 기록합니다. request body, 이메일, 비밀번호, cookie, Authorization 헤더, secret 값은 기록하지 않습니다. 응답에는 X-Request-ID를 넣어 Cloudflare Worker 로그와 대조합니다. Wrangler dry-run build 성공(Cloudflare 로그 디렉터리 권한 EPERM 경고는 있었지만 번들 생성/종료 코드 성공). 배포 후 Astro data-api-base가 운영 Hono 주소인지 확인하고, 로그인 재현 1회 후 request ID와 [api-request:error] 항목으로 Worker 로그를 확인합니다. 원인 수정 확인 뒤 임시 진단 로그를 제거할 예정입니다.
