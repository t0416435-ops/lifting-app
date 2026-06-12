/* exercises.js — คลังท่า + แผนภาพกล้ามเนื้อ SVG (วาดเอง ไม่ใช้ภาพจากเน็ต) */

const CAT_TH = {
  squat:'สควอท (ขาหน้า/ก้น)', hinge:'ฮินจ์ (หลังขา/ก้น)', push:'ดัน (อก/แขนหลัง)',
  pull:'ดึง (หลัง/แขนหน้า)', shoulder:'ไหล่', core:'แกนกลางลำตัว', cardio:'คาร์ดิโอท้ายเซ็ต'
};
const CAT_ORDER = ['squat','hinge','push','pull','shoulder','core','cardio'];

const EQUIP_TH = { db:'ดัมเบล', bench:'ม้านั่ง', mat:'เสื่อ (แนะนำ)' };

/* ---------- แผนภาพกล้ามเนื้อ ---------- */
const FX = 35, BX = 105; // จุดกึ่งกลางร่างหน้า/หลัง
const MUSCLE_SHAPES = {
  shoulders:[[FX-15,26,5,5],[FX+15,26,5,5],[BX-15,26,5,5],[BX+15,26,5,5]],
  chest:[[FX-6.5,31,6,5],[FX+6.5,31,6,5]],
  biceps:[[FX-18,38,4,7],[FX+18,38,4,7]],
  forearms:[[FX-19,53,3.5,7],[FX+19,53,3.5,7],[BX-19,53,3.5,7],[BX+19,53,3.5,7]],
  abs:[[FX,48,5.5,10]],
  obliques:[[FX-9.5,47,3,8],[FX+9.5,47,3,8]],
  quads:[[FX-6.5,77,5,12],[FX+6.5,77,5,12]],
  traps:[[BX,24,9,4]],
  back:[[BX-7,37,6,8],[BX+7,37,6,8]],
  lowerback:[[BX,52,5,5]],
  triceps:[[BX-18,38,4,7],[BX+18,38,4,7]],
  glutes:[[BX-6,65,5.5,6],[BX+6,65,5.5,6]],
  hamstrings:[[BX-6.5,82,5,11],[BX+6.5,82,5,11]],
  calves:[[BX-6.5,102,4,9],[BX+6.5,102,4,9]]
};
const MUSCLE_TH = {
  shoulders:'ไหล่', chest:'อก', biceps:'แขนหน้า', forearms:'แขนท่อนล่าง', abs:'หน้าท้อง',
  obliques:'ท้องด้านข้าง', quads:'ขาหน้า', traps:'บ่า', back:'หลัง(ปีก)', lowerback:'หลังล่าง',
  triceps:'แขนหลัง', glutes:'ก้น', hamstrings:'หลังขา', calves:'น่อง'
};
const FULLBODY = ['quads','calves','shoulders','abs'];

function bodySilhouette(cx){
  return `<circle cx="${cx}" cy="12" r="8"/>
  <rect x="${cx-13}" y="22" width="26" height="40" rx="8"/>
  <rect x="${cx-22}" y="24" width="7" height="36" rx="3.5"/>
  <rect x="${cx+15}" y="24" width="7" height="36" rx="3.5"/>
  <rect x="${cx-12}" y="62" width="10" height="52" rx="5"/>
  <rect x="${cx+2}" y="62" width="10" height="52" rx="5"/>`;
}

