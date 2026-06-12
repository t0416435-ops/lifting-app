/* program.js — สร้างโปรแกรม full-body + กฎ double progression */

const PROGRAM_CATS = ['squat','hinge','push','pull','shoulder','core','cardio'];
const DAY_LABELS = ['A','B','C','D'];

function poolFor(cat, eq){
  return EXERCISES.filter(e => e.cat === cat && equipOK(e, eq));
}

/* โปรแกรมของวัน dayIdx (0..daysPerWeek-1)
   สลับท่าในหมวดเดียวกันตามวัน เพื่อไม่ซ้ำจำเจ */
function programForDay(dayIdx){
  const eq = DB.settings.equipment;
  return PROGRAM_CATS.map(cat => {
    const pool = poolFor(cat, eq);
    if(pool.length === 0) return null;
    const key = dayIdx + '-' + cat;
    const ov = DB.programOverrides[key];
    let ex = ov ? pool.find(e => e.id === ov) : null;
    if(!ex) ex = pool[dayIdx % pool.length];
    return { cat, ex };
  }).filter(Boolean);
}

function nextDayIdx(){
  const done = DB.sessions.filter(s => s.completed).length;
  return done % DB.settings.daysPerWeek;
}

/* ---------- ประวัติ & progression ---------- */
function lastLogOf(exId){
  for(let i = DB.sessions.length - 1; i >= 0; i--){
    const found = DB.sessions[i].exercises.find(e => e.exId === exId && e.sets.some(s => s.done));
    if(found) return { log: found, date: DB.sessions[i].date };
  }
  return null;
}

function historyOf(exId, n){
  const out = [];
  for(let i = DB.sessions.length - 1; i >= 0 && out.length < n; i--){
    const found = DB.sessions[i].exercises.find(e => e.exId === exId && e.sets.some(s => s.done));
    if(found) out.push(found);
  }
  return out; // ใหม่ → เก่า
}

function dbIncrement(ex){
  return (ex.cat === 'squat' || ex.cat === 'hinge') ? 2.5 : 1.25;
}

function nextFixedDb(cur){
  const list = [...(DB.settings.equipment.fixedDb || [])].sort((a,b) => a - b);
  return list.find(w => w > cur) || null;
}

/* คำแนะนำสำหรับท่า ก่อนเริ่มเซสชัน — คืน null ถ้าไม่มีอะไรแนะนำ */
function suggestionFor(ex){
  const last = lastLogOf(ex.id);
  if(!last) return null;
  const L = last.log;
  const doneSets = L.sets.filter(s => s.done);
  if(doneSets.length === 0) return null;

  if(ex.timed){
    if(doneSets.every(s => s.reps >= ex.repMax) && L.feel !== 'hard')
      return { type:'up', text:`${ex.name}: ทำครบ ${ex.repMax} วิทุกเซ็ตแล้ว ลองเพิ่มเป้าอีก +15 วิ` };
    return null;
  }

  // หนักไป 2 ครั้งติด → ลด/คงเดิม
  const hist = historyOf(ex.id, 2);
  if(hist.length === 2 && hist.every(h => h.feel === 'hard')){
    return { type:'down', text:`${ex.name}: รู้สึกหนักไป 2 ครั้งติด ลองลดน้ำหนักลงนิดนึงเพื่อเก็บฟอร์มให้ดีก่อน` };
  }

  // double progression: ครบเพดานทุกเซ็ต + ไม่หนักไป → เพิ่มน้ำหนัก
  if(ex.weighted && doneSets.every(s => s.reps >= ex.repMax) && L.feel !== 'hard'){
    const cur = Math.max(...doneSets.map(s => s.kg || 0));
    let nw = null;
    if(DB.settings.equipment.adjustableDb) nw = cur + dbIncrement(ex);
    else nw = nextFixedDb(cur);
    if(nw) return { type:'up', pr:true, text:`${ex.name}: ทำครบ ${ex.repMax} ครั้งทุกเซ็ตแล้ว 🎉 ครั้งนี้ลองเพิ่มเป็น ${nw} kg แล้วกลับไปเริ่มที่ ${ex.repMin} ครั้ง`, newKg: nw };
  }

  // plateau: น้ำหนักสูงสุด + ครั้งรวมเท่าเดิม 3 เซสชันติด
  const h3 = historyOf(ex.id, 3);
  if(h3.length === 3){
    const sig = h => Math.max(...h.sets.filter(s=>s.done).map(s=>s.kg||0)) + '|' + h.sets.filter(s=>s.done).reduce((a,s)=>a+s.reps,0);
    if(new Set(h3.map(sig)).size === 1){
      return { type:'plateau', text:`${ex.name}: ตัวเลขนิ่งมา 3 ครั้งแล้ว ลองเช็กการนอน/อาหาร หรือกด "สลับท่า" เปลี่ยนบรรยากาศดู` };
    }
  }
  return null;
}

/* ค่าตั้งต้นของเซ็ต: ดึงจากครั้งก่อน ถ้าไม่มีใช้ค่า default */
function prefillFor(ex){
  const last = lastLogOf(ex.id);
  const sugg = suggestionFor(ex);
  let kg = 0, reps = ex.timed ? ex.repMin : ex.repMin;
  if(last){
    const ds = last.log.sets.filter(s => s.done);
    kg = Math.max(...ds.map(s => s.kg || 0));
    reps = Math.max(...ds.map(s => s.reps || ex.repMin));
  } else if(ex.weighted){
    const f = DB.settings.equipment.fixedDb;
    kg = DB.settings.equipment.adjustableDb ? 5 : (f && f.length ? Math.min(...f) : 5);
  }
  if(sugg && sugg.type === 'up' && sugg.newKg){ kg = sugg.newKg; reps = ex.repMin; }
  return { kg, reps };
}
