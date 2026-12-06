# DanBi 사용자 인증 설계 메모

작성일: 2026-12-04
상태: 인증 구조와 첫 출시 흐름 선택 완료(2026-12-06). Hono API와 Astro 로그인 화면의 기본 코드를 추가했습니다. 이메일 검증 정책, 메일 발송 서비스, 운영 도메인 설정은 미정입니다.

## 확정된 결정 — 2026-12-04

- **Better Auth + Hono + Cloudflare D1 + Drizzle**을 사용합니다.
- Better Auth가 가입·로그인·세션 등 인증 수명주기를 담당하고, Hono Worker가 이를 API로 제공하며 각 서비스의 인가를 수행합니다.
- 인증 계정/세션 데이터와 DanBi 서비스 데이터를 같은 D1 인스턴스에서 관리하되, 도메인 테이블은 분리합니다.
- 인증 스키마도 Drizzle migration 흐름으로 관리하는 방향으로 정합니다. Better Auth의 Drizzle adapter와 schema 생성 절차를 구현 전에 확인합니다.
- Supabase Auth는 이번 선택에서 인증 제공자로 사용하지 않습니다. Hono에서 인증을 직접 구현하지도 않습니다.
- 첫 개발 단계는 이메일·비밀번호 로그인으로 시작합니다.
- 회원가입 입력은 이메일과 비밀번호만 받습니다. 사용자가 둘러보는 동안 가입을 요구하지 않고, 주문 단계에서 로그인이 필요한 경우 새 회원은 체크아웃 흐름 안에서 가입하도록 합니다.
- SNS 로그인은 지금 공급자 로그인 UI/연동을 하지 않습니다. Better Auth의 provider-neutral API 경계를 두고 나중에 provider 설정과 UI를 추가합니다. 현재 SNS provider 목록은 비어 있는 상태로 둡니다.
- 인증 이메일 검증 여부와 이메일 발송 서비스는 아직 미정입니다.

## 구현 현황 — 2026-12-06

- Hono에 Better Auth 1.7.29와 Drizzle adapter 1.7.29를 설치했습니다.
- Hono의 `src/routes/auth.router.ts`에서 Better Auth `/api/auth/*` handler를 제공합니다. 이메일·비밀번호 가입과 로그인은 Better Auth에 위임합니다. 메인 app은 이 라우터를 `/api/auth`에 마운트합니다.
- 라우터 경로 정리 후 Wrangler dry-run build가 성공했습니다. `/api/auth` 경로와 `@/` alias가 번들에서 해석됩니다.
- 가입 API에서 Better Auth가 필수로 요구하는 이름은 서버가 `DanBi 회원`으로 채웁니다. 가입 UI에는 이메일과 비밀번호만 표시합니다.
- Astro `/login` 페이지에서 이메일·비밀번호 로그인 가능. 가입 UI는 `?intent=checkout` 흐름에서만 표시해 나중에 주문 화면에서 연결할 수 있도록 했습니다.
- `GET /api/auth/providers`는 이메일·비밀번호 사용 가능, SNS 목록 빈 배열을 반환합니다. Better Auth의 `/api/auth/sign-in/social` 경로는 provider를 설정하기 전까지 UI에 노출하지 않습니다.
- Better Auth 인증용 Drizzle schema와 `drizzle/0001_better_auth.sql`, `drizzle/0002_verification_timestamps.sql`을 추가했습니다. Wrangler local migration으로 기존 초기 migration과 인증 migration을 로컬 D1에 적용했습니다. 원격 DB에는 적용하지 않았습니다.
- 이메일 발송 서비스가 없으므로 현재 이메일 검증은 꺼져 있습니다. 실제 주문 확정 전에 이메일 소유권 확인을 켜고 메일 발송을 연결해야 합니다.
- 로컬 `.dev.vars`에는 무작위 개발 secret을 만들었고, 이는 Git에서 무시됩니다. 예시 설정 파일은 `.dev.vars.example` 및 Astro `.env.example`입니다.
- Better Auth 설치 과정에서 npm이 7개 취약점(중간 4, 높음 3)을 보고했습니다. 자동 수정은 하지 않았습니다.
- 로그인 화면과 Worker runtime의 요청 흐름은 아직 검증하지 않았습니다.
- 주문 UI가 아직 없으므로 가입 폼은 checkout intent가 있을 때만 표시합니다. Better Auth의 가입 API는 공개 endpoint이며 유효한 주문 의도 증명까지 서버에서 확인하지는 않습니다. 체크아웃 구현 시 이 정책이 UX 요구인지 서버 강제 정책인지 다시 결정합니다.

