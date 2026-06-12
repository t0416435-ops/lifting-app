/* app.js — ตรรกะหลักของแอป */

const $ = sel => document.querySelector(sel);
const FEELS = ['easy','good','hard'];
const FEEL_TH = { easy:'เบาไป', good:'กำลังดี', hard:'หนักไป' };

let active = null; // เซสชันที่กำลังเล่น (draft)

/* ---------- helpers ---------- */
function toast(msg){
  const t = $('#toast');
  t.textContent = msg; t.hidden = false;
  clearTimeout(t._tm);
  t._tm = setTimeout(() => t.hidden = true, 2600);
}
function todayStr(){ return new Date().toISOString().slice(0,10); }
function mondayOf(d){
  const x = new Date(d); const day = (x.getDay() + 6) % 7;
  x.setDate(x.getDate() - day); return x.toISOString().slice(0,10);
}
function sessionsThisWeek(){
  const mon = mondayOf(new Date());
  return DB.sessions.filter(s => s.completed && s.date >= mon).length;
}
function applyTheme(){
  document.documentElement.setAttribute('data-theme', DB.settings.theme);
}

/* ---------- navigation ---------- */
document.querySelectorAll('#tabbar .tab').forEach(b => b.onclick = () => {
  document.querySelectorAll('#tabbar .tab').forEach(x => x.classList.toggle('active', x === b));
  document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
  $('#view-' + b.dataset.view).classList.add('active');
  render(b.dataset.view);
  window.scrollTo(0, 0);
});

function pagehead(title, sub){
  return `<header class="pagehead"><h1>${title}</h1>${sub ? `<span class="sub2">${sub}</span>` : ''}</header>`;
}
function todayTH(){
  return new Date().toLocaleDateString('th-TH', { weekday:'short', day:'numeric', month:'short' });
}

function render(view){
  if(view === 'today') renderToday();
  if(view === 'library') renderLibrary();
  if(view === 'stats') renderStats();
  if(view === 'settings') renderSettings();
}

/* ================= TODAY ================= */
function renderToday(){
  const v = $('#view-today');
  if(!DB.settings.onboarded){ v.innerHTML = ''; openOnboarding(); return; }
  if(active){ renderSession(v); return; }

  const dayIdx = nextDayIdx();
  const prog = programForDay(dayIdx);
  const wk = sessionsThisWeek(), goal = DB.settings.daysPerWeek;

  const suggs = prog.map(p => suggestionFor(p.ex)).filter(Boolean);
  const bannerHTML = suggs.map(s => `
    <div class="banner ${s.type === 'up' ? 'up' : ''}">
      <div class="bicon">${s.type === 'up' ? '🔥' : s.type === 'down' ? '🧘' : '💡'}</div>
      <div><b>${s.type === 'up' ? 'ถึงเวลาขยับ!' : s.type === 'down' ? 'พักเครื่องนิดนึง' : 'ตัวเลขเริ่มนิ่ง'}</b><p>${s.text}</p></div>
    </div>`).join('');

  v.innerHTML = `
    ${pagehead('วันนี้', todayTH())}
    <div class="hero">
      <div class="eyebrow">โปรแกรมวันนี้ · Full-body</div>
      <div class="big-day">วัน ${DAY_LABELS[dayIdx]}</div>
      <p class="sub2">${prog.length} ท่า · ~30-40 นาที · เป้า ${goal} วัน/สัปดาห์</p>
      <div class="streakrow">
        <span class="chip">สัปดาห์นี้ ${wk}/${goal} วัน</span>
        <span class="chip">รวม ${DB.sessions.filter(s=>s.completed).length} เซสชัน</span>
      </div>
      ${bannerHTML}
      <div class="btnrow"><button class="btn primary full" id="start-session">เริ่มออกกำลังวันนี้</button></div>
    </div>
    <div class="section-label">ท่าของวันนี้ (กดสลับท่าได้)</div>
    ${prog.map((p,i) => previewCard(p,i,dayIdx)).join('')}`;

  $('#start-session').onclick = () => startSession(dayIdx);
  prog.forEach((p,i) => {
    $('#sw-' + i).onclick = e => { e.stopPropagation(); openSwap(dayIdx, p.cat, p.ex.id); };
    $('#pv-' + i).onclick = () => openExDetail(p.ex.id);
  });
}

