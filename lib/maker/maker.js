/* ============================================================
   ⛔ FROZEN — 수정 금지 (DO NOT EDIT)
   이 파일은 결정론적 해시·검증·데이터 경계의 핵심입니다.
   Lovable 등 AI 도구는 이 파일을 한 글자도 바꾸지 마세요.
   변경이 필요하다고 판단되면, 수정하지 말고 멈춰서 사용자에게 먼저 물어볼 것.
   (UI 디자인 작업은 app/page.jsx·app/login/page.jsx 의 "표현" 영역에서만)
   ============================================================ */

// ===== 도급 메이커 v0.1 (Phase 1) =====
// 단일 소스(본문/부속서/별첨 빌더)에서 결정론적으로 합본을 조립하고 검인란(내용 해시)을 찍는다.
// 사용: node maker.js [config.json]
//   config = { "유형":"운송기본", "라인":"택배"|"계약물류"|"TLS", "문서ID":(선택), "발급일시":(선택) }
const { getBonmun, DOCSTYLES } = require('./build_doc.js');
const { buildAnnex } = require('./build_annex.js');
const { buildChimji } = require('./build_chimji.js');
const { Document, Packer, Paragraph, TextRun, AlignmentType, Table, TableRow, TableCell, WidthType, BorderStyle, ShadingType } = require('docx');
const fs = require('fs');

const FONT = '맑은 고딕';
const TOOLVER = '도급 메이커 v0.1';
const BASIS = '기본계약 본문 v0.6 · 부속서 6종 · 화물사고 처리 별첨 2종';
// 라인 → 적용 별첨 (택배=정형 처리지침 / 그 외=실손해 기준)
const LINE_TO_CHIMJI = { '택배':'택배', '계약물류':'계약물류', 'TLS':'계약물류' };
const CHIMJI_NAME = { '택배':'표준 화물사고 처리지침(택배)', '계약물류':'화물 손해 처리기준(계약물류)' };

// ── 인라인 변수 기본값 (config가 덮어쓴다) ──
const COMMON_DEFAULT = {
  "지급_정산기간":"매월(1일부터 말일까지)", "지급_청구기한_영업일":5, "지급_청구일":5, "지급_지급수단":"현금",
  "담보_측정개월":3, "담보_보증효력개월":3, "담보_반환개월":3,
  "연속성_계속개월":3, "연속성_인수인계일":30, "해지_미지급회분":2
};
// 지급일은 유형별 관행을 기본값으로
const TYPE_DEFAULT = {
  "운송기본":{ "지급_지급일":"익월 말일" },
  "구간셔틀":{ "지급_지급일":"매월 25일" },
  "터미널":{ "지급_지급일":"익월 10일" },
  "물류고내":{ "지급_지급일":"익월 10일" },
  "상하차":{ "지급_지급일":"익월 10일" },
  "물류토탈":{ "지급_지급일":"익월 10일" }
};
function pick(v, d){ return (v===undefined || v===null || v==="") ? d : v; }
function fmtDate(s){ const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s||"")); return m ? (+m[1])+"년 "+(+m[2])+"월 "+(+m[3])+"일" : String(s||""); }
function buildVals(cfg){
  cfg = cfg || {};
  const g=cfg.지급||{}, d=cfg.담보||{}, c=cfg.연속성||{}, h=cfg.해지||{}, t=cfg.기간||{};
  const base = Object.assign({}, COMMON_DEFAULT, TYPE_DEFAULT[cfg.유형] || {});
  const V = {
    "지급_정산기간": pick(g.정산기간, base.지급_정산기간),
    "지급_청구기한_영업일": pick(g.청구기한_영업일, base.지급_청구기한_영업일),
    "지급_지급일": pick(g.지급일, base.지급_지급일),
    "지급_지급수단": pick(g.지급수단, base.지급_지급수단),
    "지급_청구일": pick(g.청구일, base.지급_청구일),
    "담보_측정개월": pick(d.측정개월, base.담보_측정개월),
    "담보_보증효력개월": pick(d.보증효력개월, base.담보_보증효력개월),
    "담보_반환개월": pick(d.반환개월, base.담보_반환개월),
    "연속성_계속개월": pick(c.계속개월, base.연속성_계속개월),
    "연속성_인수인계일": pick(c.인수인계일, base.연속성_인수인계일),
    "해지_미지급회분": pick(h.미지급회분, base.해지_미지급회분),
    "기간_시작일": fmtDate(pick(t.시작일, "")),
    "기간_종료일": fmtDate(pick(t.종료일, "")),
    "시행일": fmtDate(pick(cfg.시행일, ""))
  };
  const 율 = g.지연이자율_퍼센트;
  V["지급_지연이자조항"] = (율===undefined || 율===null || 율==="")
    ? "상법에 따른 연 6퍼센트의 지연이자를 지급한다."
    : "연 "+율+"퍼센트의 지연이자를 지급한다. 지연이자율을 따로 정하지 아니한 경우에는 상법에 따른 연 6퍼센트로 한다.";
  return V;
}

