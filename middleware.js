/* ============================================================
   ⛔ FROZEN — 수정 금지 (DO NOT EDIT)
   이 파일은 결정론적 해시·검증·데이터 경계의 핵심입니다.
   Lovable 등 AI 도구는 이 파일을 한 글자도 바꾸지 마세요.
   변경이 필요하다고 판단되면, 수정하지 말고 멈춰서 사용자에게 먼저 물어볼 것.
   (UI 디자인 작업은 app/page.jsx·app/login/page.jsx 의 "표현" 영역에서만)
   ============================================================ */

import { NextResponse } from 'next/server';

// 미들웨어는 Edge 런타임 — Node 모듈(crypto 등) 사용 불가.
// 쿠키 값을 APP_PASSWORD와 직접 비교(httpOnly + HTTPS 전제, MVP 수준).
export function middleware(req) {
  const { pathname } = req.nextUrl;
  if (pathname.startsWith('/login') || pathname.startsWith('/api/auth')) return NextResponse.next();

  const cookie = req.cookies.get('lgl_auth')?.value;
  if (cookie && cookie === process.env.APP_PASSWORD) return NextResponse.next();

  if (pathname.startsWith('/api/')) {
    return NextResponse.json({ ok: false, error: '인증 필요' }, { status: 401 });
  }
  const url = req.nextUrl.clone();
  url.pathname = '/login';
  return NextResponse.redirect(url);
}

export const config = { matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'] };