function previewCard(p, i){
  const ex = p.ex;
  const target = ex.timed ? `${ex.sets}×${ex.repMin}-${ex.repMax} วิ` : `${ex.sets}×${ex.repMin}-${ex.repMax} ครั้ง`;
  return `<div class="card excard" id="pv-${i}">
    <div class="exhead">
      <div class="thumb">${muscleSVG(ex.primary, ex.secondary)}</div>
      <div class="t"><div class="nm">${ex.name}</div><div class="cat">${CAT_TH[ex.cat]} · ${target}</div></div>
      <button class="swapbtn" id="sw-${i}">สลับท่า</button>
    </div>
  </div>`;
}

/* ---------- เริ่ม/เล่นเซสชัน ---------- */
function startSession(dayIdx){
  const prog = programForDay(dayIdx);
  active = {
    date: todayStr(), dayIdx, dayLabel: DAY_LABELS[dayIdx], completed: false,
    exercises: prog.map(p => {
      const pre = prefillFor(p.ex);
      return { exId: p.ex.id, cat: p.cat, feel: 'good', note: '',
        sets: Array.from({length: p.ex.sets}, () => ({ kg: pre.kg, reps: pre.reps, done: false })) };
    })
  };
  DB.draft = active; save();
  renderToday();
}

function renderSession(v){
  v.innerHTML = `
    ${pagehead('วันนี้', todayTH())}
    <div class="hero">
      <div class="eyebrow">กำลังเล่น · วัน ${active.dayLabel}</div>
      <div class="big-day mono">${doneSetCount()}/${totalSetCount()} เซ็ต</div>
      <div class="progress"><i id="sess-prog" style="width:${totalSetCount() ? Math.round(doneSetCount()/totalSetCount()*100) : 0}%"></i></div>
      <p class="sub2" style="margin-top:8px">จดทุกเซ็ต แล้วเลื่อนแถบบอกความหนักท้ายแต่ละท่า</p>
    </div>
    <div id="session-list"></div>
    <div class="btnrow">
      <button class="btn danger" id="cancel-session">ยกเลิก</button>
      <button class="btn primary grow" id="finish-session">จบเซสชัน ✓</button>
    </div>`;
  const list = $('#session-list');
  active.exercises.forEach((log, ei) => list.insertAdjacentHTML('beforeend', sessionCard(log, ei)));
  active.exercises.forEach((log, ei) => bindSessionCard(log, ei));
  $('#finish-session').onclick = finishSession;
  $('#cancel-session').onclick = () => {
    if(confirm('ยกเลิกเซสชันนี้? ข้อมูลที่จดวันนี้จะหายไป')){ active = null; delete DB.draft; save(); renderToday(); }
  };
}

function doneSetCount(){ return active.exercises.reduce((a,e) => a + e.sets.filter(s => s.done).length, 0); }
function totalSetCount(){ return active.exercises.reduce((a,e) => a + e.sets.length, 0); }

function sessionCard(log, ei){
  const ex = getEx(log.exId);
  const last = lastLogOf(ex.id);
  const prev = last ? last.log.sets.filter(s => s.done) : [];
  const prevTxt = prev.length
    ? (ex.timed ? `ครั้งก่อน: <b>${Math.max(...prev.map(s=>s.reps))} วิ</b>`
                : `ครั้งก่อน: <b>${Math.max(...prev.map(s=>s.kg))} kg × ${Math.max(...prev.map(s=>s.reps))}</b> — ลองแซงให้ได้`)
    : 'ครั้งแรกของท่านี้ เริ่มเบาๆ เน้นฟอร์ม';
  const rows = log.sets.map((s, si) => ex.timed ? timedRow(ex, s, ei, si) : setRow(ex, s, ei, si)).join('');
  return `<div class="card excard" id="exc-${ei}">
    <div class="exhead">
      <div class="thumb" data-det="${ex.id}">${muscleSVG(ex.primary, ex.secondary)}</div>
      <div class="t"><div class="nm">${ex.name}</div><div class="cat">${CAT_TH[ex.cat]} · เป้า ${ex.repMin}-${ex.repMax} ${ex.timed?'วิ':'ครั้ง'}</div></div>
      <button class="swapbtn" data-info="${ex.id}">วิธีทำ</button>
    </div>
    <div class="exbody">
      <p class="prevhint">${prevTxt}</p>
      ${rows}
      <div class="diffslider">
        <input type="range" class="ds-range" min="0" max="2" step="1" value="${FEELS.indexOf(log.feel)}" data-ei="${ei}" aria-label="ความหนักของท่านี้">
        <div class="ds-labels"><span>เบาไป</span><span>กำลังดี</span><span>หนักไป</span></div>
      </div>
      <input class="notein" placeholder="โน้ตสั้นๆ (ไม่บังคับ) เช่น เข่าตึง ฟอร์มดีขึ้น" value="${log.note || ''}" data-note="${ei}">
    </div>
  </div>`;
}

