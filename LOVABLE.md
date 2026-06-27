# LOVABLE 인계 — 먼저 읽어주세요

이 프로젝트는 **이미 완성되어 작동하는** Next.js + Supabase 앱입니다. 도급 표준계약서를 메이커가 결정론적으로 조립하고, 그 결과의 해시가 등재 대장에 있으면 개별 법무검토를 면제하는 워크플로입니다.

**Lovable에게 맡기는 일은 두 가지뿐입니다: (1) 배포 자동화(GitHub·Vercel·Supabase 연동), (2) UI 디자인 다듬기.** 그 외 로직·엔진은 손대지 마세요.

---

## ⛔ 절대 규칙

1. **아래 FROZEN 파일은 한 글자도 바꾸지 마세요.** 결정론 해시·검증·인증·데이터 구조의 핵심입니다. 한 줄만 바뀌어도 해시 재현성이 깨지고 등재 대조가 무의미해집니다.
2. **FROZEN 영역을 바꿔야 과제가 풀린다고 판단되면, 바꾸지 말고 멈추세요.** 그리고 사용자에게 "이 부분을 수정해야 하는데 괜찮은지" 먼저 물어보세요. 임의로 수정하지 마세요.
3. **디자인 톤은 현재의 "차분한 법무 문서" 톤을 유지하세요.** 팔레트: 종이 `#F4F1EA` · 잉크블루 `#1B3A52` · 인주 `#A8392B` · 등재(초록) `#2C6A4A` · 검토(호박) `#9C6B16`. 모던하게 바꾸거나 화려하게 만들지 마세요.

## FROZEN — 수정 금지

- `lib/maker/` 전체 (`maker.js`, `build_doc.js`, `build_annex.js`, `build_chimji.js`) — 메이커 엔진(결정론 해시)
- `lib/db.js` — 데이터 접근 경계(정식 이식 지점)
- `app/api/generate/route.js` — 합본 발행·등재 대조·이력 기록
- `app/api/auth/route.js` — 인증
- `middleware.js` — 암호 게이트
- `supabase/schema.sql` — DB 구조

각 파일 맨 위에도 동일한 FROZEN 표식이 있습니다.

## ✅ 개방 — Lovable이 다듬어도 되는 곳

- `app/page.jsx` 의 **표현 영역만**: 맨 아래 `<style jsx>` 블록, 마크업의 시각 구조·간격·문구.
  - **단, 같은 파일의 로직(useState 상태, `config` 생성, `발행()`의 `/api/generate` 호출, `다운로드()`, `verdict` 3색 판정)은 FROZEN입니다.** 파일 상단 주석에 분리선이 있습니다. 폼이 만드는 `config` 구조와 API 호출 방식은 절대 바꾸지 마세요 — 바뀌면 발행이 깨집니다.
- `app/login/page.jsx` 의 디자인 (로직 `/api/auth` 호출은 유지).

요약: **스타일·레이아웃·문구는 자유, 상태·config·API 호출·판정 로직은 동결.**

---

## 이 앱이 다루는 데이터의 경계 (중요)

이것은 **외부 테스트베드**입니다. **표준 계약 문구와 예시값만** 다룹니다. 실제 거래처명·요율·계약 정본·서명은 올리지 않습니다(그것은 추후 사내 폐쇄망 + 전담 개발자가 담당). 산출되는 .docx는 "예시 합본"이며 체결용 정본이 아닙니다. UI 문구에서 이 성격(예시·비체결·내부 검토용)을 흐리지 마세요.

## 환경변수 (Vercel · Supabase 연동 시)

- `SUPABASE_URL` — Supabase 프로젝트 URL
- `SUPABASE_SERVICE_KEY` — service_role 키 (서버 전용)
- `APP_PASSWORD` — 앱 접근 암호 (단일 게이트)

## Supabase 설정

1. `supabase/schema.sql` 을 SQL Editor에서 실행 (테이블 생성). **스키마는 수정하지 마세요.**
2. 표준 12조합 등재: `node supabase/seed.js` (환경변수 주입). 이게 돌아야 "검토 면제" 판정이 작동합니다.

## 런타임 주의 (이미 반영됨 — 되돌리지 마세요)

- `app/api/generate/route.js`, `app/api/auth/route.js` 는 `export const runtime = 'nodejs'` 입니다 (메이커가 Node 내장 zlib/crypto 사용). Edge로 바꾸지 마세요.
- `middleware.js` 는 Edge 런타임이라 Node 모듈을 쓰지 않습니다. crypto 등을 추가하지 마세요.
- `next.config.js` 의 `serverExternalPackages: ['docx']` 를 유지하세요.

---

## Lovable 채팅에 붙여넣을 지시문 (복사용)

> 이 프로젝트는 이미 완성되어 작동하는 Next.js + Supabase 앱이야. 네가 할 일은 두 가지뿐이야: (1) GitHub·Vercel·Supabase 배포 연동을 설정하는 것, (2) UI 디자인을 다듬는 것.
>
> 절대 규칙:
> - `lib/maker/` 전체, `lib/db.js`, `app/api/generate/route.js`, `app/api/auth/route.js`, `middleware.js`, `supabase/schema.sql` 은 한 글자도 수정하지 마. 이건 결정론 해시와 검증의 핵심이라 한 줄만 바뀌어도 전체가 깨져.
> - `app/page.jsx` 는 맨 아래 `<style jsx>` 블록과 마크업의 시각적 부분만 다듬어. 상태(useState), config 생성, `/api/generate` 호출, 3색 판정 로직은 절대 바꾸지 마. 파일 상단에 분리선 주석이 있어.
> - 위 동결 영역을 바꿔야 과제가 풀린다고 판단되면, 바꾸지 말고 멈춰서 나한테 먼저 물어봐. 임의로 고치지 마.
> - 디자인 톤은 지금의 차분한 법무 문서 톤을 유지해. 팔레트는 종이 #F4F1EA, 잉크블루 #1B3A52, 인주 #A8392B야. 모던하거나 화려하게 바꾸지 마.
> - 환경변수는 SUPABASE_URL, SUPABASE_SERVICE_KEY, APP_PASSWORD 세 개야.
>
> 먼저 README.md 와 이 LOVABLE.md 를 읽고, 무엇을 바꿀 계획인지 나한테 말한 다음에 진행해.
