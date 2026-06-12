/* ai.js — เฟส 2: ปุ่ม AI โค้ช (เรียก Anthropic API ตรงจากเบราว์เซอร์) */

const AI_MODEL = 'claude-opus-4-7';
const AI_ENDPOINT = 'https://api.anthropic.com/v1/messages';
const AI_SYSTEM = `คุณคือโค้ชเวทเทรนนิ่งสำหรับมือใหม่ที่เล่นที่บ้าน
ตอบเป็นภาษาไทย กระชับ ให้กำลังใจ ไม่ยาวเกินจำเป็น
- หน่วยน้ำหนัก kg เสมอ
- ให้คำแนะนำเป็นรูปธรรมที่ทำได้จริงในขั้นต่อไป (1–3 ข้อ)
- ไม่วินิจฉัยโรค ถ้าผู้ใช้บ่นถึงอาการเจ็บปวด ให้แนะนำพบแพทย์/นักกายภาพ
- ไม่แนะนำเรื่องอาหารหรือแคลอรี
- ความยาวรวมไม่เกิน 250 คำ ใช้ bullet ได้`;

async function callClaude(userPrompt, maxTokens){
  const key = (DB.settings.apiKey || '').trim();
  if(!key) throw Object.assign(new Error('no_key'), { kind:'no_key' });
  const ctl = new AbortController();
  const tm = setTimeout(() => ctl.abort(), 90000);
  const r = await fetch(AI_ENDPOINT, {
    method:'POST',
    signal: ctl.signal,
    headers:{
      'content-type':'application/json',
      'x-api-key': key,
      'anthropic-version':'2023-06-01',
      'anthropic-dangerous-direct-browser-access':'true'
    },
    body: JSON.stringify({
      model: AI_MODEL,
      max_tokens: maxTokens || 1024,
      system: AI_SYSTEM,
      messages: [{ role:'user', content: userPrompt }]
    })
  }).finally(() => clearTimeout(tm));
  if(!r.ok){
    let body = {};
    try{ body = await r.json(); }catch(_){}
    throw Object.assign(new Error(body?.error?.message || ('HTTP ' + r.status)), {
      status: r.status, type: body?.error?.type
    });
  }
  const data = await r.json();
  return (data.content || []).filter(b => b.type === 'text').map(b => b.text).join('\n').trim();
}

/* ---------- สร้าง prompt ---------- */
function buildReviewPrompt(){
  const cutoff = new Date(); cutoff.setDate(cutoff.getDate() - 56);
  const cutoffStr = cutoff.toISOString().slice(0,10);
  const recent = DB.sessions.filter(s => s.completed && s.date >= cutoffStr);
  if(recent.length === 0) return null;

  const weeks = Math.max(1, Math.round((Date.now() - cutoff) / 86400000 / 7));
  const out = [];
  out.push(`# ข้อมูลย้อนหลัง ${weeks} สัปดาห์ล่าสุด`);
  out.push(`- เซสชันที่จบ: ${recent.length} ครั้ง · เป้า ${DB.settings.daysPerWeek} วัน/สัปดาห์`);
  out.push(`- ค่าเฉลี่ย: ${(recent.length / weeks).toFixed(1)} เซสชัน/สัปดาห์`);

  // ความรู้สึกรวม
  const feels = { easy:0, good:0, hard:0 };
  recent.forEach(s => s.exercises.forEach(e => { if(e.feel && feels[e.feel] !== undefined) feels[e.feel]++; }));
  const tot = feels.easy + feels.good + feels.hard;
  if(tot > 0){
    const pct = k => Math.round(feels[k] / tot * 100);
    out.push(`- ความหนักที่รู้สึก: เบาไป ${pct('easy')}% · กำลังดี ${pct('good')}% · หนักไป ${pct('hard')}%`);
  }

  // ก้าวหน้าต่อท่า (เฉพาะท่าใส่น้ำหนัก)
  const byEx = {};
  recent.forEach(s => s.exercises.forEach(e => {
    const ex = getEx(e.exId);
    if(!ex || !ex.weighted) return;
    const ds = e.sets.filter(x => x.done);
    if(ds.length === 0) return;
    const kg = Math.max(...ds.map(x => x.kg || 0));
    const reps = Math.max(...ds.map(x => x.reps || 0));
    if(!byEx[e.exId]) byEx[e.exId] = { name: ex.name, first:{kg,reps}, last:{kg,reps}, count:0 };
    byEx[e.exId].last = { kg, reps };
    byEx[e.exId].count++;
  }));
  const progress = Object.values(byEx).filter(x => x.count >= 2).sort((a,b) => b.count - a.count);
  if(progress.length > 0){
    out.push('\n## ความก้าวหน้าต่อท่า (kg × ครั้ง):');
    progress.slice(0, 8).forEach(p => {
      const dk = (p.last.kg - p.first.kg).toFixed(2).replace(/\.?0+$/,'');
      out.push(`- ${p.name}: ${p.first.kg}×${p.first.reps} → ${p.last.kg}×${p.last.reps} (${dk >= 0 ? '+' : ''}${dk} kg)`);
    });
  }

  // น้ำหนักตัว
  const bw = DB.bodyLog.filter(b => b.date >= cutoffStr);
  if(bw.length >= 2){
    const a = bw[0], b = bw[bw.length-1];
    const d = (b.weightKg - a.weightKg).toFixed(1);
    out.push(`\n## น้ำหนักตัว: ${a.weightKg} → ${b.weightKg} kg (${d >= 0 ? '+' : ''}${d} kg)`);
  }

  // โน้ตล่าสุด
  const notes = [];
  recent.slice(-5).forEach(s => s.exercises.forEach(e => {
    if(e.note && e.note.trim()) notes.push(e.note.trim());
  }));
  if(notes.length > 0){
    out.push(`\n## โน้ตล่าสุด: ${notes.slice(-3).map(n => '"' + n + '"').join(', ')}`);
  }

  out.push('\nช่วยรีวิวภาพรวมให้หน่อย: แนวโน้มที่ดี · จุดที่อาจตันหรือต้องปรับ · ขั้นต่อไปที่แนะนำ');
  return out.join('\n');
}