function setRow(ex, s, ei, si){
  const ctl = (f, val, unit, mode, step, lbl) => `<div class="ctlgrp"><span class="unit">${unit}</span>
    <div class="numctl">
      <button data-k="-1" data-ei="${ei}" data-si="${si}" data-f="${f}" aria-label="ลด${lbl}">−</button>
      <input type="number" inputmode="${mode}" step="${step}" value="${val}" data-ei="${ei}" data-si="${si}" data-f="${f}">
      <button data-k="1" data-ei="${ei}" data-si="${si}" data-f="${f}" aria-label="เพิ่ม${lbl}">+</button>
    </div></div>`;
  return `<div class="setrow ${s.done?'done':''}" id="sr-${ei}-${si}">
    <div class="n">${si+1}</div>
    ${ex.weighted ? ctl('kg', s.kg, 'kg', 'decimal', '0.25', 'น้ำหนัก') : ''}
    ${ctl('reps', s.reps, 'ครั้ง', 'numeric', '1', 'จำนวนครั้ง')}
    <button class="donebtn" data-done="${ei}-${si}" aria-label="เสร็จเซ็ตนี้">✓</button>
  </div>`;
}

function timedRow(ex, s, ei, si){
  return `<div class="timedrow" id="sr-${ei}-${si}">
    <div class="n ${s.done?'':''}" style="width:26px;height:26px;border-radius:8px;display:grid;place-items:center;
      background:${s.done?'var(--good)':'var(--border)'};color:${s.done?'var(--on-primary)':'var(--text-2)'};
      font-family:'Space Grotesk';font-weight:700;font-size:13px">${si+1}</div>
    <div class="tdisp mono" id="td-${ei}-${si}">${s.done ? fmtSec(s.reps) : '0:00'}</div>
    <span class="unit" style="font-size:11.5px;color:var(--muted)">เป้า ${s.reps>0&&!s.done?'':''}${ex.repMin}-${ex.repMax} วิ</span>
    <button id="tb-${ei}-${si}" style="margin-left:auto">${s.done?'ทำใหม่':'เริ่มจับเวลา'}</button>
  </div>`;
}
function fmtSec(t){ return Math.floor(t/60) + ':' + String(t%60).padStart(2,'0'); }

function bindSessionCard(log, ei){
  const card = $('#exc-' + ei);
  const ex = getEx(log.exId);

  // ปุ่ม +/- และ input
  card.querySelectorAll('.numctl button').forEach(b => b.onclick = () => {
    const { ei, si, f, k } = b.dataset;
    const s = active.exercises[ei].sets[si];
    const step = f === 'kg' ? (DB.settings.equipment.adjustableDb ? 1.25 : 0.5) : 1;
    s[f] = Math.max(0, Math.round((s[f] + step * k) * 100) / 100);
    card.querySelector(`input[data-ei="${ei}"][data-si="${si}"][data-f="${f}"]`).value = s[f];
    persistDraft();
  });
  card.querySelectorAll('.numctl input').forEach(inp => inp.onchange = () => {
    const { ei, si, f } = inp.dataset;
    active.exercises[ei].sets[si][f] = Math.max(0, parseFloat(inp.value) || 0);
    persistDraft();
  });

  // เช็กเสร็จเซ็ต → เด้งกล่องพัก (กดเริ่มเอง)
  card.querySelectorAll('[data-done]').forEach(b => b.onclick = () => {
    const [e, s] = b.dataset.done.split('-').map(Number);
    const set = active.exercises[e].sets[s];
    set.done = !set.done;
    $(`#sr-${e}-${s}`).classList.toggle('done', set.done);
    persistDraft();
    updateSessionHeader();
    if(set.done && ex.cat !== 'cardio') RestTimer.open();
  });

  // ท่าจับเวลา
  log.sets.forEach((s, si) => {
    const btn = card.querySelector(`#tb-${ei}-${si}`);
    if(!btn) return;
    makeStopwatch(card.querySelector(`#td-${ei}-${si}`), btn, sec => {
      s.reps = sec; s.done = sec > 0;
      persistDraft(); updateSessionHeader();
      if(s.done && ex.cat !== 'cardio') RestTimer.open();
    });
  });

  // slider ความหนัก
  const slider = card.querySelector('.ds-range');
  const paintSlider = () => {
    const i = +slider.value;
    const cs = getComputedStyle(document.documentElement);
    const c = cs.getPropertyValue(['--easy','--good','--hard'][i]).trim();
    slider.style.setProperty('--thumbc', c);
    card.querySelectorAll('.ds-labels span').forEach((sp,j) => sp.style.color = j === i ? c : '');
  };
  slider.oninput = () => { active.exercises[ei].feel = FEELS[+slider.value]; paintSlider(); persistDraft(); };
  paintSlider();

  // โน้ต
  card.querySelector('[data-note]').onchange = e => { log.note = e.target.value; persistDraft(); };

  // รายละเอียดท่า
  card.querySelector('[data-info]').onclick = () => openExDetail(ex.id);
  card.querySelector('[data-det]').onclick = () => openExDetail(ex.id);
}