// ── 화이트리스트 검증: 거부(합본 미생성) / 경고(검인란 기록) ──
function validate(cfg){
  cfg = cfg || {};
  const 거부=[], 경고=[];
  const 하도급 = cfg.하도급 !== false;           // 기본값 하도급(보수적)
  const g=cfg.지급||{}, d=cfg.담보||{}, h=cfg.해지||{}, y=cfg.연동||{};
  const num = v => (v===undefined||v===null||v==="") ? null : Number(v);

  // 게이트 1 — 지급일 60일 상한 (하도급법 제13조, 하도급 거래)
  const 완료후 = num(g.지급일_완료후일수);
  if(하도급 && 완료후!=null && 완료후>60)
    거부.push("지급일 완료후 "+완료후+"일 — 하도급 거래는 목적물 수령일부터 60일을 초과할 수 없습니다(하도급법 제13조). 60일 이내로 수정하세요.");

  // 게이트 2 — 비하도급 객관 판정 (별표1 제외의 근거)
  if(cfg.하도급===false && !((cfg.비하도급_근거||"").trim()))
    거부.push("비하도급으로 별표1을 제외하려면 법정 기준(기업집단 소속·중소기업 여부·연간매출액 비교 등) 판정 근거가 필요합니다. 근거가 없으면 하도급(별표1 적용)이 기본입니다.");

  // 게이트 3 — 미연동 합의서 강제 (하도급법 제3조 탈법 방지)
  if(y.적용===false && !((y.미연동합의서||"").trim()))
    거부.push("연동을 미적용하려면 공정거래위원회 양식의 미연동 합의서가 필요합니다. 합의서 없이 미연동으로 둘 수 없습니다.");

  // 게이트 4 — 담보 반환기간 과장기 (부당특약, 제11조제2항제9호)
  const 반환 = num(d.반환개월);
  if(반환!=null && 반환>6)
    경고.push("담보 반환기간 "+반환+"개월 — 과장기는 담보 반환 지연(부당특약, 제11조제2항제9호) 소지가 있어 점검이 필요합니다.");

  // 게이트 5 — 미지급 회분 (수급인 해지권, 제26조제5항)
  const 회분 = num(h.미지급회분);
  if(회분!=null && 회분>3)
    경고.push("미지급 "+회분+"회분 — 수급인의 해지권이 과도하게 늦춰지지 않는지 점검이 필요합니다(제26조제5항).");

  return { 거부, 경고, 하도급 };
}

const PAGE = { page: { size:{ width:11906, height:16838 }, margin:{ top:1440, right:1440, bottom:1440, left:1440 } } };
const sep = (t)=> new Paragraph({ pageBreakBefore:true, spacing:{after:160}, alignment:AlignmentType.CENTER, children:[new TextRun({text:t, bold:true, size:26, color:'1F3864', font:FONT})] });

