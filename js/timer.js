/* timer.js — ตัวจับเวลาพักระหว่างเซ็ต (เด้งขึ้น แต่ต้องกดเริ่มเอง) + stopwatch ท่าจับเวลา */

const RestTimer = (() => {
  let total = 60, remain = 60, tick = null, running = false;
  const modal = () => document.getElementById('modal-rest');
  const disp = () => document.getElementById('rest-display');
  const ring = () => document.getElementById('rest-ring');

  function fmt(s){ return Math.floor(s/60) + ':' + String(s%60).padStart(2,'0'); }

  function paint(){
    disp().textContent = fmt(remain);
    const pct = total ? Math.round(remain/total*100) : 0;
    ring().style.background = `conic-gradient(var(--primary) ${pct}%, var(--border) 0)`;
    document.querySelectorAll('#rest-presets button').forEach(b =>
      b.classList.toggle('on', !running && +b.dataset.s === total));
  }

  function setTotal(s){
    total = Math.max(15, Math.min(300, s));
    remain = total;
    paint();
  }

  function bumpRemain(delta){
    remain = Math.max(1, Math.min(300, remain + delta));
    paint();
  }

  function start(){
    if(running) return;
    running = true;
    document.getElementById('rest-start').textContent = 'กำลังพัก…';
    tick = setInterval(() => {
      remain--;
      paint();
      if(remain <= 0) finish();
    }, 1000);
  }

  function finish(){
    stop();
    if(navigator.vibrate) navigator.vibrate([200,100,200]);
    toast('หมดเวลาพัก ลุยเซ็ตต่อไป! 💪');
    close();
  }

  function stop(){
    clearInterval(tick); tick = null; running = false;
    document.getElementById('rest-start').textContent = 'เริ่มพัก';
  }

  function open(){
    stop();
    setTotal(DB.settings.restDefaultSec);
    modal().hidden = false;
  }
  function close(){ stop(); modal().hidden = true; }

  function init(){
    document.getElementById('rest-minus').onclick = () => running ? bumpRemain(-15) : setTotal(total - 15);
    document.getElementById('rest-plus').onclick = () => running ? bumpRemain(15) : setTotal(total + 15);
    document.querySelectorAll('#rest-presets button').forEach(b => b.onclick = () => setTotal(+b.dataset.s));
    document.getElementById('rest-start').onclick = start;
    document.getElementById('rest-skip').onclick = close;
    modal().addEventListener('click', e => { if(e.target === modal()) close(); });
  }
  return { open, close, init };
})();

/* stopwatch สำหรับท่าจับเวลา (นับขึ้น) — หนึ่งตัวต่อแถว */
function makeStopwatch(dispEl, btnEl, onStop){
  let t = 0, iv = null;
  const fmt = s => Math.floor(s/60) + ':' + String(s%60).padStart(2,'0');
  btnEl.onclick = () => {
    if(iv){ // หยุด
      clearInterval(iv); iv = null;
      btnEl.textContent = 'เริ่มใหม่';
      onStop(t); t = 0;
    } else { // เริ่ม
      t = 0; dispEl.textContent = '0:00';
      btnEl.textContent = 'หยุด';
      iv = setInterval(() => { t++; dispEl.textContent = fmt(t); }, 1000);
    }
  };
}