function persistDraft(){ DB.draft = active; save(); }
function updateSessionHeader(){
  const el = document.querySelector('#view-today .big-day');
  if(el) el.textContent = `${doneSetCount()}/${totalSetCount()} เซ็ต`;
  const bar = document.querySelector('#sess-prog');
  if(bar) bar.style.width = (totalSetCount() ? Math.round(doneSetCount()/totalSetCount()*100) : 0) + '%';
}

function finishSession(){
  if(doneSetCount() === 0){ toast('ยังไม่ได้เช็กเซ็ตไหนเลยนะ'); return; }
  // เช็กสถิติใหม่ (PR) ก่อนบันทึก
  const prs = [];
  active.exercises.forEach(log => {
    const ex = getEx(log.exId);
    if(!ex.weighted) return;
    const cur = Math.max(0, ...log.sets.filter(s => s.done).map(s => s.kg));
    let best = 0;
    DB.sessions.forEach(ss => ss.exercises.forEach(e => {
      if(e.exId === log.exId) best = Math.max(best, ...e.sets.filter(s => s.done).map(s => s.kg));
    }));
    if(cur > best && best > 0) prs.push(`${ex.name} ${cur} kg`);
  });
  active.completed = true;
  DB.sessions.push(active);
  delete DB.draft;
  active = null;
  save();
  renderToday();
  toast(prs.length ? `🎉 สถิติใหม่! ${prs.join(' · ')}` : 'บันทึกเซสชันแล้ว เก่งมาก! ✓');
}

/* ---------- สลับท่า ---------- */
function openSwap(dayIdx, cat, curId){
  const pool = poolFor(cat, DB.settings.equipment);
  $('#swap-sub').textContent = 'ท่าอื่นในหมวด ' + CAT_TH[cat] + ' ที่ใช้อุปกรณ์ของคุณได้';
  $('#swap-list').innerHTML = pool.map(e => `
    <button class="swapitem ${e.id===curId?'cur':''}" data-pick="${e.id}">
      ${muscleSVG(e.primary, e.secondary)}
      <div><div class="nm">${e.name}</div>
      <div class="eq">${e.equip.length ? e.equip.map(t=>EQUIP_TH[t]).join(' + ') : 'ไม่ใช้อุปกรณ์'}</div></div>
    </button>`).join('');
  $('#swap-list').querySelectorAll('[data-pick]').forEach(b => b.onclick = () => {
    DB.programOverrides[dayIdx + '-' + cat] = b.dataset.pick;
    save();
    $('#modal-swap').hidden = true;
    renderToday();
    toast('สลับท่าแล้ว จะจำไว้สำหรับวัน ' + DAY_LABELS[dayIdx]);
  });
  $('#modal-swap').hidden = false;
}

