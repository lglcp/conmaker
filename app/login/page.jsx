'use client';
/* login — 디자인 개방. 로직(/api/auth 호출)은 유지, 스타일·문구는 차분한 법무 톤으로 자유롭게. */
import { useState } from 'react';

export default function Login() {
  const [pw, setPw] = useState('');
  const [err, setErr] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setBusy(true); setErr(false);
    const r = await fetch('/api/auth', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: pw }),
    });
    setBusy(false);
    if (r.ok) location.href = '/'; else setErr(true);
  }

  return (
    <main style={{
      minHeight: '100vh', display: 'grid', placeItems: 'center',
      background: '#F4F1EA', fontFamily: 'system-ui, "Malgun Gothic", sans-serif', color: '#1B3A52',
    }}>
      <form onSubmit={submit} style={{
        background: '#fff', border: '1px solid #DBD4C7', borderRadius: 12,
        padding: 28, width: 320, boxShadow: '0 1px 0 #EFEAdf',
      }}>
        <div style={{ fontSize: 11, letterSpacing: '.18em', color: '#A8392B', fontWeight: 700, textTransform: 'uppercase' }}>
          표준계약 합본 발행
        </div>
        <h1 style={{ fontSize: 18, margin: '8px 0 4px' }}>접근 암호</h1>
        <p style={{ fontSize: 12.5, color: '#5C6B78', marginTop: 0 }}>
          내부 검토용 테스트베드입니다. 표준 문구와 예시값만 다룹니다.
        </p>
        <input
          type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoFocus
          placeholder="암호"
          style={{
            width: '100%', boxSizing: 'border-box', padding: '10px 12px', marginTop: 8,
            border: `1px solid ${err ? '#A8392B' : '#DBD4C7'}`, borderRadius: 8, fontSize: 14,
          }}
        />
        {err && <div style={{ color: '#A8392B', fontSize: 12, marginTop: 6 }}>암호가 맞지 않습니다.</div>}
        <button type="submit" disabled={busy} style={{
          width: '100%', marginTop: 12, padding: '10px 0', border: 0, borderRadius: 8,
          background: '#1B3A52', color: '#fff', fontSize: 14, fontWeight: 700, cursor: 'pointer',
        }}>{busy ? '확인 중…' : '들어가기'}</button>
      </form>
    </main>
  );
}