// 본문 + 부속서(유형) + 별첨(라인) 조립. 호출마다 부속서·별첨은 새 객체로 생성된다.
function bodyParagraphs(유형, chimjiKey, values, 하도급){
  const bon = getBonmun(values, {하도급:하도급});  // 본문(공통)
  const ann = buildAnnex(유형, values);   // 유형별 부속서
  const chi = buildChimji(chimjiKey);   // 라인별 화물사고 별첨
  return [ ...bon, sep('유형별 부속서 — '+유형), ...ann, sep('별첨 — 화물사고 처리'), ...chi ];
}
function renderBuffer(children){
  return Packer.toBuffer(new Document({ styles:DOCSTYLES, sections:[{ properties:PAGE, children }] }));
}
// 내용 해시: 본문 렌더의 word/document.xml에 대한 SHA-256
// Node 내장(zlib)만으로 docx(zip)에서 추출 — 외부 패키지·파이썬 불요(Vercel·폐쇄망 동일)
const crypto = require('crypto');
const zlib = require('zlib');
function extractDocXml(buf){
  let eocd = -1;
  for(let i = buf.length - 22; i >= 0; i--){ if(buf.readUInt32LE(i) === 0x06054b50){ eocd = i; break; } }
  const cdOff = buf.readUInt32LE(eocd + 16), cdCnt = buf.readUInt16LE(eocd + 10);
  let p = cdOff;
  for(let n = 0; n < cdCnt; n++){
    const method = buf.readUInt16LE(p + 10), compSize = buf.readUInt32LE(p + 20);
    const nameLen = buf.readUInt16LE(p + 28), extraLen = buf.readUInt16LE(p + 30), commLen = buf.readUInt16LE(p + 32);
    const localOff = buf.readUInt32LE(p + 42);
    const name = buf.slice(p + 46, p + 46 + nameLen).toString('utf8');
    if(name === 'word/document.xml'){
      const lNameLen = buf.readUInt16LE(localOff + 26), lExtraLen = buf.readUInt16LE(localOff + 28);
      const ds = localOff + 30 + lNameLen + lExtraLen;
      const comp = buf.slice(ds, ds + compSize);
      return method === 0 ? comp : zlib.inflateRawSync(comp);
    }
    p += 46 + nameLen + extraLen + commLen;
  }
  throw new Error('word/document.xml 없음');
}
function hashDocxXml(buf){
  return crypto.createHash('sha256').update(extractDocXml(buf)).digest('hex');
}

// ----- 검인 표지 -----
const bd = { style: BorderStyle.SINGLE, size: 4, color: "999999" };
const cb = { top:bd, bottom:bd, left:bd, right:bd };
function kcell(text, w, {head=false}={}){
  return new TableCell({ width:{size:w,type:WidthType.DXA}, borders:cb,
    shading: head?{type:ShadingType.CLEAR,color:'auto',fill:'1F3864'}:undefined,
    children:[new Paragraph({spacing:{after:0}, children:[new TextRun({text, size:18, bold:head, color:head?'FFFFFF':'000000', font:FONT})]})] });
}
function krow(k,v){ return new TableRow({children:[ kcell(k,3000,{head:true}), kcell(v,7790) ]}); }
function stampParagraphs(m){
  const S=[];
  S.push(new Paragraph({alignment:AlignmentType.CENTER, spacing:{after:60}, children:[new TextRun({text:'도급계약서 (합본)', bold:true, size:32, font:FONT})]}));
  S.push(new Paragraph({alignment:AlignmentType.CENTER, spacing:{after:220}, children:[new TextRun({text:`${m.유형} · ${m.라인}`, size:22, color:'555555', font:FONT})]}));
  S.push(new Table({ width:{size:10790,type:WidthType.DXA}, rows:[
    krow('도구 버전', TOOLVER),
    krow('구성 기준', BASIS),
    krow('계약 유형', m.유형),
    krow('거래 유형', m.하도급 ? '하도급 (별표1 적용)' : '비하도급 (별표1 미적용 · 별표2 임의조정)'),
    krow('적용 라인 · 별첨', `${m.라인} → 「${CHIMJI_NAME[m.chimjiKey]}」`),
    krow('문서 ID', m.docId),
    krow('내용 해시 (SHA-256)', `${m.hash16}   (전체 ${m.hash.slice(0,24)}…)`),
    krow('발급 일시', m.issued),
  ]}));
  if(m.경고 && m.경고.length){
    S.push(new Paragraph({spacing:{before:150,after:40}, children:[new TextRun({text:'[검토 필요 사항]', bold:true, size:18, color:'9B2C20', font:FONT})]}));
    m.경고.forEach(function(w){ S.push(new Paragraph({spacing:{after:30}, indent:{left:200,hanging:200}, children:[new TextRun({text:'· '+w, size:16, color:'9B2C20', font:FONT})]})); });
  }
  S.push(new Paragraph({spacing:{before:180}, children:[new TextRun({text:'※ 내용 해시는 본문·부속서·별첨 본문(이 검인란 제외)에 대한 SHA-256 값으로, 동일 입력에서 동일하게 재현됩니다. 합본은 기본계약 제4조제4항에 따라 일체로 적용됩니다.', size:16, italic:true, color:'666666', font:FONT})]}));
  return S;
}

