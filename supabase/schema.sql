-- ============================================================
--  ⛔ FROZEN — 수정 금지 (DO NOT EDIT)
--  등재·이력 구조. Lovable 등 AI 도구는 변경하지 마세요.
--  변경이 필요하면 멈추고 사용자에게 먼저 물어볼 것.
-- ============================================================

-- ============================================================
--  도급 표준계약 MVP — Supabase(Postgres) 스키마
--  Supabase 대시보드 > SQL Editor 에 붙여넣고 실행하세요.
--  주의: 이 테스트베드에는 표준 문구와 예시값만. 실제 거래처·요율·정본은 올리지 않습니다.
-- ============================================================

-- 1) 등재 대장 — 개별 법무검토 면제 대상 (메이커가 발행한 합본의 본문 해시)
create table if not exists registry (
  id          bigint generated always as identity primary key,
  유형         text not null,
  라인         text not null,
  거래유형      text not null,
  조건         jsonb not null,                 -- 표준 조건 스냅샷(지급일·담보·미지급·연동 등)
  내용해시      text not null unique,           -- 메이커 발행 docx 본문(word/document.xml) SHA-256
  등재일       timestamptz not null default now(),
  비고         text
);

-- 2) 발행 이력 — 누가 무엇을 발행했고, 등재(면제)에 해당했는지
create table if not exists contracts (
  id          bigint generated always as identity primary key,
  문서id       text not null,
  유형         text,
  라인         text,
  거래유형      text,
  내용해시      text not null,
  config      jsonb not null,
  등재일치      boolean not null default false,  -- true면 표준 등재 → 검토 면제
  발급일시      timestamptz not null default now()
);

-- 3) 의견 — 조항별 코멘트 (의견 모드. 회람 단계의 03 리뷰등록부를 디지털 대체)
create table if not exists comments (
  id          bigint generated always as identity primary key,
  조항         text,
  의견         text not null,
  작성자        text,
  작성일       timestamptz not null default now()
);

-- 4) 조항 해설 — 취지·근거·주의 (학습 모드. 가이드라인을 웹으로)
create table if not exists clause_docs (
  조항         text primary key,
  취지         text,
  근거         text,
  주의         text
);

-- 5) 조항 마스터 — 등급·허용범위·하도급근거·부당특약 (현재는 메이커 빌더가 문구 권위.
--    이 테이블은 향후 '문구 자체를 DB로' 옮길 자리. 지금은 메타·등급 관리용)
create table if not exists clauses (
  조           text primary key,
  제목         text,
  등급         text,                            -- 고정 / 가변 / 선택
  허용범위      text,
  하도급근거     text,
  부당특약      text
);

-- 인덱스
create index if not exists idx_contracts_해시 on contracts(내용해시);
create index if not exists idx_comments_조항 on comments(조항);

-- ※ MVP 단순화: 행 수준 보안(RLS) 대신 앱 단의 암호 게이트로 보호하고,
--   서버(API Route)는 service_role 키로 접근합니다. 정식 전환 시 RLS·인증 설계를 별도 트랙으로.
