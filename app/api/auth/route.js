/* ============================================================
   ⛔ FROZEN — 수정 금지 (DO NOT EDIT)
   이 파일은 결정론적 해시·검증·데이터 경계의 핵심입니다.
   Lovable 등 AI 도구는 이 파일을 한 글자도 바꾸지 마세요.
   변경이 필요하다고 판단되면, 수정하지 말고 멈춰서 사용자에게 먼저 물어볼 것.
   (UI 디자인 작업은 app/page.jsx·app/login/page.jsx 의 "표현" 영역에서만)
   ============================================================ */

import { NextResponse } from 'next/server';

export const runtime = 'nodejs';

export async function POST(req) {
  const { password } = await req.json().catch(() => ({}));
  if (password && password === process.env.APP_PASSWORD) {
    const res = NextResponse.json({ ok: true });
    res.cookies.set('lgl_auth', password, {
      httpOnly: true, sameSite: 'lax', path: '/', maxAge: 60 * 60 * 8,
    });
    return res;
  }
  return NextResponse.json({ ok: false }, { status: 401 });
}