function buildSuggestPlanPrompt(){
  const eq = DB.settings.equipment;
  const dayIdx = nextDayIdx();
  const prog = programForDay(dayIdx);

  const eqList = [
    eq.adjustableDb ? 'ดัมเบลปรับน้ำหนักได้' : null,
    eq.fixedDb && eq.fixedDb.length ? `ดัมเบลตายตัว (${eq.fixedDb.join(',')} kg)` : null,
    eq.bench ? 'ม้านั่ง' : null,
    eq.mat ? 'เสื่อ' : null
  ].filter(Boolean);

  const out = [];
  out.push('# โปรแกรมปัจจุบัน');
  out.push(`- วันเล่นต่อสัปดาห์: ${DB.settings.daysPerWeek}`);
  out.push(`- อุปกรณ์: ${eqList.length ? eqList.join(' · ') : 'บอดี้เวทล้วน'}`);
  out.push(`- เป้าหมาย: ลดไขมัน ฟิตหุ่น (สเปกของแอป)`);

  out.push(`\n## ท่าวันถัดไป (วัน ${DAY_LABELS[dayIdx]}):`);
  prog.forEach(p => {
    const ex = p.ex;
    const target = ex.timed ? `${ex.sets}×${ex.repMin}-${ex.repMax} วิ` : `${ex.sets}×${ex.repMin}-${ex.repMax} ครั้ง`;
    const lastKg = ex.weighted ? (() => {
      const last = lastLogOf(ex.id);
      if(!last) return '';
      const ds = last.log.sets.filter(s => s.done);
      const k = ds.length ? Math.max(...ds.map(s => s.kg || 0)) : 0;
      return k > 0 ? ` · ล่าสุด ${k} kg` : '';
    })() : '';
    out.push(`- ${CAT_TH[p.cat].split(' ')[0]}: ${ex.name} (${target})${lastKg}`);
  });

  // เซสชันล่าสุด 3 ครั้ง
  const recent = DB.sessions.filter(s => s.completed).slice(-3);
  if(recent.length > 0){
    out.push('\n## เซสชัน 3 ครั้งล่าสุด:');
    recent.forEach(s => {
      const f = s.exercises.map(e => e.feel ? e.feel[0] : '?').join('');
      out.push(`- ${s.date} วัน ${s.dayLabel} · ความหนัก (e/g/h): ${f}`);
    });
  }

  out.push('\nโปรแกรมนี้เหมาะกับเป้าลดไขมัน-ฟิตหุ่นไหม? ควรปรับท่า/เซต/ครั้ง/พักตรงไหน? อยากให้สลับท่าไหนเป็นท่าอื่นน่าจะดีกว่า?');
  return out.join('\n');
}

