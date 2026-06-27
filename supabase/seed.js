/* ============================================================
   등재 시드 — 표준 12조합(유형×라인, 하도급, 유형별 관행 지급일·담보3·미지급2·연동)을
   메이커로 발행해 본문 해시를 registry(등재 대장)에 올립니다. 최초 1회 실행.

   실행:  SUPABASE_URL=... SUPABASE_SERVICE_KEY=... node supabase/seed.js
          (또는 .env.local 로드 후)
   ============================================================ */
const maker = require('../lib/maker/maker.js');
const dbm = require('../lib/db.js');

const 유형목록 = ['운송기본', '구간셔틀', '터미널', '물류토탈', '물류고내', '상하차'];
const 라인목록 = ['택배', '계약물류'];
const 유형기본지급일 = { 운송기본: 30, 구간셔틀: 25, 터미널: 10, 물류토탈: 10, 물류고내: 10, 상하차: 10 };

(async () => {
  let n = 0;
  for (const 유형 of 유형목록) {
    for (const 라인 of 라인목록) {
      const 지급일 = 유형기본지급일[유형];
      const cfg = {
        유형, 라인, 하도급: true, 비하도급_근거: '',
        지급: { 지급일: '완료 후 ' + 지급일 + '일', 지급일_완료후일수: 지급일 },
        담보: { 반환개월: 3 }, 해지: { 미지급회분: 2 },
        연동: { 적용: true, 미연동합의서: '' },
      };
      const r = await maker.generate(cfg);
      if (!r.ok) { console.log('  skip', 유형, 라인, r.거부); continue; }
      await dbm.등재추가({
        유형, 라인, 거래유형: r.거래유형,
        조건: { 지급일, 담보반환: 3, 미지급: 2, 연동: true, 하도급: true },
        내용해시: r.hash, 비고: '표준 조건 자동 등재',
      });
      console.log('  등재', 유형.padEnd(5), 라인, r.hash16);
      n++;
    }
  }
  console.log('완료 — 등재', n, '/ 12 건');
})().catch((e) => { console.error(e); process.exit(1); });
