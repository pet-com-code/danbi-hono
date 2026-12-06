# DanBi Hono 작업 규칙

- 작업 전 `PROJECT_CONTEXT.md`를 읽어 현재 구조, 미결정 항목, 알려진 점검 결과를 확인합니다.
- 사전 점검, 계획, 아키텍처 결정, 프로젝트 규칙, 완료한 실행 단계는 `PROJECT_CONTEXT.md`에 날짜와 상태를 붙여 기록합니다. 계획을 완료로 표시하기 전 실제 결과를 확인합니다.
- Astro와 Hono는 별도 프로젝트/배포 단위입니다. 저장소를 합치거나 공통 빌드로 바꾸지 않습니다.
- 사용자 변경을 보존합니다. 작업 전 Git 상태와 diff를 확인합니다.
- 설치 잠금 파일 기준으로 현재 npm을 사용합니다. 패키지 관리자 변경은 lockfile과 workspace 설정을 함께 정리하고 기록합니다.
- DB 스키마 변경은 Drizzle schema와 migration을 함께 검토하고, 원격 마이그레이션은 명시적으로 요청되기 전 실행하지 않습니다.
- Hono route modules belong in `src/routes/` and use the `*.router.ts` naming convention. Use the configured `@/` alias for imports from `src/`.