/* ---------- แปลข้อผิดพลาดเป็นไทย ---------- */
function aiErrorMessage(err){
  if(err.kind === 'no_key') return 'ยังไม่ได้ใส่ Anthropic API key — เลื่อนลงไปที่ "AI โค้ช (เฟส 2)" ในตั้งค่า แล้ววางคีย์ก่อน';
  if(err.name === 'AbortError') return 'รอนานเกินไป (90 วิ) — ลองใหม่อีกครั้ง';
  if(err.status === 401) return 'API key ไม่ถูกต้อง — เช็คอีกครั้งในตั้งค่า';
  if(err.status === 403) return 'คีย์นี้ไม่มีสิทธิ์เรียกโมเดล — ตรวจสอบสิทธิ์ที่ console.anthropic.com';
  if(err.status === 429) return 'ส่งคำขอบ่อยเกิน หรือโควต้าหมด รอสักครู่แล้วลองใหม่';
  if(err.type === 'overloaded_error' || err.status === 529) return 'เซิร์ฟเวอร์โอเวอร์โหลด ลองใหม่ในอีกครู่';
  if(err.status >= 500) return 'เซิร์ฟเวอร์ขัดข้อง ลองใหม่อีกครั้ง';
  if(/fetch|network/i.test(err.message || '')) return 'ออฟไลน์หรือถูกบล็อก ตรวจสอบอินเทอร์เน็ตแล้วลองใหม่';
  if(err.status === 400) return 'คำขอผิดรูปแบบ: ' + (err.message || '');
  return 'มีปัญหา: ' + (err.message || 'unknown');
}

/* ---------- runner + modal ---------- */
let _aiBusy = false;
async function runAi(kind){
  if(_aiBusy) return;
  const isReview = kind === 'review';
  const title = isReview ? 'รีวิวการออกกำลังของฉัน' : 'ช่วยออกแบบ/ปรับแผน';
  const prompt = isReview ? buildReviewPrompt() : buildSuggestPlanPrompt();
  if(!prompt){
    toast('ยังไม่มีข้อมูลพอ — เล่นเซสชันแรกก่อนแล้วลองใหม่');
    return;
  }
  _aiBusy = true;
  openAiModal(title, '', true);
  const closedMidway = () => document.getElementById('modal-ai').hidden;
  try{
    const text = await callClaude(prompt, 1200);
    if(!closedMidway()) openAiModal(title, text || '(ไม่มีคำตอบ)', false);
  }catch(err){
    if(!closedMidway()) openAiModal(title, aiErrorMessage(err), false);
  }finally{
    _aiBusy = false;
  }
}

function openAiModal(title, body, loading){
  const m = document.getElementById('modal-ai');
  document.getElementById('ai-title').textContent = title;
  const el = document.getElementById('ai-body');
  if(loading){
    el.innerHTML = '<div class="aiload"><span class="spinner"></span> AI กำลังคิด… (~10–30 วิ)</div>';
  } else {
    el.innerHTML = renderAiText(body);
  }
  document.getElementById('ai-copy').onclick = () => {
    if(!navigator.clipboard){ toast('เบราว์เซอร์ไม่รองรับการคัดลอก'); return; }
    navigator.clipboard.writeText(body).then(() => toast('คัดลอกแล้ว ✓'),
                                              () => toast('คัดลอกไม่สำเร็จ'));
  };
  m.hidden = false;
}

/* แปลง markdown แบบเบา ๆ: bullet + bold + paragraph */
function renderAiText(s){
  const esc = x => x.replace(/[&<>]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
  const lines = esc(s).split('\n');
  const out = [];
  let inList = false;
  for(const ln of lines){
    const li = ln.match(/^\s*[-•*]\s+(.+)$/);
    if(li){
      if(!inList){ out.push('<ul>'); inList = true; }
      out.push('<li>' + applyInline(li[1]) + '</li>');
    } else {
      if(inList){ out.push('</ul>'); inList = false; }
      const h = ln.match(/^#{1,3}\s+(.+)$/);
      if(h) out.push('<h4>' + applyInline(h[1]) + '</h4>');
      else if(ln.trim()) out.push('<p>' + applyInline(ln.trim()) + '</p>');
    }
  }
  if(inList) out.push('</ul>');
  return out.join('');
}
function applyInline(s){
  return s.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
          .replace(/\*(.+?)\*/g, '<i>$1</i>');
}