/* ---------- รายละเอียดท่า ---------- */
function openExDetail(id){
  const ex = getEx(id);
  $('#ex-detail').innerHTML = `
    <div class="exdet">
      <h3>${ex.name} <span style="font-weight:400;color:var(--muted);font-size:13px">${ex.th}</span></h3>
      <p class="sub2">${CAT_TH[ex.cat]} · ${ex.equip.length ? ex.equip.map(t=>EQUIP_TH[t]).join(' + ') : 'ไม่ใช้อุปกรณ์'}</p>
      <div style="margin-top:12px">${muscleSVG(ex.primary, ex.secondary)}</div>
      <div class="legend">
        <span><i style="background:var(--primary)"></i>กล้ามหลัก: ${ex.primary.map(m=>MUSCLE_TH[m]||'ทั้งตัว').join(', ')}</span>
        ${ex.secondary.length?`<span><i style="background:var(--primary);opacity:.35"></i>กล้ามรอง: ${ex.secondary.map(m=>MUSCLE_TH[m]).join(', ')}</span>`:''}
      </div>
      <div class="section-label">เล่นแล้วได้อะไร</div>
      <p style="font-size:14px">${ex.benefit}</p>
      <div class="section-label">วิธีทำ</div>
      <ol>${ex.steps.map(s=>`<li>${s}</li>`).join('')}</ol>
      <div class="section-label">ฟอร์มที่ผิดบ่อย / ข้อควรระวัง</div>
      <div class="warnbox"><ul>${ex.warns.map(w=>`<li>${w}</li>`).join('')}</ul></div>
      <div class="btnrow"><button class="btn ghost full" data-close>ปิด</button></div>
    </div>`;
  $('#modal-ex').hidden = false;
}

/* ================= LIBRARY ================= */
let libCat = 'all', libQ = '';
function renderLibrary(){
  const v = $('#view-library');
  v.innerHTML = `
    ${pagehead('คลังท่า', EXERCISES.length + ' ท่า · ท่าจาง = ขาดอุปกรณ์')}
    <div class="searchbar"><input id="lib-q" type="search" placeholder="ค้นหาท่า (ไทย/อังกฤษ)…" value="${libQ}"></div>
    <div class="catchips" id="lib-cats">
      <button data-c="all" class="${libCat==='all'?'on':''}">ทั้งหมด</button>
      ${CAT_ORDER.map(c=>`<button data-c="${c}" class="${libCat===c?'on':''}">${CAT_TH[c].split(' ')[0]}</button>`).join('')}
    </div>
    <div class="libgrid" id="lib-grid"></div>`;
  $('#lib-q').oninput = e => { libQ = e.target.value; paintLib(); };
  v.querySelectorAll('#lib-cats button').forEach(b => b.onclick = () => {
    libCat = b.dataset.c;
    v.querySelectorAll('#lib-cats button').forEach(x => x.classList.toggle('on', x === b));
    paintLib();
  });
  paintLib();
}
function paintLib(){
  const eq = DB.settings.equipment;
  const q = libQ.trim().toLowerCase();
  const list = EXERCISES.filter(e =>
    (libCat === 'all' || e.cat === libCat) &&
    (!q || e.name.toLowerCase().includes(q) || (e.th || '').includes(libQ.trim())));
  $('#lib-grid').innerHTML = list.map(e => `
    <button class="libcard ${equipOK(e,eq)?'':'unavail'}" data-ex="${e.id}">
      ${muscleSVG(e.primary, e.secondary)}
      <div class="nm">${e.name}</div>
      <div class="cat">${CAT_TH[e.cat].split(' ')[0]}${equipOK(e,eq)?'':' · ขาดอุปกรณ์'}</div>
    </button>`).join('');
  $('#lib-grid').querySelectorAll('[data-ex]').forEach(b => b.onclick = () => openExDetail(b.dataset.ex));
}

