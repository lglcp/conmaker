# 도급 표준계약 합본 발행 — MVP

표준 조항으로 메이커가 합본(.docx)을 조립하고, 그 **본문 지문(SHA-256)**이 등재 대장에 있으면 개별 법무검토를 면제하는 워크플로를, 실제로 도는 웹앱으로 보여주는 시제품입니다.

## 이게 무엇이고, 무엇이 아닌가

- **이것**: 아키텍처 증명용 외부 테스트베드. 표준 문구 + 예시값으로 "메이커가 결정론적으로 합본·해시를 찍고, 등재 대조로 검토를 면제한다"를 시연합니다.
- **이것이 아님**: 체결 정본 발행 시스템이 아닙니다. 실제 거래처·요율·서명·정본은 **사내 폐쇄망**에서 다룹니다. 이 테스트베드에는 거래 데이터를 올리지 않습니다.

핵심 이점 — 메이커 엔진(`lib/maker/`)은 로컬·폐쇄망에서 쓰던 그대로입니다. 외부 의존 없이 Node 내장(zlib/crypto)만으로 docx 해시를 내므로, 같은 코드가 Vercel과 사내 Postgres 양쪽에서 동일하게 돕니다.

## 구조

```
app/
  page.jsx            발행 폼 (조건 → 발행 → 3색 판정 + docx 다운로드)
  login/page.jsx      암호 게이트 화면
  api/generate/       메이커 호출 → 등재 대조 → 이력 기록
  api/auth/           암호 검증(쿠키)
lib/
  maker/              메이커 엔진 (결정론) — 로컬/폐쇄망과 동일
  db.js               데이터 접근 단일 경계 (이식 지점)
middleware.js         암호 게이트
supabase/
  schema.sql          테이블 정의
  seed.js             표준 12조합 등재
```

## 로컬 실행

```bash
npm install
cp .env.example .env.local      # 값 채우기 (아래 Supabase 설정 후)
npm run dev                     # http://localhost:3000
```

## Supabase 설정 (5분)

1. supabase.com 에서 프로젝트 생성.
2. SQL Editor 에 `supabase/schema.sql` 붙여넣고 실행.
3. Project Settings > API 에서 `URL`과 `service_role` 키를 `.env.local`에 입력.
4. 표준 조합 등재:
   ```bash
   SUPABASE_URL=... SUPABASE_SERVICE_KEY=... node supabase/seed.js
   ```
   → 등재 대장에 12건이 올라갑니다. 이제 표준 조건으로 발행하면 "검토 면제"가 뜹니다.

## Vercel 배포 (git push 한 번)

1. 이 폴더를 GitHub 리포지토리로 push.
2. vercel.com 에서 Import.
3. Environment Variables 에 `SUPABASE_URL`, `SUPABASE_SERVICE_KEY`, `APP_PASSWORD` 추가.
4. Deploy. 끝.

`/api/generate`는 메이커(Node 내장 zlib/crypto)를 쓰므로 Node 런타임으로 동작합니다(`runtime = 'nodejs'` 지정 완료).

## 시연 포인트

- 표준대로 두고 발행 → **검토 면제**(등재 일치)
- 지급일을 75일로 → **발행 불가**(하도급 60일 초과 게이트)
- 지급일을 45일로만 → **검토 필요**(범위 내지만 미등재)
- 비하도급으로 전환 → 별표1 미적용 합본 + 미등재(근거 없으면 발행 불가)

지문은 발행할 때마다 서버에서 실제 계산되고, 등재·이력은 DB에 남습니다.

## 정식(사내 폐쇄망) 전환

- **데이터 경계는 `lib/db.js` 하나**입니다. Supabase 대신 사내 Postgres로 갈 때 이 파일만 교체하면 나머지 코드는 그대로입니다.
- 메이커 엔진은 무변경(이미 외부 의존 0).
- 보안 설계(SSO/MFA, 행 수준 권한, 감사, 데이터 소재지 등)는 정식 단계에서 사내 IT·보안과 **별도 트랙**으로 진행합니다. MVP는 암호 게이트 하나로 충분합니다.

## 주의

이 테스트베드에 실제 거래처·요율·계약 정본을 입력하지 마세요. 표준 문구와 예시값만 다룹니다. 산출되는 .docx는 "예시 합본"이며 체결용 정본이 아닙니다.
