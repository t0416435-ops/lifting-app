/* storage.js — จัดการข้อมูลทั้งหมดผ่าน localStorage key เดียว */
const STORE_KEY = 'liftapp.v1';

const DEFAULT_DATA = {
  settings: {
    onboarded: false,
    daysPerWeek: 3,
    restDefaultSec: 60,
    theme: 'dark',
    equipment: { adjustableDb: true, fixedDb: [], bench: false, mat: true },
    apiKey: ''
  },
  programOverrides: {},   // { "dayIdx-category": exId }
  sessions: [],           // { date, dayIdx, dayLabel, completed, exercises:[{exId, sets:[{kg,reps,done}], feel, note}] }
  bodyLog: []             // { date, weightKg, waistCm?, energy? }
};

let DB = load();

function load(){
  try{
    const raw = localStorage.getItem(STORE_KEY);
    if(!raw) return structuredClone(DEFAULT_DATA);
    return mergeWithDefaults(JSON.parse(raw));
  }catch(e){ return structuredClone(DEFAULT_DATA); }
}

// เติม field ที่ขาดถ้า schema เปลี่ยน (ใช้ทั้งตอน load และ import)
function mergeWithDefaults(d){
  return Object.assign(structuredClone(DEFAULT_DATA), d, {
    settings: Object.assign(structuredClone(DEFAULT_DATA.settings), d.settings || {},
      { equipment: Object.assign(structuredClone(DEFAULT_DATA.settings.equipment), (d.settings||{}).equipment || {}) })
  });
}

function save(){
  try{ localStorage.setItem(STORE_KEY, JSON.stringify(DB)); }
  catch(e){
    if(typeof toast === 'function' && !save._warned){
      save._warned = true;
      toast('เซฟไม่ได้ — โหมดส่วนตัวอาจปิด storage อยู่ ลองกด Export เก็บไฟล์');
    }
  }
}

function exportData(){
  const blob = new Blob([JSON.stringify(DB, null, 2)], {type:'application/json'});
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'liftlog-backup-' + new Date().toISOString().slice(0,10) + '.json';
  a.click();
  URL.revokeObjectURL(a.href);
}

function importData(file, cb){
  const r = new FileReader();
  r.onload = () => {
    try{
      const d = JSON.parse(r.result);
      if(!d.settings || !Array.isArray(d.sessions)) throw new Error('bad');
      DB = mergeWithDefaults(d);
      save(); cb(true);
    }catch(e){ cb(false); }
  };
  r.readAsText(file);
}