## 목표와 현재 맥락

- 프런트엔드는 Astro, API는 Hono이며 서로 독립 저장소와 Cloudflare 배포 단위로 관리합니다.
- 데이터베이스는 Cloudflare D1, DB 조작은 Drizzle을 사용하려는 구성입니다.
- 펫줍·펫쇼츠의 대부분은 비회원도 둘러볼 수 있어야 합니다.
- 사용자는 이전 프로젝트에서 Supabase 로그인 처리를 사용한 경험이 있습니다.
- Hono가 앱의 인증 확인과 서비스 권한 판단을 일관되게 맡는 방안을 검토합니다.

## 먼저 구분할 개념

- **인증(Authentication)**: 요청한 사용자가 누구인지 확인
- **인가(Authorization)**: 확인된 사용자가 이 작업/데이터를 이용할 권한이 있는지 확인

로그인 화면에서 인증했더라도 Hono API가 각 보호 작업의 권한을 확인해야 합니다. Astro에서 버튼을 감추는 것만으로는 권한 보호가 되지 않습니다.

## 선택지 비교와 권고

| 방식 | 장점 | 부담/주의점 | 적합한 경우 |
|---|---|---|---|
| **Hono + Better Auth + D1/Drizzle (선택됨)** | 로그인·세션·계정 복구 흐름을 Hono 안에서 관리. Hono와 D1 구조에 잘 맞고 서비스 권한 정책을 직접 제어 | 라이브러리 설정/업데이트/이메일 전송을 운영해야 함. D1 및 필요한 로그인 플러그인의 제약을 구현 전 검증 | 선택 완료 |
| **Supabase Auth + Hono 권한 검사** | 기존 경험 활용. 비밀번호·이메일 인증·소셜 로그인·토큰 발급/갱신을 관리형 서비스에 맡김 | 로그인 공급자가 Supabase에 남고 Hono에서 JWT 검증 및 DanBi 사용자 ID 연결 필요. 브라우저 토큰 수명·저장 흐름을 정해야 함 | 빠르게 출시하고 인증 인프라 운영을 줄이고 싶을 때 |
| **Hono에서 인증 직접 구현** | 외부 인증 의존성이 적음 | 비밀번호 안전 저장, 재설정, 검증 메일, 세션 회수, OAuth, 계정 연결, 공격 방어를 모두 직접 설계·유지 | 권장하지 않음. 프레임워크만으로 인증 시스템 전체가 제공되는 것은 아님 |

Hono는 인증 요청을 라우팅하고 미들웨어로 요청을 보호하는 프레임워크입니다. Hono JWT middleware는 이미 발급된 JWT를 검증하는 기능이지, 가입·비밀번호 재설정·세션 수명주기를 모두 제공하는 계정 시스템은 아닙니다.

**선택된 방향:** “Hono가 처리한다”는 목표를 유지하면서 인증 흐름은 Better Auth에 맡깁니다. Better Auth를 Hono에 연결하고 D1에 인증 데이터를 보관합니다. 인증 테이블도 앱 테이블과 함께 Drizzle migration으로 관리하도록 Drizzle adapter 및 schema 생성 절차를 확인합니다. 구현 전 현재 버전의 D1/Drizzle 호환성과 필요한 로그인 기능을 검증합니다.

Better Auth의 기본 D1 연결도 공식 지원되지만 Drizzle과 별도 schema 관리 경로가 될 수 있습니다. 프로젝트에서 migration 도구를 이중화하지 않도록 adapter와 migration 방식을 먼저 확정합니다. D1은 일반적인 대화형 트랜잭션과 다른 제약이 있으므로, 필요한 인증 기능이 원자적인 여러 쓰기에 의존하는지도 점검해야 합니다.

