'use client';
/* ============================================================
   page.jsx — 디자인 개방 + 로직 동결
   ✅ 개방(Lovable이 다듬어도 되는 곳): 맨 아래 <style jsx> 블록, 그리고
      마크업의 시각 구조·간격·문구.  → 차분한 법무 문서 톤을 유지할 것
      (현재 팔레트: 종이 #F4F1EA · 잉크블루 #1B3A52 · 인주 #A8392B).
   ⛔ 동결(수정 금지): 아래 컴포넌트 로직 — useState 상태, set(),
      config 생성, 발행()의 /api/generate 호출, 다운로드(), verdict(3색 판정).
      이 로직이 바뀌면 등재 대조가 무의미해집니다.
      바꿔야 한다고 판단되면 멈추고 사용자에게 먼저 물어볼 것.
   ============================================================ */
import { useState } from 'react';

const 유형목록 = ['운송기본', '구간셔틀', '터미널', '물류토탈', '물류고내', '상하차'];
const 라인목록 = ['택배', '계약물류'];
const 유형기본지급일 = { 운송기본: 30, 구간셔틀: 25, 터미널: 10, 물류토탈: 10, 물류고내: 10, 상하차: 10 };

export default function Publish() {
  const [s, setS] = useState({
    유형: '운송기본', 라인: '택배', 하도급: true, 지급일: 30,
    담보반환: 3, 미지급: 2, 연동: true, 근거: '', 합의서: false,
  });
  const [busy, setBusy] = useState(false);
  const [res, setRes] = useState(null);
  const set = (patch) => setS((p) => ({ ...p, ...patch }));

  function 유형선택(y) { set({ 유형: y, 지급일: 유형기본지급일[y] }); }

  async function 발행() {
    setBusy(true); setRes(null);
    const config = {
      유형: s.유형, 라인: s.라인,
      하도급: s.하도급, 비하도급_근거: s.근거,
      지급: { 지급일: '완료 후 ' + s.지급일 + '일', 지급일_완료후일수: s.하도급 ? s.지급일 : null },
      담보: { 반환개월: s.담보반환 },
      해지: { 미지급회분: s.미지급 },
      연동: { 적용: s.연동, 미연동합의서: s.합의서 ? '미연동 합의서 첨부' : '' },
    };
    try {
      const r = await fetch('/api/generate', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(config),
      });
      setRes(await r.json());
    } catch (e) {
      setRes({ ok: false, error: '발행 호출 실패' });
    }
    setBusy(false);
  }

  function 다운로드() {
    if (!res?.docx_base64) return;
    const bytes = Uint8Array.from(atob(res.docx_base64), (c) => c.charCodeAt(0));
    const blob = new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = res.파일명 || 'contract.docx'; a.click();
    URL.revokeObjectURL(url);
  }

  // 판정 카드
  let verdict = null;
  if (res) {
    if (!res.ok) {
      verdict = { cls: 'stop', mark: '발행 불가', title: '화이트리스트 위반', list: res.거부 || [res.error] };
    } else if (res.등재?.면제) {
      verdict = { cls: 'ok', mark: '검토 면제', title: `표준 등재 — ${res.등재.유형} · ${res.등재.라인}`, body: '표준 조항으로 조립되어 등재 대장과 일치합니다. 개별 법무검토를 면제합니다.' };
    } else {
      verdict = { cls: 'warn', mark: '검토 필요', title: '비표준 조합', body: '등재 대장에 없는 조합입니다. 준법 검토가 필요합니다.', list: res.경고 || [] };
    }
  }

  return (
    <main className="wrap">
      <header>
        <div className="kicker">표준계약 · 합본 발행 · 등재 검토면제 · MVP</div>
        <h1>조건을 고르고 발행하면, 서버 메이커가 합본 문서와 지문을 만듭니다</h1>
        <p className="lede">발행 버튼을 누르면 서버에서 합본(.docx)이 조립되고 본문 지문(SHA-256)이 계산됩니다. 지문이 등재 대장에 있으면 개별 법무검토를 면제하고, 허용 범위를 벗어나면 발행이 막히거나 검토가 필요합니다. 이 테스트베드에는 표준 문구와 예시값만 다룹니다 — 실제 거래 정본은 사내 폐쇄망에서 발행합니다.</p>
      </header>

      <div className="grid">
        {/* 조건 */}
        <section className="card">
          <h2>1 · 거래 조건</h2>

          <div className="field">
            <label>계약 유형</label>
            <div className="chips">
              {유형목록.map((y) => (
                <button key={y} className="chip" aria-pressed={y === s.유형} onClick={() => 유형선택(y)}>{y}</button>
              ))}
            </div>
          </div>

          <div className="field">
            <label>적용 라인 · 별첨</label>
            <div className="chips">
              {라인목록.map((l) => (
                <button key={l} className="chip" aria-pressed={l === s.라인} onClick={() => set({ 라인: l })}>{l}</button>
              ))}
            </div>
          </div>

          <div className="field">
            <label>거래 유형</label>
            <div className="toggle">
              <button aria-pressed={s.하도급} onClick={() => set({ 하도급: true })}>하도급</button>
              <button aria-pressed={!s.하도급} onClick={() => set({ 하도급: false })}>비하도급</button>
            </div>
            {!s.하도급 && (
              <div className="sub">
                <label style={{ fontSize: 12 }}>비하도급 판정 근거 <span className="hint">법정 기준</span></label>
                <input type="text" value={s.근거} onChange={(e) => set({ 근거: e.target.value })}
                  placeholder="예: 한진(상호출자제한 기업집단 소속·중소기업 아님)" />
              </div>
            )}
          </div>

          <div className="field">
            <label>지급일 <span className="hint">{s.하도급 ? '하도급: 60일 이내' : '범위 내'}</span></label>
            <div className="num">
              <input type="range" min="5" max="90" value={s.지급일} onChange={(e) => set({ 지급일: +e.target.value })} />
              <span className="val">{s.지급일}일</span><span className="grade">가변</span>
            </div>
          </div>

          <div className="field">
            <label>담보 반환기간 <span className="hint">6개월 이내 권장</span></label>
            <div className="num">
              <input type="range" min="0" max="12" value={s.담보반환} onChange={(e) => set({ 담보반환: +e.target.value })} />
              <span className="val">{s.담보반환}개월</span><span className="grade">가변</span>
            </div>
          </div>

          <div className="field">
            <label>수급인 해지 요건 <span className="hint">통상 2회분</span></label>
            <div className="num">
              <input type="range" min="1" max="6" value={s.미지급} onChange={(e) => set({ 미지급: +e.target.value })} />
              <span className="val">{s.미지급}회분</span><span className="grade">가변</span>
            </div>
          </div>

          <div className="field">
            <label>도급대금 연동</label>
            <div className="toggle">
              <button aria-pressed={s.연동} onClick={() => set({ 연동: true })}>적용</button>
              <button aria-pressed={!s.연동} className="warnstate" onClick={() => set({ 연동: false })}>미적용</button>
            </div>
            {!s.연동 && (
              <div className="sub">
                <label style={{ fontSize: 12 }}>
                  <input type="checkbox" checked={s.합의서} onChange={(e) => set({ 합의서: e.target.checked })} /> 공정위 양식 미연동 합의서 첨부
                </label>
              </div>
            )}
          </div>

          <button className="publish" onClick={발행} disabled={busy}>{busy ? '발행 중…' : '합본 발행'}</button>
          {/* 향후: 운영 별지(요율·SLA·보험금액) 입력 — 발행 폼에 흡수 예정 */}
        </section>

        {/* 결과 */}
        <section>
          {verdict ? (
            <div className={`verdict v-${verdict.cls}`}>
              <div className="vtitle"><span className="mark">{verdict.mark}</span> {verdict.title}</div>
              {verdict.body && <div className="vbody">{verdict.body}</div>}
              {verdict.list?.length > 0 && <ul>{verdict.list.map((x, i) => <li key={i}>{x}</li>)}</ul>}
            </div>
          ) : (
            <div className="verdict v-idle"><div className="vtitle">조건을 고르고 <b>합본 발행</b>을 누르세요</div></div>
          )}

          {res?.ok && (
            <>
              <div className="hashrow">
                <span className="hl">내용 지문 · SHA-256</span>
                <span className="hv">{(res.해시 || '').replace(/(.{16})(.{16})(.{16})(.{16})/, '$1 $2 $3 $4')}</span>
              </div>
              <div className="card">
                <h2>발행 결과</h2>
                <div className="meta"><span>문서 ID</span><b>{res.문서id}</b></div>
                <div className="meta"><span>거래 유형</span><b>{res.거래유형}</b></div>
                <div className="meta"><span>등재</span><b>{res.등재?.면제 ? '면제 대상' : '미등재(검토)'}</b></div>
                <button className="dl" onClick={다운로드}>합본 .docx 내려받기</button>
              </div>
            </>
          )}
        </section>
      </div>

      <p className="foot">지문은 메이커가 발행한 합본 문서(word/document.xml, 검인란 제외)의 실제 SHA-256입니다. 같은 조건은 언제나 같은 지문으로 재현됩니다(결정론). 등재 대장과 발행 이력은 데이터베이스에 기록됩니다.</p>

      {/* ✅ 표현 개방 영역 — 색·간격·타이포·레이아웃 자유. 차분한 법무 문서 톤 유지. */}
      <style jsx>{`
        .wrap{max-width:1060px; margin:0 auto; padding:22px 16px 60px;
          font-family:system-ui,-apple-system,"Malgun Gothic","맑은 고딕",sans-serif; color:#1B3A52;}
        :global(body){background:#F4F1EA;}
        header{border-bottom:2px solid #1B3A52; padding-bottom:16px; margin-bottom:22px;}
        .kicker{font-size:11px; letter-spacing:.18em; text-transform:uppercase; color:#A8392B; font-weight:700;}
        h1{font-size:22px; margin:6px 0 8px;}
        .lede{font-size:13.5px; color:#5C6B78; max-width:700px;}
        .grid{display:grid; grid-template-columns:1fr 1.25fr; gap:18px; align-items:start;}
        @media(max-width:760px){ .grid{grid-template-columns:1fr;} }
        .card{background:#fff; border:1px solid #DBD4C7; border-radius:12px; padding:16px;}
        .card h2{font-size:12px; letter-spacing:.04em; color:#5C6B78; margin:0 0 14px; font-weight:700; text-transform:uppercase;}
        .field{margin-bottom:15px;}
        .field>label{display:block; font-size:12.5px; font-weight:700; margin-bottom:7px;}
        .hint{font-weight:400; color:#5C6B78; font-size:11px; margin-left:6px;}
        .chips{display:flex; flex-wrap:wrap; gap:6px;}
        .chip{font-size:12.5px; padding:6px 11px; border:1px solid #DBD4C7; border-radius:999px; background:#fff; cursor:pointer; color:#5C6B78;}
        .chip[aria-pressed="true"]{background:#1B3A52; color:#fff; border-color:#1B3A52;}
        .toggle{display:flex; border:1px solid #DBD4C7; border-radius:9px; overflow:hidden; width:fit-content;}
        .toggle button{font-size:12.5px; padding:7px 14px; border:0; background:#fff; color:#5C6B78; cursor:pointer;}
        .toggle button[aria-pressed="true"]{background:#1B3A52; color:#fff;}
        .toggle button.warnstate[aria-pressed="true"]{background:#A8392B;}
        .num{display:flex; align-items:center; gap:10px;}
        .num input[type=range]{flex:1; accent-color:#1B3A52;}
        .num .val{font-family:ui-monospace,monospace; font-size:14px; min-width:54px; text-align:right; font-weight:700;}
        .num .grade{font-size:10.5px; color:#5C6B78; border:1px solid #DBD4C7; border-radius:5px; padding:1px 6px; background:#F4F1EA;}
        input[type=text]{width:100%; box-sizing:border-box; font-size:13px; padding:8px 10px; border:1px solid #DBD4C7; border-radius:8px; margin-top:4px;}
        .sub{margin-top:9px; padding-left:11px; border-left:2px solid #DBD4C7;}
        .publish, .dl{width:100%; margin-top:8px; padding:11px 0; border:0; border-radius:9px; background:#1B3A52; color:#fff; font-size:14px; font-weight:700; cursor:pointer;}
        .publish:disabled{opacity:.55; cursor:default;}
        .dl{margin-top:12px; background:#2C6A4A;}
        .verdict{border-radius:11px; padding:15px 16px; margin-bottom:15px; border:1px solid;}
        .verdict .vtitle{font-size:16px; font-weight:800; display:flex; align-items:center; gap:9px; flex-wrap:wrap;}
        .verdict .vbody{font-size:12.5px; margin-top:6px;}
        .verdict .mark{font-family:ui-monospace,monospace; font-size:11px; font-weight:700; border-radius:5px; padding:2px 7px; color:#fff;}
        .verdict ul{margin:8px 0 0; padding-left:18px;}
        .verdict li{font-size:12px; margin-bottom:3px;}
        .v-idle{background:#fff; border-color:#DBD4C7; color:#5C6B78;}
        .v-ok{background:#E7F1EA; border-color:#Bcd9c8; color:#2C6A4A;} .v-ok .mark{background:#2C6A4A;}
        .v-warn{background:#F6EEDD; border-color:#E4D2AC; color:#9C6B16;} .v-warn .mark{background:#9C6B16;}
        .v-stop{background:#F3E2DF; border-color:#E2BDB7; color:#A8392B;} .v-stop .mark{background:#A8392B;}
        .hashrow{display:flex; align-items:center; justify-content:space-between; gap:10px; background:#fff; border:1px solid #DBD4C7; border-radius:9px; padding:10px 13px; margin-bottom:15px;}
        .hashrow .hl{font-size:10.5px; letter-spacing:.05em; color:#5C6B78; text-transform:uppercase; font-weight:700;}
        .hashrow .hv{font-family:ui-monospace,monospace; font-size:12.5px; font-weight:700; word-break:break-all;}
        .meta{display:flex; justify-content:space-between; font-size:12.5px; padding:6px 0; border-bottom:1px solid #F0EBDF;}
        .meta span{color:#5C6B78;}
        .foot{margin-top:26px; padding-top:16px; border-top:1px solid #DBD4C7; font-size:11.5px; color:#5C6B78;}
      `}</style>
    </main>
  );
}
