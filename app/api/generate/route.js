/* ============================================================
   ⛔ FROZEN — 수정 금지 (DO NOT EDIT)
   이 파일은 결정론적 해시·검증·데이터 경계의 핵심입니다.
   Lovable 등 AI 도구는 이 파일을 한 글자도 바꾸지 마세요.
   변경이 필요하다고 판단되면, 수정하지 말고 멈춰서 사용자에게 먼저 물어볼 것.
   (UI 디자인 작업은 app/page.jsx·app/login/page.jsx 의 "표현" 영역에서만)
   ============================================================ */

import { NextResponse } from 'next/server';
import maker from '../../../lib/maker/maker.js';
import * as dbm from '../../../lib/db.js';

// 메이커는 Node 내장(zlib/crypto)을 쓰므로 Node 런타임
export const runtime = 'nodejs';

export async function POST(req) {
  let cfg;
  try { cfg = await req.json(); }
  catch { return NextResponse.json({ ok: false, error: '잘못된 요청' }, { status: 400 }); }

  const r = await maker.generate(cfg);
  if (!r.ok) {
    return NextResponse.json({ ok: false, 거부: r.거부 || [], 경고: r.경고 || [] });
  }

  let 등재 = null;
  try { 등재 = await dbm.등재대조(r.hash); } catch (e) { /* DB 미설정도 발행은 진행 */ }

  try {
    await dbm.발행기록({
      문서id: r.docId, 유형: cfg.유형, 라인: cfg.라인, 거래유형: r.거래유형,
      내용해시: r.hash, config: cfg, 등재일치: !!등재,
    });
  } catch (e) { /* 기록 실패가 발행을 막지 않음 */ }

  return NextResponse.json({
    ok: true,
    해시: r.hash, 해시16: r.hash16, 문서id: r.docId, 거래유형: r.거래유형,
    경고: r.경고 || [],
    등재: 등재 ? { 면제: true, 유형: 등재.유형, 라인: 등재.라인, 거래유형: 등재.거래유형 } : { 면제: false },
    파일명: r.파일명,
    docx_base64: r.buffer.toString('base64'),
  });
}
