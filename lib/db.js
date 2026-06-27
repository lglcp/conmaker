/* ============================================================
   ⛔ FROZEN — 수정 금지 (DO NOT EDIT)
   이 파일은 결정론적 해시·검증·데이터 경계의 핵심입니다.
   Lovable 등 AI 도구는 이 파일을 한 글자도 바꾸지 마세요.
   변경이 필요하다고 판단되면, 수정하지 말고 멈춰서 사용자에게 먼저 물어볼 것.
   (UI 디자인 작업은 app/page.jsx·app/login/page.jsx 의 "표현" 영역에서만)
   ============================================================ */

/* ============================================================
   데이터 접근 — 단일 경계 (이식 지점)
   외부 MVP는 Supabase, 정식은 사내 폐쇄망 Postgres.
   백엔드를 바꿀 때 이 파일 하나만 교체하면 나머지 코드는 그대로입니다.
   ============================================================ */
const { createClient } = require('@supabase/supabase-js');

let _client = null;
function db() {
  if (!_client) {
    const url = process.env.SUPABASE_URL;
    const key = process.env.SUPABASE_SERVICE_KEY;
    if (!url || !key) throw new Error('SUPABASE_URL / SUPABASE_SERVICE_KEY 환경변수가 필요합니다.');
    _client = createClient(url, key, { auth: { persistSession: false } });
  }
  return _client;
}

// 등재 대조 — 해시가 등재 대장에 있으면 면제 대상
async function 등재대조(내용해시) {
  const { data, error } = await db()
    .from('registry').select('유형,라인,거래유형,등재일').eq('내용해시', 내용해시).maybeSingle();
  if (error) throw error;
  return data; // null이면 미등재
}

// 등재 추가 (seed·관리용)
async function 등재추가(rec) {
  const { error } = await db().from('registry').upsert(rec, { onConflict: '내용해시' });
  if (error) throw error;
}

// 발행 이력 기록
async function 발행기록(rec) {
  const { error } = await db().from('contracts').insert(rec);
  if (error) throw error;
}

// 등재 목록 (대장 표시)
async function 등재목록() {
  const { data, error } = await db().from('registry').select('*').order('등재일');
  if (error) throw error;
  return data || [];
}

module.exports = { 등재대조, 등재추가, 발행기록, 등재목록 };