/* ================= STATS ================= */
let statExId = null;
function renderStats(){
  const v = $('#view-stats');
  const total = DB.sessions.filter(s => s.completed).length;
  const wk = sessionsThisWeek();
  const weighted = EXERCISES.filter(e => e.weighted && historyOf(e.id,1).length);
  if(!statExId && weighted.length) statExId = weighted[0].id;

  const hasKey = !!(DB.settings.apiKey || '').trim();
  const hasData = DB.sessions.some(s => s.completed);
  v.innerHTML = `
    ${pagehead('สถิติ', total + ' เซสชันสะสม')}
    <div class="statgrid">
      <div class="statbox"><div class="v mono">${wk}/${DB.settings.daysPerWeek}</div><div class="l">สัปดาห์นี้ (วัน)</div></div>
      <div class="statbox"><div class="v mono">${total}</div><div class="l">เซสชันทั้งหมด</div></div>
    </div>

    <div class="section-label">AI โค้ช</div>
    <div class="aicard">
      ${hasKey ? `
        <p class="sub2" style="margin-bottom:12px">${hasData ? 'ให้ AI ช่วยรีวิวความก้าวหน้าและปรับแผน' : 'เล่นเซสชันแรกก่อน แล้วลองกดดูนะ'}</p>
        <div class="aibuttons">
          <button class="btn ghost" id="ai-review" ${hasData?'':'disabled'}>📊 รีวิวการออกกำลัง</button>
          <button class="btn ghost" id="ai-suggest">🎯 ช่วยออกแบบ/ปรับแผน</button>
        </div>
        <p class="sub2" style="margin-top:10px;font-size:11.5px">ใช้ ${AI_MODEL} · ค่าใช้จ่ายตามใบเรียกเก็บของบัญชี Anthropic ของคุณ</p>
      ` : `
        <div class="ainokey">ใส่ Anthropic API key ของคุณในแท็บ <b>ตั้งค่า</b> เพื่อปลดล็อกปุ่ม AI 2 ปุ่ม</div>
      `}
    </div>

    <div class="section-label">น้ำหนักตัว (kg)</div>
    <div class="card">
      <div class="chartwrap">${lineChart(DB.bodyLog.map(b => b.weightKg))}</div>
      <div class="bw-add">
        <input id="bw-in" type="number" inputmode="decimal" step="0.1" placeholder="เช่น 72.5">
        <button class="btn primary" id="bw-add">บันทึกวันนี้</button>
      </div>
      <p class="sub2" style="margin-top:8px">แนะนำชั่งสัปดาห์ละ 1-2 ครั้ง ตอนเช้าเวลาเดิม</p>
    </div>

    <div class="section-label">น้ำหนักที่ยกได้ (kg สูงสุดต่อเซสชัน)</div>
    <div class="card">
      ${weighted.length ? `
        <select class="exsel" id="stat-ex">${weighted.map(e=>`<option value="${e.id}" ${e.id===statExId?'selected':''}>${e.name}</option>`).join('')}</select>
        <div class="chartwrap" id="ex-chart">${exChart(statExId)}</div>`
      : `<p class="sub2">ยังไม่มีข้อมูล — เล่นเซสชันแรกก่อนแล้วกราฟจะขึ้นที่นี่</p>`}
    </div>`;

  $('#bw-add').onclick = () => {
    const w = parseFloat($('#bw-in').value);
    if(!w){ toast('ใส่น้ำหนักก่อนนะ'); return; }
    DB.bodyLog.push({ date: todayStr(), weightKg: w });
    save(); renderStats(); toast('บันทึกน้ำหนักตัวแล้ว ✓');
  };
  const sel = $('#stat-ex');
  if(sel) sel.onchange = () => { statExId = sel.value; $('#ex-chart').innerHTML = exChart(statExId); };
  const r = $('#ai-review'); if(r) r.onclick = () => runAi('review');
  const sg = $('#ai-suggest'); if(sg) sg.onclick = () => runAi('suggest');
}

function exChart(exId){
  const pts = [];
  DB.sessions.forEach(s => s.exercises.forEach(e => {
    if(e.exId === exId){
      const m = Math.max(0, ...e.sets.filter(x => x.done).map(x => x.kg));
      if(m > 0) pts.push(m);
    }
  }));
  return lineChart(pts);
}