function muscleSVG(primary, secondary){
  if(primary.includes('fullbody')) primary = FULLBODY;
  const draw = (list, op) => list.flatMap(m => MUSCLE_SHAPES[m] || [])
    .map(([cx,cy,rx,ry]) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="var(--primary)" opacity="${op}"/>`).join('');
  return `<svg viewBox="0 0 140 126" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <g fill="var(--border)">${bodySilhouette(FX)}${bodySilhouette(BX)}</g>
    ${draw(secondary||[], .32)}${draw(primary||[], .95)}
    <text x="${FX}" y="124" text-anchor="middle" font-size="8" fill="var(--muted)" font-family="Anuphan">หน้า</text>
    <text x="${BX}" y="124" text-anchor="middle" font-size="8" fill="var(--muted)" font-family="Anuphan">หลัง</text>
  </svg>`;
}

/* ---------- คลังท่า ----------
   equip: [] = บอดี้เวทล้วน · 'db' = ดัมเบล · 'bench' = ม้านั่ง · 'mat' = เสื่อ
   timed: ใช้เวลาแทนจำนวนครั้ง (repMin/repMax = วินาที)            */
const EXERCISES = [
// ===== SQUAT =====
{ id:'goblet_squat', name:'ก็อบเล็ตสควอท', en:'Goblet Squat', cat:'squat', equip:['db'],
  primary:['quads','glutes'], secondary:['abs'], sets:3, repMin:10, repMax:15, weighted:true,
  benefit:'ท่าฝึกขา-ก้นที่ดีที่สุดสำหรับมือใหม่ ดัมเบลที่ถือหน้าอกช่วยให้หลังตรงอัตโนมัติ',
  steps:['ถือดัมเบลแนวตั้งแนบหน้าอก ศอกชี้ลง','เท้ากว้างประมาณไหล่ ปลายเท้าบานออกเล็กน้อย','ย่อลงช้าๆ เหมือนนั่งเก้าอี้ จนต้นขาขนานพื้น','ดันส้นเท้ายืนขึ้น เกร็งก้นตอนสุดท่า'],
  warns:['อย่าให้เข่าบุ่มเข้าด้านใน','ส้นเท้าติดพื้นตลอด','หลังตรง อย่างอ'] },
{ id:'bw_squat', name:'สควอทตัวเปล่า', en:'Bodyweight Squat', cat:'squat', equip:[],
  primary:['quads','glutes'], secondary:['abs'], sets:3, repMin:12, repMax:20,
  benefit:'ท่าพื้นฐานที่สุด ฝึกฟอร์มก่อนเพิ่มน้ำหนัก ใช้ที่ไหนก็ได้',
  steps:['ยืนเท้ากว้างเท่าไหล่ แขนยื่นไปหน้า','ย่อลงช้า 2-3 วินาที จนต้นขาขนานพื้น','ดันส้นเท้ายืนขึ้น'],
  warns:['อย่าโน้มตัวไปหน้ามากเกิน','เข่าชี้ทางเดียวกับปลายเท้า'] },
{ id:'rev_lunge', name:'ลันจ์ถอยหลัง', en:'Reverse Lunge', cat:'squat', equip:[],
  primary:['quads','glutes'], secondary:['hamstrings','abs'], sets:3, repMin:8, repMax:12,
  benefit:'ฝึกขาทีละข้าง ช่วยแก้ความไม่สมดุลซ้าย-ขวา และฝึกการทรงตัว',
  steps:['ยืนตรง ก้าวเท้าถอยหลังหนึ่งก้าว','ย่อตัวลงจนเข่าหลังเกือบแตะพื้น','ดันเท้าหน้ากลับมายืนตรง สลับข้าง'],
  warns:['ลำตัวตั้งตรง อย่าเอนหน้า','เข่าหน้าไม่เลยปลายเท้ามากเกิน'] },
{ id:'db_split_squat', name:'สปลิตสควอทถือดัมเบล', en:'DB Split Squat', cat:'squat', equip:['db'],
  primary:['quads','glutes'], secondary:['hamstrings'], sets:3, repMin:8, repMax:12, weighted:true,
  benefit:'เพิ่มความหนักให้ขาทีละข้าง ก้าวต่อจากลันจ์เมื่อแข็งแรงขึ้น',
  steps:['ถือดัมเบลข้างลำตัวสองข้าง ยืนท่าก้าวขาหน้า-หลัง','ย่อลงตรงๆ จนเข่าหลังเกือบแตะพื้น','ดันขึ้น ทำครบแล้วสลับข้าง'],
  warns:['น้ำหนักลงเท้าหน้าเป็นหลัก','อย่ารีบ คุมจังหวะ'] },
{ id:'wall_sit', name:'นั่งพิงกำแพง', en:'Wall Sit', cat:'squat', equip:[], timed:true,
  primary:['quads'], secondary:['glutes','abs'], sets:3, repMin:30, repMax:60,
  benefit:'สร้างความทนทานให้ขาหน้า ทำง่าย ปลอดภัย เหมาะวันที่ไม่อยากกระโดด',
  steps:['พิงหลังกับกำแพง เลื่อนตัวลงจนต้นขาขนานพื้น','เข่างอ 90 องศา มือไม่เท้าขา','ค้างไว้ตามเวลาเป้าหมาย'],
  warns:['หลังแนบกำแพงตลอด','หายใจปกติ อย่ากลั้น'] },
// ===== HINGE =====
{ id:'db_rdl', name:'โรมาเนียนเดดลิฟต์ดัมเบล', en:'DB Romanian Deadlift', cat:'hinge', equip:['db'],
  primary:['hamstrings','glutes'], secondary:['lowerback','forearms'], sets:3, repMin:10, repMax:15, weighted:true,
  benefit:'ท่าหลักของหลังขา-ก้น ช่วยให้ก้นกระชับและหลังล่างแข็งแรง',
  steps:['ถือดัมเบลแนบหน้าขา เท้ากว้างเท่าสะโพก','ดันสะโพกไปข้างหลัง หลังตรง ดัมเบลไหลลงตามขา','รู้สึกตึงหลังขาแล้วบีบก้นดันสะโพกกลับมายืนตรง'],
  warns:['หลังตรงเสมอ ห้ามงอหลัง','เข่างอนิดเดียว ไม่ใช่สควอท','ลงแค่ที่หลังขาตึง ไม่ต้องแตะพื้น'] },
{ id:'glute_bridge', name:'สะพานก้น', en:'Glute Bridge', cat:'hinge', equip:['mat'],
  primary:['glutes'], secondary:['hamstrings','lowerback'], sets:3, repMin:12, repMax:20,
  benefit:'ปลุกกล้ามก้นที่อ่อนแรงจากการนั่งนาน ทำง่าย ปลอดภัยกับหลัง',
  steps:['นอนหงาย ชันเข่า เท้าวางราบใกล้ก้น','บีบก้นยกสะโพกขึ้นจนลำตัวเป็นเส้นตรง','ค้าง 1 วินาที แล้วลงช้าๆ'],
  warns:['ดันด้วยก้น ไม่ใช่หลังล่าง','อย่าแอ่นหลังตอนสุดท่า'] },
{ id:'db_hip_thrust', name:'ฮิปทรัสต์ดัมเบล', en:'DB Hip Thrust', cat:'hinge', equip:['db','bench'],
  primary:['glutes'], secondary:['hamstrings','quads'], sets:3, repMin:10, repMax:15, weighted:true,
  benefit:'เวอร์ชันหนักขึ้นของสะพานก้น สร้างก้นได้ตรงจุดที่สุด',
  steps:['พิงสะบักบนม้านั่ง วางดัมเบลบนสะโพก','เท้าวางราบ ชันเข่า','ดันสะโพกขึ้นจนลำตัวขนานพื้น บีบก้นค้าง 1 วิ แล้วลง'],
  warns:['คางเก็บ มองไปข้างหน้า','อย่าใช้หลังล่างแอ่นช่วย'] },
{ id:'sl_glute_bridge', name:'สะพานก้นขาเดียว', en:'Single-leg Glute Bridge', cat:'hinge', equip:['mat'],
  primary:['glutes','hamstrings'], secondary:['abs'], sets:3, repMin:8, repMax:12,
  benefit:'หนักขึ้นจากสะพานก้นปกติโดยไม่ต้องใช้น้ำหนัก และแก้ก้นสองข้างไม่เท่ากัน',
  steps:['ท่าเดียวกับสะพานก้น แต่ยกขาหนึ่งข้างเหยียดตรง','ดันสะโพกขึ้นด้วยขาข้างเดียว','ลงช้าๆ ครบแล้วสลับข้าง'],
  warns:['สะโพกอย่าให้เอียง','คุมจังหวะ อย่าเด้ง'] },
// ===== PUSH =====
{ id:'pushup', name:'วิดพื้น', en:'Push-up', cat:'push', equip:[],
  primary:['chest','triceps'], secondary:['shoulders','abs'], sets:3, repMin:8, repMax:15,
  benefit:'ท่าดันคลาสสิก ฝึกอก แขนหลัง ไหล่ และแกนกลางพร้อมกัน',
  steps:['ท่าแพลงก์ มือกว้างกว่าไหล่เล็กน้อย','ลดตัวลงจนอกเกือบแตะพื้น ศอกทำมุม ~45 องศา','ดันขึ้นจนแขนเหยียด ลำตัวตรงตลอด'],
  warns:['สะโพกไม่ตก ไม่โด่ง','ถ้ายังไม่ไหวให้ทำแบบเข่าแตะพื้น'] },
{ id:'knee_pushup', name:'วิดพื้นเข่าแตะพื้น', en:'Knee Push-up', cat:'push', equip:['mat'],
  primary:['chest','triceps'], secondary:['shoulders'], sets:3, repMin:10, repMax:15,
  benefit:'จุดเริ่มต้นสู่วิดพื้นเต็มตัว ลดน้ำหนักที่ต้องดันลงราว 40%',
  steps:['ท่าวิดพื้นแต่วางเข่าแตะพื้น','ลำตัวตรงจากเข่าถึงหัว ลดอกลงใกล้พื้น','ดันขึ้นจนแขนเหยียด'],
  warns:['อย่าหักสะโพก ลำตัวต้องเป็นเส้นตรง'] },
{ id:'db_floor_press', name:'ฟลอร์เพรสดัมเบล', en:'DB Floor Press', cat:'push', equip:['db','mat'],
  primary:['chest','triceps'], secondary:['shoulders'], sets:3, repMin:10, repMax:15, weighted:true,
  benefit:'ดันอกด้วยดัมเบลโดยไม่ต้องมีม้านั่ง พื้นช่วยล็อกระยะให้ไหล่ปลอดภัย',
  steps:['นอนหงายชันเข่า ถือดัมเบลเหนืออก แขนเหยียด','ลดศอกลงช้าๆ จนแตะพื้นเบาๆ','ดันกลับขึ้นจนแขนเหยียด'],
  warns:['อย่ากระแทกศอกลงพื้น','ข้อมือตรง อย่าพับ'] },
{ id:'db_bench_press', name:'เบนช์เพรสดัมเบล', en:'DB Bench Press', cat:'push', equip:['db','bench'],
  primary:['chest'], secondary:['triceps','shoulders'], sets:3, repMin:10, repMax:15, weighted:true,
  benefit:'ท่าสร้างอกหลักเมื่อมีม้านั่ง ได้ระยะการเคลื่อนไหวเต็มกว่าฟลอร์เพรส',
  steps:['นอนบนม้านั่ง เท้าวางราบพื้น','ถือดัมเบลเหนืออก ลดลงช้าๆ จนรู้สึกอกยืด','ดันขึ้นจนแขนเหยียด'],
  warns:['สะบักแนบม้านั่ง','อย่าให้ดัมเบลชนกันแรงๆ ตอนสุดท่า'] },
{ id:'incline_pushup', name:'วิดพื้นมือสูง', en:'Incline Push-up', cat:'push', equip:[],
  primary:['chest'], secondary:['triceps','shoulders'], sets:3, repMin:10, repMax:15,
  benefit:'วิดพื้นแบบง่ายลงโดยวางมือบนที่สูง เช่น โต๊ะหรือขอบโซฟา',
  steps:['วางมือบนขอบโต๊ะ/ม้านั่งที่มั่นคง','ลำตัวตรง ลดอกเข้าหาขอบ','ดันกลับจนแขนเหยียด'],
  warns:['เลือกที่วางมือที่ไม่ลื่นไม่ขยับ'] },
// ===== PULL =====
{ id:'db_row', name:'โรว์ดัมเบลข้างเดียว', en:'One-arm DB Row', cat:'pull', equip:['db'],
  primary:['back'], secondary:['biceps','shoulders'], sets:3, repMin:10, repMax:15, weighted:true,
  benefit:'ท่าดึงหลักของคนเล่นที่บ้าน สร้างหลังให้หนาและช่วยบุคลิกไม่ห่อไหล่',
  steps:['มือและเข่าข้างหนึ่งวางบนม้านั่ง/ขอบเตียง หลังขนานพื้น','อีกมือถือดัมเบลห้อยลง','ดึงดัมเบลขึ้นข้างลำตัว ศอกชิดตัว บีบสะบัก แล้วลงช้าๆ'],
  warns:['อย่าบิดลำตัวช่วยเหวี่ยง','หลังตรงตลอด'] },
{ id:'db_bent_row', name:'โรว์ดัมเบลสองข้าง', en:'Bent-over DB Row', cat:'pull', equip:['db'],
  primary:['back'], secondary:['biceps','lowerback'], sets:3, repMin:10, repMax:15, weighted:true,
  benefit:'ดึงหลังสองข้างพร้อมกัน ได้หลังล่างและแกนกลางร่วมด้วย',
  steps:['ถือดัมเบลสองข้าง โน้มตัวไปหน้า ~45 องศา หลังตรง','ดึงดัมเบลขึ้นข้างลำตัว บีบสะบัก','ลงช้าๆ คุมน้ำหนัก'],
  warns:['ห้ามงอหลังเด็ดขาด','ถ้าหลังล่าล้า ให้เปลี่ยนเป็นโรว์ข้างเดียว'] },
{ id:'renegade_row', name:'เรเนเกดโรว์', en:'Renegade Row', cat:'pull', equip:['db','mat'],
  primary:['back','abs'], secondary:['biceps','shoulders'], sets:3, repMin:8, repMax:12, weighted:true,
  benefit:'ผสมแพลงก์กับโรว์ ได้หลังและแกนกลางหนักๆ ในท่าเดียว',
  steps:['ท่าแพลงก์มือจับดัมเบลสองข้าง เท้าแยกกว้าง','ดึงดัมเบลข้างหนึ่งขึ้นข้างลำตัว สะโพกนิ่ง','วางลง สลับข้าง'],
  warns:['สะโพกห้ามบิด','ใช้น้ำหนักเบากว่าโรว์ปกติ'] },
{ id:'superman', name:'ซูเปอร์แมน', en:'Superman', cat:'pull', equip:['mat'],
  primary:['lowerback'], secondary:['glutes','back'], sets:3, repMin:10, repMax:15,
  benefit:'เสริมหลังล่างและแผ่นหลังโดยไม่ใช้อุปกรณ์ ถ่วงดุลกับการนั่งทั้งวัน',
  steps:['นอนคว่ำ แขนเหยียดไปหน้า','ยกแขน อก และขาขึ้นจากพื้นพร้อมกัน','ค้าง 1-2 วินาที แล้วลงช้าๆ'],
  warns:['ยกแค่พอรู้สึกหลังทำงาน อย่าแอ่นสุดแรง'] },
// ===== SHOULDER =====
{ id:'db_ohp', name:'ดันไหล่ดัมเบล', en:'DB Shoulder Press', cat:'shoulder', equip:['db'],
  primary:['shoulders'], secondary:['triceps','abs'], sets:3, repMin:10, repMax:15, weighted:true,
  benefit:'ท่าหลักของไหล่ ทำให้ช่วงบนดูกว้างและแขนแข็งแรง',
  steps:['ยืน/นั่ง ถือดัมเบลระดับไหล่ ฝ่ามือหันหน้า','ดันขึ้นเหนือหัวจนแขนเหยียด','ลงช้าๆ กลับมาระดับไหล่'],
  warns:['อย่าแอ่นหลังช่วยดัน เกร็งหน้าท้องไว้','ดัมเบลอยู่แนวเดียวกับหู'] },
{ id:'lateral_raise', name:'ยกข้างไหล่', en:'Lateral Raise', cat:'shoulder', equip:['db'],
  primary:['shoulders'], secondary:[], sets:3, repMin:12, repMax:18, weighted:true,
  benefit:'ปั้นไหล่ด้านข้างให้กลม ช่วงไหล่ดูกว้างขึ้นชัดเจน',
  steps:['ยืนถือดัมเบลข้างลำตัว','ยกแขนออกด้านข้างจนระดับไหล่ ศอกงอเล็กน้อย','ลงช้าๆ คุมน้ำหนัก'],
  warns:['ใช้น้ำหนักเบา ท่านี้ไม่ต้องหนัก','อย่าเหวี่ยงหรือยกบ่าช่วย'] },
{ id:'pike_pushup', name:'ไพค์พุชอัพ', en:'Pike Push-up', cat:'shoulder', equip:['mat'],
  primary:['shoulders'], secondary:['triceps'], sets:3, repMin:6, repMax:12,
  benefit:'ดันไหล่ด้วยน้ำหนักตัว ไม่ต้องใช้ดัมเบล',
  steps:['ท่าวิดพื้นแต่ยกสะโพกสูงเป็นตัว V คว่ำ','งอศอกลดหัวลงเข้าหาพื้น','ดันกลับขึ้น'],
  warns:['หัวอย่ากระแทกพื้น ลงช้าๆ'] },
{ id:'arnold_press', name:'อาร์โนลด์เพรส', en:'Arnold Press', cat:'shoulder', equip:['db'],
  primary:['shoulders'], secondary:['triceps'], sets:3, repMin:10, repMax:14, weighted:true,
  benefit:'ดันไหล่แบบหมุนข้อมือ เก็บไหล่ครบทุกมุมในท่าเดียว',
  steps:['ถือดัมเบลหน้าอก ฝ่ามือหันเข้าตัว','ดันขึ้นพร้อมหมุนฝ่ามือออกจนแขนเหยียดเหนือหัว','หมุนกลับขณะลง'],
  warns:['ทำช้าๆ เน้นการหมุนที่นุ่มนวล','ใช้น้ำหนักเบากว่าดันไหล่ปกติ'] },
// ===== CORE =====
{ id:'plank', name:'แพลงก์', en:'Plank', cat:'core', equip:['mat'], timed:true,
  primary:['abs'], secondary:['shoulders','lowerback'], sets:3, repMin:20, repMax:60,
  benefit:'ราชาแห่งท่าแกนกลาง เสริมหน้าท้องและช่วยหลังไม่ปวด',
  steps:['ศอกวางพื้นใต้ไหล่ ลำตัวตรงเป็นไม้กระดาน','เกร็งหน้าท้องและก้น','ค้างตามเวลาเป้าหมาย หายใจปกติ'],
  warns:['สะโพกไม่ตก ไม่โด่ง','พอฟอร์มเริ่มหลุดให้หยุด อย่าฝืน'] },
{ id:'side_plank', name:'แพลงก์ด้านข้าง', en:'Side Plank', cat:'core', equip:['mat'], timed:true,
  primary:['obliques'], secondary:['abs','shoulders'], sets:2, repMin:15, repMax:45,
  benefit:'เก็บหน้าท้องด้านข้าง ช่วยเอวกระชับและแกนกลางมั่นคง',
  steps:['นอนตะแคง ศอกวางใต้ไหล่','ยกสะโพกขึ้นจนลำตัวตรง','ค้างตามเวลา แล้วสลับข้าง'],
  warns:['สะโพกอย่าหย่อน','คอเป็นแนวเดียวกับลำตัว'] },
{ id:'dead_bug', name:'เดดบัก', en:'Dead Bug', cat:'core', equip:['mat'],
  primary:['abs'], secondary:[], sets:3, repMin:10, repMax:16,
  benefit:'ฝึกแกนกลางแบบปลอดภัยกับหลังที่สุด เหมาะมากสำหรับมือใหม่',
  steps:['นอนหงาย ยกแขนชี้เพดาน เข่างอ 90 องศา','เหยียดแขนขวา+ขาซ้ายลงช้าๆ โดยหลังล่างแนบพื้น','กลับมา สลับข้าง'],
  warns:['หลังล่างต้องแนบพื้นตลอด ถ้าแอ่นแปลว่าลดระยะลง'] },
{ id:'russian_twist', name:'รัสเซียนทวิสต์', en:'Russian Twist', cat:'core', equip:['mat'],
  primary:['obliques'], secondary:['abs'], sets:3, repMin:12, repMax:20,
  benefit:'หมุนลำตัวเก็บหน้าท้องด้านข้าง ถือดัมเบลเพิ่มความหนักได้',
  steps:['นั่งเอนหลังเล็กน้อย เท้ายกหรือแตะพื้น','หมุนลำตัวซ้าย-ขวา มือแตะพื้นข้างลำตัว','นับซ้าย+ขวาเป็น 1 ครั้ง'],
  warns:['หมุนที่ลำตัว ไม่ใช่แค่แขน','หลังตรง อย่างอ'] },
{ id:'bicycle_crunch', name:'ปั่นจักรยานกลางอากาศ', en:'Bicycle Crunch', cat:'core', equip:['mat'],
  primary:['abs','obliques'], secondary:[], sets:3, repMin:12, repMax:20,
  benefit:'ครันช์แบบไดนามิก ได้ทั้งหน้าท้องตรงและด้านข้าง',
  steps:['นอนหงาย มือแตะข้างหู ยกขา','บิดศอกขวาเข้าหาเข่าซ้ายสลับไปมา','ทำช้าๆ เน้นบีบหน้าท้อง'],
  warns:['อย่าดึงคอ','ยิ่งช้ายิ่งได้ผล'] },
// ===== CARDIO FINISHER =====
{ id:'jumping_jacks', name:'จัมปิงแจ็ค', en:'Jumping Jacks', cat:'cardio', equip:[], timed:true,
  primary:['fullbody'], secondary:[], sets:1, repMin:180, repMax:420,
  benefit:'คาร์ดิโอท้ายเซ็ตเร่งหัวใจ ช่วยเผาผลาญเพิ่มหลังเล่นเวท',
  steps:['กระโดดแยกขาพร้อมยกแขนเหนือหัว','กระโดดกลับท่ายืนตรง','ทำต่อเนื่องตามเวลา เหนื่อยมากให้เดินอยู่กับที่พัก'],
  warns:['ลงน้ำหนักนุ่มๆ ปลายเท้า','มีปัญหาเข่าให้เปลี่ยนเป็นก้าวแตะข้าง'] },
{ id:'high_knees', name:'วิ่งยกเข่าสูงอยู่กับที่', en:'High Knees', cat:'cardio', equip:[], timed:true,
  primary:['fullbody'], secondary:[], sets:1, repMin:180, repMax:420,
  benefit:'เร่งชีพจรแรง เผาผลาญสูง ใช้พื้นที่นิดเดียว',
  steps:['วิ่งอยู่กับที่ ยกเข่าสูงระดับสะโพก','แกว่งแขนช่วยจังหวะ','สลับเร็ว 20 วิ / ช้า 20 วิ ไปเรื่อยๆ'],
  warns:['ลงปลายเท้านุ่มๆ','เหนื่อยเกินให้ลดเป็นเดินยกเข่า'] },
{ id:'mountain_climber', name:'เมาน์เทนไคลม์เบอร์', en:'Mountain Climber', cat:'cardio', equip:['mat'], timed:true,
  primary:['fullbody'], secondary:['abs'], sets:1, repMin:120, repMax:300,
  benefit:'คาร์ดิโอ+แกนกลางในท่าเดียว เหนื่อยคุ้ม',
  steps:['ท่าแพลงก์แขนเหยียด','สลับดึงเข่าเข้าหาอกเร็วๆ','สะโพกนิ่ง หลังตรง'],
  warns:['อย่าให้ก้นโด่งขึ้นเรื่อยๆ','ข้อมือเมื่อยให้พักสะบัด'] },
{ id:'shadow_boxing', name:'ชกลมอยู่กับที่', en:'Shadow Boxing', cat:'cardio', equip:[], timed:true,
  primary:['fullbody'], secondary:['shoulders'], sets:1, repMin:180, repMax:420,
  benefit:'คาร์ดิโอสนุก ไม่กระแทกเข่า ได้ไหล่และแกนกลางด้วย',
  steps:['ยืนย่อเข่าเล็กน้อย กำหมัดการ์ดข้างคาง','ออกหมัดสลับซ้ายขวา ขยับเท้าตลอด','ผสมหมัดตรง/ฮุก ตามสบาย'],
  warns:['อย่าล็อกศอกตอนชกสุดแขน'] }
];

function getEx(id){ return EXERCISES.find(e => e.id === id); }

function equipOK(ex, eq){
  const hasDb = eq.adjustableDb || (eq.fixedDb && eq.fixedDb.length > 0);
  // 'mat' เป็นของแนะนำเพื่อความสบาย ไม่ใช่เงื่อนไขตัดท่า — ท่าพื้นทำได้แม้ไม่มีเสื่อ
  return ex.equip.every(t => (t === 'db' ? hasDb : t === 'bench' ? eq.bench : true));
}