Supabase Auth는 이전 경험을 활용할 수 있는 대안이지만 이번 인증 공급자로 선택하지 않았습니다. Hono에서 자체 인증을 직접 구현하는 방식도 선택하지 않았습니다.

## 권장 공개/보호 경계 초안

| 사용자 종류 | 기능 범위 제안 |
|---|---|
| 비회원 | 홈, 펫줍 게시물 열람/검색, 펫쇼츠 시청, 쇼핑 상품 목록·검색·상세 열람 |
| 로그인 회원 | 제보 작성·관리, 쇼츠 업로드, 좋아요·저장·댓글, 프로필 관리 |
| 주문자 | 장바구니·결제·주문 조회. 주문 단계에서 로그인 또는 가입을 거치는 것으로 선택됨 |
| 운영자 | 게시물·사용자·상품·주문 검토 및 관리. 별도 권한과 강한 인증 필요 |

선택한 흐름은 펫쇼핑 상품 탐색은 비회원에게 열어두고, 주문 진행 시 로그인 또는 가입을 요구하는 것입니다. 가입 화면은 일반 탐색 화면에 노출하지 않고 체크아웃에서 제공합니다. 펫쇼핑 상품 페이지 자체를 로그인이 있어야 열 수 있게 하려는 뜻은 아닌 것으로 해석해 기록했습니다.

## 세션 및 브라우저 통신 제안

Better Auth는 서버 측 데이터베이스 세션과 secure cookie를 사용합니다. 현재 구성에서는 session cookie cache/stateless JWT를 켜지 않았습니다.

- 브라우저에는 HttpOnly, 운영 HTTPS에서는 Secure, 기본 SameSite=Lax 세션 쿠키 사용
- 인증 세션은 D1에 저장해 로그아웃·탈퇴·분실 세션을 회수할 수 있게 함
- 우선 cookie cache/stateless JWT를 켜지 않아 세션 회수 반영을 단순하게 함. 성능 필요 시 짧은 cache와 회수 지연을 따로 검토
- 브라우저에서 토큰을 localStorage에 직접 저장하는 구조는 우선 피함
- Astro에서 Hono API를 호출할 때 쿠키를 포함하고, Hono CORS는 프런트엔드의 정확한 origin만 허용하며 credential 요청 허용
- credential을 쓰는 CORS에서 Access-Control-Allow-Origin: *는 사용하지 않음
- 쿠키 인증의 CSRF 방어와 신뢰 origin 검증을 유지. CORS만으로 CSRF가 방어되는 것은 아님
- 가능하면 프런트엔드와 API를 같은 사이트의 도메인으로 배치. 서로 다른 최상위 도메인이면 브라우저의 third-party cookie 제한으로 인증이 불안정할 수 있음
- 운영 도메인이 아직 미정이므로 API를 api.<DanBi 도메인>으로 둘지, 같은 origin의 /api로 라우팅할지 먼저 결정

로컬 Astro는 localhost:4321, Wrangler 개발 서버는 보통 별도 포트라 origin이 다릅니다. 로컬 credential/CORS와 운영 도메인 설정을 따로 확인합니다. Hono CORS 설정에 로컬 origin이 있더라도 인증 쿠키 옵션은 아직 구현되지 않았습니다.

## 사용자와 권한 모델 제안

- 인증 라이브러리의 계정/세션 테이블과 DanBi 서비스 프로필을 구분합니다.
- 인증 user ID를 DanBi 데이터의 소유자 연결 키로 사용하되, 펫·주문·게시물 정보를 인증 계정 테이블에 억지로 합치지 않습니다.
- 처음에는 일반 회원과 운영자 역할만으로 시작하고, 판매자·크리에이터 역할은 해당 서비스를 만들 때 추가합니다.
- “내 리소스”는 요청 본문에 들어온 userId를 신뢰하지 않고 세션의 사용자 ID로 조회합니다.
- 관리자 여부는 클라이언트가 보낸 role 값을 사용하지 않고 서버가 신뢰하는 저장소에서 판단합니다. 관리자 계정에는 MFA/강한 인증을 후속 필수 항목으로 고려합니다.
- 회원 탈퇴·데이터 삭제와 주문/정산/신고 기록의 법적 보존 예외를 정책으로 정의합니다.