function lineChart(vals){
  if(vals.length === 0) return `<p class="sub2">ยังไม่มีข้อมูล</p>`;
  if(vals.length === 1) vals = [vals[0], vals[0]];
  const W = 320, H = 120, P = 14;
  const min = Math.min(...vals), max = Math.max(...vals), span = (max - min) || 1;
  const pts = vals.map((v,i) => [P + i*(W-2*P)/(vals.length-1), H-P - (v-min)/span*(H-2*P)]);
  const line = pts.map(p => p.join(',')).join(' ');
  const last = pts[pts.length-1];
  return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">
    <polyline points="${line}" fill="none" stroke="var(--primary)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="${last[0]}" cy="${last[1]}" r="4" fill="var(--primary)"/>
    <text x="${last[0]-6}" y="${last[1]-9}" font-size="11" fill="var(--text-2)" font-family="Space Grotesk" text-anchor="end">${vals[vals.length-1]}</text>
    <text x="${P}" y="${H-2}" font-size="9" fill="var(--muted)" font-family="Space Grotesk">${min}</text>
  </svg>`;
}

/* ================= SETTINGS ================= */
function renderSettings(){
  const v = $('#view-settings');
  const st = DB.settings, eq = st.equipment;
  v.innerHTML = `
    ${pagehead('ตั้งค่า', 'โปรแกรม · อุปกรณ์ · ข้อมูล')}
    <div class="section-label" style="margin-top:0">โปรแกรม</div>
    <div class="card setlist">
      <div class="row"><label>วันเล่น/สัปดาห์</label>
        <div class="seg" id="seg-days">${[2,3,4].map(d=>`<button data-d="${d}" class="${st.daysPerWeek===d?'on':''}">${d}</button>`).join('')}</div></div>
      <div class="row"><label>เวลาพักเริ่มต้น<div class="hint">ปรับเฉพาะครั้งได้ตอนเด้งกล่องพัก</div></label>
        <div class="seg" id="seg-rest">${[30,45,60,90].map(s=>`<button data-s="${s}" class="${st.restDefaultSec===s?'on':''}">${s}วิ</button>`).join('')}</div></div>
      <div class="row"><label>ธีมมืด</label>
        <label class="switch"><input type="checkbox" id="sw-theme" ${st.theme==='dark'?'checked':''}><span class="sl"></span></label></div>
    </div>

    <div class="section-label">อุปกรณ์ของฉัน (แก้ได้ตลอด — โปรแกรมปรับตามทันที)</div>
    <div class="card setlist">
      <div class="row"><label>ดัมเบลปรับน้ำหนักได้</label>
        <label class="switch"><input type="checkbox" id="eq-adb" ${eq.adjustableDb?'checked':''}><span class="sl"></span></label></div>
      <div class="row"><label>ดัมเบลตายตัว<div class="hint">ใส่น้ำหนักคั่นด้วย , เช่น 5,7.5,10</div></label>
        <input class="fixedin" id="eq-fdb" value="${(eq.fixedDb||[]).join(',')}" placeholder="ไม่มี"></div>
      <div class="row"><label>ม้านั่ง</label>
        <label class="switch"><input type="checkbox" id="eq-bench" ${eq.bench?'checked':''}><span class="sl"></span></label></div>
      <div class="row"><label>เสื่อ</label>
        <label class="switch"><input type="checkbox" id="eq-mat" ${eq.mat?'checked':''}><span class="sl"></span></label></div>
    </div>

    <div class="section-label">ข้อมูล</div>
    <div class="card setlist">
      <div class="row"><label>สำรองข้อมูล<div class="hint">เซฟไฟล์เก็บไว้กัน Safari เคลียร์ข้อมูล</div></label>
        <button class="btn ghost" id="btn-export">Export</button></div>
      <div class="row"><label>กู้คืนข้อมูล</label>
        <button class="btn ghost" id="btn-import">Import</button>
        <input type="file" id="file-import" accept=".json" hidden></div>
      <div class="row"><label style="color:var(--danger)">ล้างข้อมูลทั้งหมด</label>
        <button class="btn danger" id="btn-reset">ล้าง</button></div>
    </div>

    <div class="section-label">AI โค้ช (เฟส 2)</div>
    <div class="card setlist">
      <div class="row"><label>Anthropic API Key<div class="hint">เก็บในเครื่องนี้เท่านั้น · ปุ่ม AI จะมาในเฟส 2</div></label>
        <input class="fixedin" id="set-key" type="password" value="${st.apiKey||''}" placeholder="sk-ant-…"></div>
    </div>`;

  v.querySelectorAll('#seg-days button').forEach(b => b.onclick = () => {
    st.daysPerWeek = +b.dataset.d; save(); renderSettings(); toast('ตั้งเป้า ' + st.daysPerWeek + ' วัน/สัปดาห์');
  });
  v.querySelectorAll('#seg-rest button').forEach(b => b.onclick = () => {
    st.restDefaultSec = +b.dataset.s; save(); renderSettings();
  });
  $('#sw-theme').onchange = e => { st.theme = e.target.checked ? 'dark' : 'light'; save(); applyTheme(); };
  $('#eq-adb').onchange = e => { eq.adjustableDb = e.target.checked; save(); toast('อัปเดตอุปกรณ์ — โปรแกรมปรับตามแล้ว'); };
  $('#eq-fdb').onchange = e => {
    eq.fixedDb = e.target.value.split(',').map(x => parseFloat(x)).filter(x => x > 0);
    save(); toast('อัปเดตอุปกรณ์ — โปรแกรมปรับตามแล้ว');
  };
  $('#eq-bench').onchange = e => { eq.bench = e.target.checked; save(); toast('อัปเดตอุปกรณ์ — โปรแกรมปรับตามแล้ว'); };
  $('#eq-mat').onchange = e => { eq.mat = e.target.checked; save(); toast('อัปเดตอุปกรณ์ — โปรแกรมปรับตามแล้ว'); };
  $('#set-key').onchange = e => { st.apiKey = e.target.value.trim(); save(); };
  $('#btn-export').onclick = exportData;
  $('#btn-import').onclick = () => $('#file-import').click();
  $('#file-import').onchange = e => {
    if(e.target.files[0]) importData(e.target.files[0], ok => {
      toast(ok ? 'กู้คืนข้อมูลแล้ว ✓' : 'ไฟล์ไม่ถูกต้อง');
      if(ok){ applyTheme(); renderSettings(); }
    });
  };
  $('#btn-reset').onclick = () => {
    if(confirm('ล้างข้อมูลทั้งหมด? กู้คืนไม่ได้ถ้าไม่มีไฟล์ backup')){
      localStorage.removeItem(STORE_KEY); location.reload();
    }
  };
}

/* ================= ONBOARDING ================= */
function openOnboarding(){
  const ob = { days: 3, adb: true, fdb: '', bench: false, mat: true };
  const body = $('#onboard-body');
  function paint(){
    body.innerHTML = `
      <div class="eyebrow">ตั้งค่าครั้งแรก</div>
      <h3 style="margin:4px 0 2px">มาออกแบบโปรแกรมของคุณกัน</h3>
      <p class="sub2">เปลี่ยนทีหลังได้ทุกอย่างในหน้าตั้งค่า</p>

      <div class="ob-step" style="margin-top:18px">
        <b style="font-size:14.5px">1. อาทิตย์นึงเล่นไหวกี่วัน?</b>
        <div class="ob-opts">
          ${[2,3,4].map(d=>`<button class="ob-opt ${ob.days===d?'on':''}" data-d="${d}">${d} วัน/สัปดาห์
            ${d===3?'<span class="rec">แนะนำมือใหม่</span>':''}</button>`).join('')}
        </div>
      </div>

      <div class="ob-step">
        <b style="font-size:14.5px">2. ตอนนี้มีอุปกรณ์อะไรบ้าง? (เลือกได้หลายอย่าง)</b>
        <div class="ob-opts">
          <button class="ob-opt ${ob.adb?'on':''}" data-e="adb">ดัมเบลปรับน้ำหนักได้</button>
          <button class="ob-opt ${ob.bench?'on':''}" data-e="bench">ม้านั่ง</button>
          <button class="ob-opt ${ob.mat?'on':''}" data-e="mat">เสื่อ</button>
        </div>
        <p class="sub2" style="margin-top:8px">ไม่มีอะไรเลยก็เริ่มได้ — แอปจะจัดท่าบอดี้เวทให้</p>
      </div>

      <button class="btn primary full" id="ob-go">สร้างโปรแกรมให้ฉันเลย</button>`;
    body.querySelectorAll('[data-d]').forEach(b => b.onclick = () => { ob.days = +b.dataset.d; paint(); });
    body.querySelectorAll('[data-e]').forEach(b => b.onclick = () => { ob[b.dataset.e] = !ob[b.dataset.e]; paint(); });
    $('#ob-go').onclick = () => {
      DB.settings.daysPerWeek = ob.days;
      DB.settings.equipment = { adjustableDb: ob.adb, fixedDb: [], bench: ob.bench, mat: ob.mat };
      DB.settings.onboarded = true;
      save();
      $('#modal-onboard').hidden = true;
      renderToday();
      toast('โปรแกรมพร้อมแล้ว เริ่มได้เลย 💪');
    };
  }
  paint();
  $('#modal-onboard').hidden = false;
}

/* ---------- ปิดโมดัลทั่วไป ---------- */
document.addEventListener('click', e => {
  if(e.target.dataset && e.target.dataset.close !== undefined){
    e.target.closest('.modal').hidden = true;
  }
  if(e.target.classList && e.target.classList.contains('modal') && e.target.id !== 'modal-onboard'){
    e.target.hidden = true;
  }
});

/* ---------- init ---------- */
applyTheme();
RestTimer.init();
if(DB.draft && DB.draft.date === todayStr()){ active = DB.draft; } else { delete DB.draft; save(); }
renderToday();