function run(cfg){
  const 유형 = cfg.유형, 라인 = cfg.라인;
  const chimjiKey = LINE_TO_CHIMJI[라인];
  if(!유형) throw new Error('유형 누락');
  if(!chimjiKey) throw new Error('알 수 없는 라인: '+라인+' (택배|계약물류|TLS)');

  const v = validate(cfg);
  if(v.거부.length) throw new Error("합본 생성 거부 — 화이트리스트 위반:\n" + v.거부.map(function(x){return "  · "+x;}).join("\n"));
  const values = buildVals(cfg);
  const bodyForHash = bodyParagraphs(유형, chimjiKey, values, v.하도급);
  return renderBuffer(bodyForHash).then(bodyBuf=>{
    const hash = hashDocxXml(bodyBuf);
    const hash16 = hash.slice(0,16).toUpperCase();
    const issued = cfg.발급일시 || new Date().toISOString().slice(0,19).replace('T',' ');
    const docId = cfg.문서ID || `LGL-도급-${유형}-${라인}-${v.하도급?'하도급':'비하도급'}-${issued.slice(0,10).replace(/-/g,'')}`;
    const bodyForDoc = bodyParagraphs(유형, chimjiKey, values, v.하도급); // 최종 문서용 새 인스턴스
    const full = [ ...stampParagraphs({유형,라인,chimjiKey,docId,hash,hash16,issued,하도급:v.하도급,경고:v.경고}), ...bodyForDoc ];
    return renderBuffer(full).then(finalBuf=>{
      const outName = `합본_${유형}_${라인}_${docId}.docx`;
      fs.writeFileSync(outName, finalBuf);
      const audit = { 도구버전:TOOLVER, 기준:BASIS, 유형, 라인, 적용_별첨:chimjiKey, 문서ID:docId,
        내용해시_SHA256:hash, 내용해시_short16:hash16, 발급일시:issued, 출력파일:outName, 하도급:v.하도급, 거래유형:(v.하도급?'하도급':'비하도급'), 경고:v.경고, 적용값:values };
      const auditName = outName.replace(/\.docx$/,'_검인.json');
      fs.writeFileSync(auditName, JSON.stringify(audit,null,2));
      console.log('WROTE', outName, finalBuf.length, 'bytes');
      console.log('HASH', hash16, '| ID', docId);
      return audit;
    });
  });
}

if (require.main === module) {
  const cfgPath = process.argv[2] || 'maker_config.json';
  const cfg = JSON.parse(fs.readFileSync(cfgPath,'utf8'));
  run(cfg).catch(e=>{ console.error('ERR:', e.message); process.exit(1); });
}
// API용: 파일을 쓰지 않고 Buffer·해시·판정을 반환 (서버리스/웹앱)
function generate(cfg){
  const 유형 = cfg.유형, 라인 = cfg.라인, chimjiKey = LINE_TO_CHIMJI[라인];
  if(!유형) return Promise.resolve({ ok:false, 거부:['유형 누락'] });
  if(!chimjiKey) return Promise.resolve({ ok:false, 거부:['알 수 없는 라인: '+라인] });
  const v = validate(cfg);
  if(v.거부.length) return Promise.resolve({ ok:false, 거부:v.거부, 경고:v.경고 });
  const values = buildVals(cfg);
  const bodyForHash = bodyParagraphs(유형, chimjiKey, values, v.하도급);
  return renderBuffer(bodyForHash).then(bodyBuf=>{
    const hash = hashDocxXml(bodyBuf), hash16 = hash.slice(0,16).toUpperCase();
    const issued = cfg.발급일시 || new Date().toISOString().slice(0,19).replace('T',' ');
    const docId = cfg.문서ID || `LGL-도급-${유형}-${라인}-${v.하도급?'하도급':'비하도급'}-${issued.slice(0,10).replace(/-/g,'')}`;
    const bodyForDoc = bodyParagraphs(유형, chimjiKey, values, v.하도급);
    const full = [ ...stampParagraphs({유형,라인,chimjiKey,docId,hash,hash16,issued,하도급:v.하도급,경고:v.경고}), ...bodyForDoc ];
    return renderBuffer(full).then(finalBuf=>({
      ok:true, buffer:finalBuf, hash, hash16, docId,
      거래유형: v.하도급?'하도급':'비하도급', 하도급:v.하도급, 경고:v.경고,
      파일명:`합본_${유형}_${라인}_${docId}.docx`, 적용값:values
    }));
  });
}

module.exports = { run, generate, validate, bodyParagraphs, renderBuffer, hashDocxXml, LINE_TO_CHIMJI };