## 인증 절차 제안

1. **로그인 진입**: 이메일·비밀번호 로그인 화면과 세션 상태 확인을 먼저 제공
2. **저장소 설계**: 인증 계정·세션 테이블과 DanBi 사용자 프로필 연결 규칙 확정. Drizzle migration 소유권을 단일화
3. **서버 구성**: Hono에 Better Auth handler를 /api/auth/*로 연결하고 D1/Drizzle binding과 secret을 환경별로 주입
4. **주문 중 가입**: 비회원이 체크아웃 진입 → 로그인 또는 이메일·비밀번호 가입 선택 → 성공 후 원래 체크아웃으로 복귀. 복귀 주소는 DanBi 내부 경로만 허용
5. **이메일 검증**: 주문을 확정하기 전에 이메일 소유권 확인을 요구할지 결정하고, 필요 시 발송 서비스와 만료·재전송 정책 구성
6. **보호 API**: Hono middleware가 세션을 확인하고, 각 기능 handler가 본인 소유/역할을 검사
7. **로그아웃/회수**: 서버에서 현재 세션 폐기 후 쿠키 제거. 비밀번호 변경·계정 탈취 시 다른 세션 회수
8. **복구/변경**: 비밀번호 재설정 및 이메일 변경은 짧은 만료·1회용 검증 링크로 처리하고, 성공 후 필요 세션을 회수
9. **SNS 확장 경계**: 현재 provider 목록은 빈 배열. 이후 provider가 결정되면 Better Auth provider 설정, callback, provider 목록 응답, UI를 추가
10. **운영/감사**: 로그인 실패 제한, 의심 패턴 경보, 개인정보 없는 인증 감사 로그, 계정 삭제 요청 절차 운영

Better Auth의 기본 이메일·비밀번호 가입 요청은 이름(name)도 필수로 받습니다. 사용자가 입력하는 가입 정보는 이메일과 비밀번호만으로 유지하기 위해, 서버가 임시 기본 표시 이름(예: “회원”)을 채우고 사용자가 나중에 프로필에서 바꾸게 하는 방식을 제안합니다. 이 내부 기본값 방식을 확인해야 합니다.

이메일 검증과 비밀번호 재설정에는 신뢰 가능한 발송 서비스가 필요합니다. 인증 API와 provider-neutral SNS 흐름의 세부 경로는 구현 시 Better Auth의 현재 API에 맞춰 정하고, 임의의 API를 미리 확정하지 않습니다.

## 미정 질문 — 다음 논의

1. 주문 전에 이메일 주소 확인을 필수로 할까요? 권고는 주문 확정 전 검증입니다.
2. 가입 입력은 이메일·비밀번호뿐이고 Better Auth의 필수 name은 서버가 기본 표시 이름으로 채우는 방식을 사용할까요?
3. 비회원은 상품을 둘러보고 장바구니에 담을 수 있지만 주문 시 반드시 로그인/가입하는 것으로 이해하면 맞나요?
4. 운영 도메인에서 API를 같은 origin /api로 둘까요, 같은 사이트의 api. 하위 도메인으로 둘까요?
5. 이메일 검증·비밀번호 재설정에 쓸 발송 서비스가 이미 있나요?

## 참고 자료

- [Better Auth Hono 연결](https://better-auth.com/docs/integrations/hono)
- [Better Auth Cloudflare 가이드](https://better-auth.com/docs/guides/cloudflare)
- [Better Auth D1/관계형 DB 안내](https://better-auth.com/docs/adapters/other-relational-databases)
- [Better Auth Drizzle adapter 및 migration](https://better-auth.com/docs/adapters/drizzle)
- [Better Auth 세션 관리](https://better-auth.com/docs/concepts/session-management)
- [Better Auth 보안, 쿠키, CSRF](https://better-auth.com/docs/reference/security)
- [Better Auth Astro 연결](https://better-auth.com/docs/integrations/astro)
- [Hono JWT middleware](https://hono.dev/docs/middleware/builtin/jwt)
- [Supabase Auth 개요](https://supabase.com/docs/guides/auth)
- [Supabase JWT 검증](https://supabase.com/docs/guides/auth/jwts)



## 개발용 테스트 계정 — 2026-12-06

- 이메일: danbi-test@example.com (예약된 example.com 도메인)
- 저장 위치: local D1만 사용하며 원격 D1에는 생성하지 않았습니다.
- 상태: 이메일 미검증. 실제 메일은 발송되지 않습니다.
- 비밀번호는 문서나 저장소에 기록하지 않았으며 생성 결과로 사용자에게 전달했습니다.

2026-12-06 인증 점검: src/index.ts가 src/routes/auth.router.ts를 /api/auth에 마운트하고, 라우터의 catch-all handler가 /sign-in/email을 Better Auth에 전달합니다. 테스트 계정은 초기 생성 때 credential account_id가 임의 값이었고, 이메일로 바꾼 수정도 올바르지 않았습니다. Better Auth 1.7.29 로그인 코드에서 credential account_id가 user.id와 일치해야 함을 확인해 local D1 값을 user.id로 고쳤습니다. 저장된 암호 해시는 입력 비밀번호와 일치합니다. 실제 API 로그인 완료는 아직 재확인하지 않았습니다.


2026-12-06 로컬 연결 보완: Astro 로그인 연결에서 localhost/127.0.0.1 origin 차이가 CORS 오류를 만들 수 있어 로컬 Hono API일 때 양쪽 loopback origin을 CORS 및 Better Auth trustedOrigins에 허용했습니다. Astro와 Hono 개발 서버는 각각 실행되어야 합니다.



2026-12-06 로그 확인: local D1 조회에서 danbi-test@example.com만 테스트 계정으로 확인했습니다. 입력 이메일은 일치했으나 account_id가 Better Auth 요구값인 user.id가 아니어서 WARN User not found가 발생했습니다. local D1에서 account_id를 user.id로 수정했습니다.



## 임시 로컬 로그인 디버그 — 2026-12-06

- .dev.vars에 AUTH_DEBUG_CREDENTIALS=true를 설정하면 로컬 /api/auth/sign-in/email 요청의 이메일·비밀번호가 Wrangler 터미널에 찍힙니다.
- 구현은 BETTER_AUTH_URL이 localhost 또는 127.0.0.1일 때만 값을 출력합니다. 이 값은 비밀정보이므로 디버깅 직후 변수를 false로 바꾸거나 지웁니다.



2026-12-06 계정 연결 수정: Better Auth 로그인은 user 이메일을 찾은 후 provider_id=credential 및 account_id=user.id인 계정을 찾습니다. local D1 테스트 계정의 account_id를 user.id로 맞췄습니다. 디버그 평문 출력은 종료했습니다. 실제 로그인 완료 응답은 재시도 후 확인합니다.



## 비밀번호 재설정 및 이메일 변경 구현 — 2026-12-07

- Hono Better Auth: request-password-reset, reset-password, email verification, change-email 경로를 메일 발송 콜백과 연결했습니다. 재설정 링크는 1시간, 재설정 완료 시 모든 세션을 회수합니다.
- 이메일 변경은 로그인 세션이 필요하며 현재 이메일 확인(현재 주소가 검증된 경우) 후 새 주소에서 검증을 마치도록 설정했습니다. 새 주소 검증 없이는 이메일을 바꾸지 않습니다.
- Astro: /forgot-password, /reset-password, /account/security 화면을 추가하고 로그인 페이지에 비밀번호 재설정/계정 보안 링크를 추가했습니다.
- 로컬 메일은 AUTH_EMAIL_MODE=console로 Wrangler에 단발성 링크를 표시합니다. Resend HTTP API 어댑터는 코드에 추가했으며, 운영 배포는 AUTH_EMAIL_MODE=resend, RESEND_API_KEY secret, 검증된 발신 주소 AUTH_EMAIL_FROM이 필요합니다.
- 실제 Resend API 키 및 도메인 검증은 아직 설정하지 않았습니다. 코드는 로컬에만 있으며 GitHub 업로드 전 양쪽 앱 빌드 및 흐름 테스트가 필요합니다.



2026-12-07 인증 복구 빌드 점검: Hono Wrangler dry-run build와 Astro Cloudflare build가 모두 통과했습니다. Astro sitemap은 site 설정이 없어 기존대로 생성을 건너뛴다는 경고가 있습니다. Resend 키와 발신 도메인은 아직 없어 실제 메일 전송/링크 완료 흐름은 실행하지 않았습니다.



2026-12-07 검증 링크 재사용 진단: local D1에서 테스트 계정 이메일은 변경되어 있었고 email_verified는 false였습니다. 동일 이메일 변경 검증 URL이 반복 호출되면 첫 요청이 변경을 반영한 뒤 다음 요청은 이전 주소 기준 토큰이 되어 INVALID_TOKEN으로 돌아올 수 있습니다. 미검증 계정은 이메일 변경 후에도 email_verified=false로 유지되므로 Astro 계정 보안 페이지에 현재 주소 검증 링크 요청 버튼을 추가했습니다. 현재 페이지에서 검증 상태를 확인하고 새 검증 메일을 요청할 수 있습니다.



2026-12-07 비밀번호 재설정 UX 변경: 링크 토큰 직접 열기 방식 대신 Better Auth Email OTP를 선택했습니다. /reset-password에서 이메일 요청, 6자리 코드 요청, 코드 확인 후에만 새 비밀번호 입력란을 보여줍니다. OTP 유효시간은 5분, 허용 실패 시도는 3회, endpoint rate limit은 분당 3회이며 OTP는 해시 저장합니다. 재설정 후 세션을 회수합니다. 코드 메일은 AUTH_EMAIL_MODE=console일 때 Wrangler 터미널에 출력됩니다. Email OTP는 기존 verification 테이블을 사용하며 D1 migration은 추가하지 않았습니다. /forgot-password는 /reset-password로 이동합니다.



2026-12-07 비밀번호 코드 흐름 빌드 점검: Hono Wrangler dry-run build와 Astro Cloudflare build가 통과했습니다. Resend 키가 없어 실발송/OTP HTTP 왕복은 미검증이며 로컬 console 모드에서 코드를 출력하는 형태로 구현했습니다. Astro sitemap은 site 미설정 경고로 생성을 건너뜁니다.

# 현재 구현 상태 — 2026-12-07

이 문서는 공통 인증 구현 계획과 함께 현재 상태를 기록합니다. 이메일/비밀번호 가입·로그인, 가입 이메일 확인 및 미검증 로그인 제한, 로그아웃, 세션 확인, 현재 비밀번호를 검증하는 비밀번호 변경, Email OTP 비밀번호 복구, 로그인 사용자 이메일 변경 및 주소 확인, 현재 이메일 검증 링크 재발송을 구현했습니다. 재사용 Hono `requireAuth` 및 보호 API `GET /api/account/me`도 추가했습니다.

가입 폼은 checkout intent일 때만 표시되며 이메일·비밀번호만 입력합니다. 내부 표시 이름은 서버가 채웁니다. 실제 주문과 가입을 묶는 서버 검증은 주문 기능 구현 후 필요합니다. SNS 로그인은 미설정 상태입니다. OTP 설정은 6자리, 5분, 실패 최대 3회, 해시 저장입니다. 비밀번호 변경/재설정은 세션 회수 옵션을 사용합니다.

로컬 이메일 모드는 console이며 Wrangler 터미널에서 링크와 코드를 확인합니다. Resend 실발송 설정은 아직 없습니다. 2026-12-07 양쪽 프로젝트 build 통과; 브라우저 통합 및 실메일 테스트는 미실행입니다. 변경 사항은 로컬 전용이며 GitHub 업로드 전입니다.
