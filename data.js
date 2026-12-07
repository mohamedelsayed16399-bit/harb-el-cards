/* =========================================================
   حرب البطاقات — بيانات اللعبة
   كل البطاقات والأعداء والآثار والأحداث في مكان واحد.
   ========================================================= */
"use strict";

/* ---------------- المصطلحات ---------------- */
const KEYWORDS = {
  block:   { name: "درع",    icon: "🛡", desc: "يمتص الضرر القادم ويختفي في بداية دورك التالي." },
  str:     { name: "قوة",    icon: "💪", desc: "تزيد ضرر كل هجمة تلحقها بمقدار قوتك." },
  dex:     { name: "رشاقة",  icon: "🍃", desc: "تزيد الدرع الذي تكسبه من البطاقات." },
  vuln:    { name: "هشاشة",  icon: "💢", desc: "الهدف الهش يتلقى ضرراً أكثر بنسبة 50%." },
  weak:    { name: "وهن",    icon: "🥀", desc: "الواهن يلحق ضرراً أقل بنسبة 25%." },
  poison:  { name: "سم",     icon: "☠", desc: "يفقد صاحبه نقاط حياة في بداية دوره، ثم ينقص السم بمقدار 1." },
  burn:    { name: "حرق",    icon: "🔥", desc: "يتلقى صاحبه ضرراً في نهاية دوره، ثم ينقص بمقدار 1." },
  regen:   { name: "تجدد",   icon: "✚", desc: "يستعيد صاحبه نقاط حياة في بداية دوره." },
  thorns:  { name: "أشواك",  icon: "🌵", desc: "ترد ضرراً لكل من يهجم عليك." },
  exhaust: { name: "استنفاد", icon: "♻", desc: "البطاقة تخرج من المعركة نهائياً." },
  retain:  { name: "احتفاظ",  icon: "✋", desc: "البطاقة تبقى في يدك في نهاية الدور." }
};

const RARITIES = {
  basic:    { name: "أساسية", color: "#9aa3b2", weight: 0 },
  common:   { name: "شائعة",  color: "#b9c3d4", weight: 55 },
  uncommon: { name: "مميزة",  color: "#5aa9e6", weight: 32 },
  rare:     { name: "نادرة",  color: "#e8b64c", weight: 13 },
  curse:    { name: "لعنة",   color: "#a06a6a", weight: 0 }
};

const TYPES = {
  attack: { name: "هجوم",  glyph: "⚔" },
  skill:  { name: "مهارة", glyph: "✦" },
  power:  { name: "قوة",   glyph: "❖" },
  curse:  { name: "لعنة",  glyph: "☠" }
};

/* ---------------- المقاتلون ---------------- */
const HEROES = {
  warrior: {
    id: "warrior", name: "المحارب", title: "سيف الصحراء", glyph: "⚔️", color: "#e0644a",
    hp: 80, energy: 3, relic: "sandShield",
    desc: "ضربات ثقيلة ودرع صلب. يتحمّل أكثر مما يتحمّل أي مقاتل آخر، وينهي المعارك ببطء لكن بثبات.",
    style: "قوة ودرع",
    deck: ["strike","strike","strike","strike","strike","defend","defend","defend","defend","doubleTap"]
  },
  mage: {
    id: "mage", name: "الحكيم", title: "حكيم النيل", glyph: "🔮", color: "#5aa9e6",
    hp: 68, energy: 3, relic: "nileCharm",
    desc: "سموم ونيران وسحب بطاقات. هشّ الجسد لكنه يذيب الأعداء الكبار من الداخل قبل أن يصلوا إليه.",
    style: "سم وسحر",
    deck: ["spark","spark","spark","spark","ward","ward","ward","ward","curseOfNile","insight"]
  },
  rogue: {
    id: "rogue", name: "الظل", title: "سارق الليل", glyph: "🗡️", color: "#9b7ae0",
    hp: 72, energy: 3, relic: "nightRing",
    desc: "طعنات سريعة وسموم وسحب بطاقات. يلعب بطاقات أكثر في الدور الواحد، ويقتل قبل أن يُقتل.",
    style: "سرعة وسم",
    deck: ["stab","stab","stab","stab","stab","dodge","dodge","dodge","dodge","quickDraw","shadowStep"]
  }
};

/* ---------------- البطاقات ---------------- */
const CARDS = {};
function C(def){ CARDS[def.id] = def; }

/* أداة: رقم معدَّل للعرض */
function dv(g, n){ return g && g.calcAtk ? "<b>" + g.calcAtk(n) + "</b>" : "<b>" + n + "</b>"; }
function bv(g, n){ return g && g.calcBlock ? "<b>" + g.calcBlock(n) + "</b>" : "<b>" + n + "</b>"; }

/* ---------- أساسية ---------- */
C({ id:"strike", name:"ضربة", type:"attack", cost:1, rarity:"basic", hero:"any", target:"enemy", glyph:"🗡️",
  text:(l,g)=>{const d=6+(l?3:0);return "ألحق " + dv(g,d) + " ضرر.";},
  play:(g,t,l)=>{ g.atk(t, 6+(l?3:0)); } });

C({ id:"defend", name:"درع", type:"skill", cost:1, rarity:"basic", hero:"any", target:"none", glyph:"🛡️",
  text:(l,g)=>{const b=5+(l?3:0);return "اكسب " + bv(g,b) + " درعاً.";},
  play:(g,t,l)=>{ g.block(5+(l?3:0)); } });

C({ id:"spark", name:"شرارة", type:"attack", cost:1, rarity:"basic", hero:"mage", target:"enemy", glyph:"✨",
  text:(l,g)=>{const d=5+(l?3:0);return "ألحق " + dv(g,d) + " ضرر.";},
  play:(g,t,l)=>{ g.atk(t, 5+(l?3:0)); } });

C({ id:"ward", name:"حاجز", type:"skill", cost:1, rarity:"basic", hero:"mage", target:"none", glyph:"🔷",
  text:(l,g)=>{const b=5+(l?3:0);return "اكسب " + bv(g,b) + " درعاً.";},
  play:(g,t,l)=>{ g.block(5+(l?3:0)); } });

C({ id:"stab", name:"طعنة", type:"attack", cost:1, rarity:"basic", hero:"rogue", target:"enemy", glyph:"🔪",
  text:(l,g)=>{const d=6+(l?3:0);return "ألحق " + dv(g,d) + " ضرر.";},
  play:(g,t,l)=>{ g.atk(t, 6+(l?3:0)); } });

C({ id:"dodge", name:"تفادي", type:"skill", cost:1, rarity:"basic", hero:"rogue", target:"none", glyph:"💨",
  text:(l,g)=>{const b=5+(l?3:0);return "اكسب " + bv(g,b) + " درعاً.";},
  play:(g,t,l)=>{ g.block(5+(l?3:0)); } });

/* ---------- هجمات مشتركة ---------- */
C({ id:"whirlwind", name:"إعصار", type:"attack", cost:1, rarity:"common", hero:"any", target:"none", glyph:"🌀",
  text:(l,g)=>{const d=5+(l?2:0);return "ألحق " + dv(g,d) + " ضرراً لكل الأعداء.";},
  play:(g,t,l)=>{ g.atkAll(5+(l?2:0)); } });


C({ id:"sirocco", name:"سموم الصحراء", type:"attack", cost:1, rarity:"uncommon", hero:"any", target:"enemy", glyph:"🌪️",
  text:(l,g)=>{const d=4+(l?2:0),q=4+(l?2:0);return "ألحق " + dv(g,d) + " ضرراً و" + q + " <span class=\'kw\'>سم</span>.";},
  play:(g,t,l)=>{ g.atk(t,4+(l?2:0)); g.status(t,"poison",4+(l?2:0)); } });

C({ id:"mirageWall", name:"سراب", type:"skill", cost:1, rarity:"common", hero:"any", target:"none", glyph:"🌫️",
  text:(l,g)=>{const b=7+(l?3:0);return "اكسب " + bv(g,b) + " درعاً واسحب بطاقة.";},
  play:(g,t,l)=>{ g.block(7+(l?3:0)); g.draw(1); } });

C({ id:"oasisRest", name:"واحة", type:"skill", cost:1, rarity:"uncommon", hero:"any", target:"none", glyph:"🌴", exhaust:true,
  text:(l,g)=>{const h=6+(l?3:0);return "استعد " + h + " نقطة حياة. <span class=\'kw\'>استنفاد</span>.";},
  play:(g,t,l)=>{ g.heal(6+(l?3:0)); } });

C({ id:"sandstorm", name:"عاصفة رملية", type:"attack", cost:2, rarity:"rare", hero:"any", target:"none", glyph:"🏜️",
  text:(l,g)=>{const d=8+(l?3:0);return "ألحق " + dv(g,d) + " ضرراً لكل الأعداء و2 <span class=\'kw\'>ضعف</span>.";},
  play:(g,t,l)=>{ g.atkAll(8+(l?3:0)); g.statusAll("weak",2); } });


C({ id:"woundedFury", name:"غضب الجريح", type:"attack", cost:1, rarity:"uncommon", hero:"any", target:"enemy", glyph:"🔥",
  text:(l,g)=>{const d=4+Math.floor(((g.run.maxHp-g.run.hp))/8)+(l?3:0);return "ألحق " + dv(g,d) + " ضرراً، ويزيد 1 لكل 8 حياة تفقدها.";},
  play:(g,t,l)=>{ g.atk(t, 4+Math.floor(((g.run.maxHp-g.run.hp))/8)+(l?3:0)); } });

C({ id:"reclaim", name:"استرجاع", type:"skill", cost:1, rarity:"uncommon", hero:"any", target:"none", glyph:"♻️", exhaust:true,
  text:(l,g)=> "أعد بطاقة عشوائية من المهملات إلى يدك. <span class=\'kw\'>استنفاد</span>.",
  play:(g,t,l)=>{ const c=g.combat; if(c && c.discard && c.discard.length){ const i=Math.floor(Math.random()*c.discard.length); const card=c.discard.splice(i,1)[0]; if(card) c.hand.push(card); } } });

C({ id:"thunderclap", name:"قصف الرعد", type:"attack", cost:1, rarity:"uncommon", hero:"any", target:"none", glyph:"⚡",
  text:(l)=>{const d=4+(l?2:0);return "ألحق <b>"+d+"</b> ضرراً لكل الأعداء وطبّق <span class='kw'>وهن</span> 1"+(l?" لكل عدو.":" عليهم.");},
  play:(g,t,l)=>{ g.atkAll(4+(l?2:0)); g.statusAll("weak", 1); } });

C({ id:"secondWind", name:"نفس ثانٍ", type:"skill", cost:1, rarity:"common", hero:"any", target:"none", glyph:"🌬️", exhaust:true,
  text:(l)=> "استعد <b>"+(6+(l?4:0))+"</b> نقاط حياة.<br><span class='kw'>استنفاد</span>.",
  play:(g,t,l)=>{ g.heal(6+(l?4:0)); } });

C({ id:"ironResolve", name:"عزيمة", type:"skill", cost:1, rarity:"common", hero:"any", target:"none", glyph:"🗿",
  text:(l,g)=> "اكسب " + bv(g,4+(l?2:0)) + " درعاً واسحب بطاقة.",
  play:(g,t,l)=>{ g.block(4+(l?2:0)); g.draw(1); } });

C({ id:"nileFlood", name:"فيضان النيل", type:"attack", cost:2, rarity:"uncommon", hero:"any", target:"enemy", glyph:"🌊",
  text:(l,g)=>{const d=10+(l?4:0);return "ألحق " + dv(g,d) + " ضرراً وطبّق <span class='kw'>هشاشة</span> 2.";},
  play:(g,t,l)=>{ g.atk(t, 10+(l?4:0)); g.status(t,"vuln",2); } });

C({ id:"sandVeil", name:"حجاب الرمال", type:"skill", cost:1, rarity:"common", hero:"any", target:"none", glyph:"🏜️",
  text:(l,g)=> "اكسب " + bv(g,7+(l?3:0)) + " درعاً واسحب بطاقة.",
  play:(g,t,l)=>{ g.block(7+(l?3:0)); g.draw(1); } });

C({ id:"sunGift", name:"عطية الشمس", type:"skill", cost:0, rarity:"rare", hero:"any", target:"none", glyph:"☀️", exhaust:true,
  text:(l)=> "اكسب <b>" + (1+(l?1:0)) + "</b> طاقة واسحب <b>" + (1+(l?1:0)) + "</b> بطاقة.<br><span class='kw'>استنفاد</span>.",
  play:(g,t,l)=>{ g.energy(1+(l?1:0)); g.draw(1+(l?1:0)); } });

/* ---------- المحارب ---------- */
C({ id:"doubleTap", name:"ضربتان", type:"attack", cost:1, rarity:"basic", hero:"warrior", target:"enemy", glyph:"⚔️",
  text:(l,g)=>{const d=4+(l?2:0);return "ألحق " + dv(g,d) + " ضرراً مرتين.";},
  play:(g,t,l)=>{ g.atk(t, 4+(l?2:0)); g.atk(t, 4+(l?2:0)); } });

C({ id:"heavyBlow", name:"ضربة ثقيلة", type:"attack", cost:2, rarity:"common", hero:"warrior", target:"enemy", glyph:"🔨",
  text:(l,g)=>{const d=14+(l?5:0);return "ألحق " + dv(g,d) + " ضرراً.";},
  play:(g,t,l)=>{ g.atk(t, 14+(l?5:0)); } });

C({ id:"bash", name:"رضّة", type:"attack", cost:2, rarity:"common", hero:"warrior", target:"enemy", glyph:"🪓",
  text:(l,g)=>{const d=9+(l?3:0);return "ألحق " + dv(g,d) + " ضرراً وطبّق <span class='kw'>هشاشة</span> "+(2+(l?1:0))+".";},
  play:(g,t,l)=>{ g.atk(t, 9+(l?3:0)); g.status(t,"vuln",2+(l?1:0)); } });

C({ id:"ironWall", name:"جدار حديد", type:"skill", cost:2, rarity:"common", hero:"warrior", target:"none", glyph:"🧱",
  text:(l,g)=> "اكسب " + bv(g,12+(l?5:0)) + " درعاً.",
  play:(g,t,l)=>{ g.block(12+(l?5:0)); } });

C({ id:"cleave", name:"شقّ", type:"attack", cost:1, rarity:"uncommon", hero:"warrior", target:"none", glyph:"🪃",
  text:(l,g)=>{const d=8+(l?3:0);return "ألحق " + dv(g,d) + " ضرراً لكل الأعداء.";},
  play:(g,t,l)=>{ g.atkAll(8+(l?3:0)); } });

C({ id:"shieldBash", name:"صدّة بالدرع", type:"attack", cost:1, rarity:"uncommon", hero:"warrior", target:"enemy", glyph:"🛡️",
  text:(l)=> "ألحق <b>5</b> نقاط ضرر زائداً درعك الحالي"+(l?" مضروباً في 1.5":"")+". لا يزيد عن 24.",
  play:(g,t,l)=>{ const b=g.combat.player.block; g.raw(t, Math.min(24, 5 + Math.floor(b*(l?1.5:1)))); } });

C({ id:"sandBlade", name:"شفرة الرمل", type:"attack", cost:1, rarity:"uncommon", hero:"any", target:"enemy", glyph:"🗡️",
  text:(l,g)=>{ const per=(l?4:2); if(!(g && g.combat && g.combat.phase === "player")) return "ألحق " + per + " ضرراً لكل بطاقة تبقى في يدك بعد لعبها."; const n=Math.max(1,(g.combat.hand||[]).length-1); return "ألحق <b>" + Math.max(1,n*per) + "</b> ضرراً (" + per + " لكل بطاقة تبقى في يدك)."; },
  play:(g,t,l)=>{ const n=(g.combat.hand||[]).length; const per=(l?4:2); g.atk(t, Math.max(1, n*per)); } });

C({ id:"battleCry", name:"صيحة الحرب", type:"power", cost:1, rarity:"uncommon", hero:"warrior", target:"none", glyph:"📢",
  text:(l)=> "اكسب <span class='kw'>قوة</span> "+(2+(l?1:0))+" بشكل دائم.",
  play:(g,t,l)=>{ g.status("player","str",2+(l?1:0)); } });

C({ id:"fortify", name:"تحصين", type:"power", cost:2, rarity:"uncommon", hero:"warrior", target:"none", glyph:"🏰",
  text:(l)=> "اكسب <span class='kw'>رشاقة</span> "+(2+(l?1:0))+" بشكل دائم.",
  play:(g,t,l)=>{ g.status("player","dex",2+(l?1:0)); } });

C({ id:"riposte", name:"ردّ الضربة", type:"power", cost:2, rarity:"rare", hero:"warrior", target:"none", glyph:"🌵",
  text:(l)=> "اكسب <span class='kw'>أشواك</span> "+(3+(l?2:0))+" بشكل دائم.",
  play:(g,t,l)=>{ g.status("player","thorns",3+(l?2:0)); } });

C({ id:"execute", name:"إعدام", type:"attack", cost:2, rarity:"rare", hero:"warrior", target:"enemy", glyph:"⚰️", exhaust:true,
  text:(l,g)=>{const d=22+(l?8:0);return "ألحق " + dv(g,d) + " ضرراً.<br><span class='kw'>استنفاد</span>.";},
  play:(g,t,l)=>{ g.atk(t, 22+(l?8:0)); } });

C({ id:"bloodRush", name:"اندفاع الدم", type:"skill", cost:0, rarity:"uncommon", hero:"warrior", target:"none", glyph:"🩸",
  text:(l)=> "افقد <b>3</b> نقاط حياة، واسحب "+(2+(l?1:0))+" بطاقات.",
  play:(g,t,l)=>{ g.loseHp(3); g.draw(2+(l?1:0)); } });

C({ id:"unbreakable", name:"لا يُكسر", type:"power", cost:2, rarity:"rare", hero:"warrior", target:"none", glyph:"🪨",
  text:(l)=> "في بداية كل دور، اكسب <b>"+(4+(l?2:0))+"</b> درعاً.",
  play:(g,t,l)=>{ g.addPower({ id:"unbreakable", name:"لا يُكسر", glyph:"🪨", turnStart:(c)=>c.block(4+(l?2:0)) }); } });

/* ---------- الحكيم ---------- */
C({ id:"curseOfNile", name:"لعنة النيل", type:"skill", cost:1, rarity:"basic", hero:"mage", target:"enemy", glyph:"🐍",
  text:(l)=> "طبّق <span class='kw'>سم</span> "+(5+(l?3:0))+" على العدو.",
  play:(g,t,l)=>{ g.status(t,"poison",5+(l?3:0)); } });

C({ id:"insight", name:"بصيرة", type:"skill", cost:1, rarity:"basic", hero:"mage", target:"none", glyph:"👁️",
  text:(l,g)=> "اسحب "+(2+(l?1:0))+" بطاقات واكسب " + bv(g,3) + " درعاً.",
  play:(g,t,l)=>{ g.draw(2+(l?1:0)); g.block(3); } });

C({ id:"flameLance", name:"رمح اللهب", type:"attack", cost:2, rarity:"common", hero:"mage", target:"enemy", glyph:"🔥",
  text:(l,g)=>{const d=10+(l?3:0);return "ألحق " + dv(g,d) + " ضرراً وطبّق <span class='kw'>حرق</span> "+(3+(l?1:0))+".";},
  play:(g,t,l)=>{ g.atk(t,10+(l?3:0)); g.status(t,"burn",3+(l?1:0)); } });

C({ id:"frostNova", name:"موجة صقيع", type:"skill", cost:1, rarity:"uncommon", hero:"mage", target:"none", glyph:"❄️",
  text:(l)=> "طبّق <span class='kw'>وهن</span> "+(2+(l?1:0))+" على كل الأعداء، واكسب <b>4</b> درعاً.",
  play:(g,t,l)=>{ g.statusAll("weak",2+(l?1:0)); g.block(4); } });

C({ id:"arcanePower", name:"قوة سحرية", type:"power", cost:1, rarity:"uncommon", hero:"mage", target:"none", glyph:"🔮",
  text:(l)=> "اكسب <span class='kw'>قوة</span> "+(2+(l?1:0))+" بشكل دائم.",
  play:(g,t,l)=>{ g.status("player","str",2+(l?1:0)); } });

C({ id:"manaSurge", name:"فيض الطاقة", type:"skill", cost:0, rarity:"uncommon", hero:"mage", target:"none", glyph:"💠", exhaust:true,
  text:(l)=> "اكسب <b>"+(2+(l?1:0))+"</b> طاقة.<br><span class='kw'>استنفاد</span>.",
  play:(g,t,l)=>{ g.energy(2+(l?1:0)); } });

C({ id:"barrier", name:"حاجز سحري", type:"skill", cost:2, rarity:"common", hero:"mage", target:"none", glyph:"🔰",
  text:(l,g)=> "اكسب " + bv(g,11+(l?5:0)) + " درعاً.",
  play:(g,t,l)=>{ g.block(11+(l?5:0)); } });

C({ id:"hexBolt", name:"سهم اللعنة", type:"attack", cost:1, rarity:"common", hero:"mage", target:"enemy", glyph:"🪶",
  text:(l,g)=>{const d=7+(l?2:0);return "ألحق " + dv(g,d) + " ضرراً. إن كان العدو مسموماً، ألحق <b>"+(5+(l?2:0))+"</b> ضرراً إضافياً.";},
  play:(g,t,l)=>{ g.atk(t,7+(l?2:0)); if(t.statuses.poison>0) g.raw(t,5+(l?2:0)); } });

C({ id:"drain", name:"امتصاص", type:"attack", cost:2, rarity:"uncommon", hero:"mage", target:"enemy", glyph:"🩸",
  text:(l,g)=>{const d=9+(l?3:0);return "ألحق " + dv(g,d) + " ضرراً واستعد <b>"+(5+(l?3:0))+"</b> نقاط حياة.";},
  play:(g,t,l)=>{ g.atk(t,9+(l?3:0)); g.heal(5+(l?3:0)); } });

C({ id:"stormCall", name:"استدعاء العاصفة", type:"attack", cost:2, rarity:"rare", hero:"mage", target:"none", glyph:"🌩️",
  text:(l,g)=> "ألحق <b>"+(4+(l?2:0))+"</b> ضرراً <b>"+(3+(l?1:0))+"</b> مرات على أعداء عشوائيين.",
  play:(g,t,l)=>{ for(let i=0;i<3+(l?1:0);i++){ const e=g.randomEnemy(); if(e) g.atk(e,4+(l?2:0)); } } });

C({ id:"nileBlessing", name:"بركة النيل", type:"skill", cost:1, rarity:"rare", hero:"mage", target:"none", glyph:"💧", exhaust:true,
  text:(l)=> "استعد <b>"+(12+(l?7:0))+"</b> نقطة حياة.<br><span class='kw'>استنفاد</span>.",
  play:(g,t,l)=>{ g.heal(12+(l?7:0)); } });

C({ id:"timeWarp", name:"ليّ الزمن", type:"skill", cost:3, rarity:"rare", hero:"mage", target:"none", glyph:"⏳", exhaust:true,
  text:(l)=> "اسحب <b>3</b> بطاقات واكسب <b>"+(2+(l?1:0))+"</b> طاقة.<br><span class='kw'>استنفاد</span>.",
  play:(g,t,l)=>{ g.draw(3); g.energy(2+(l?1:0)); } });

C({ id:"plagueCloud", name:"سحابة الطاعون", type:"power", cost:2, rarity:"rare", hero:"mage", target:"none", glyph:"☁️",
  text:(l)=> "في نهاية كل دور، طبّق <span class='kw'>سم</span> "+(2+(l?1:0))+" على كل الأعداء.",
  play:(g,t,l)=>{ g.addPower({ id:"plagueCloud", name:"سحابة الطاعون", glyph:"☁️", turnEnd:(c)=>{ c.aliveEnemies().forEach(e=>c.status(e,"poison",2+(l?1:0))); } }); } });

/* ---------- الظل ---------- */
C({ id:"quickDraw", name:"سحب سريع", type:"skill", cost:1, rarity:"basic", hero:"rogue", target:"none", glyph:"🃏",
  text:(l)=> l ? "اسحب 3 بطاقات." : "اسحب بطاقتين.",
  play:(g,t,l)=>{ g.draw(2+(l?1:0)); } });

C({ id:"shadowStep", name:"خطوة الظل", type:"skill", cost:1, rarity:"basic", hero:"rogue", target:"none", glyph:"🌑",
  text:(l,g)=> "اكسب " + bv(g,4+(l?2:0)) + " درعاً واسحب بطاقة.",
  play:(g,t,l)=>{ g.block(4+(l?2:0)); g.draw(1); } });

C({ id:"poisonBlade", name:"نصل السم", type:"attack", cost:1, rarity:"common", hero:"rogue", target:"enemy", glyph:"🗡️",
  text:(l,g)=>{const d=4+(l?2:0);return "ألحق " + dv(g,d) + " ضرراً وطبّق <span class='kw'>سم</span> "+(3+(l?2:0))+".";},
  play:(g,t,l)=>{ g.atk(t,4+(l?2:0)); g.status(t,"poison",3+(l?2:0)); } });

C({ id:"fanOfKnives", name:"مروحة سكاكين", type:"attack", cost:1, rarity:"common", hero:"rogue", target:"none", glyph:"🔪",
  text:(l,g)=> "ألحق <b>"+(3+(l?1:0))+"</b> ضرراً على أعداء عشوائيين <b>3</b> مرات.",
  play:(g,t,l)=>{ for(let i=0;i<3;i++){ const e=g.randomEnemy(); if(e) g.atk(e,3+(l?1:0)); } } });

C({ id:"backstab", name:"طعنة الغدر", type:"attack", cost:0, rarity:"uncommon", hero:"rogue", target:"enemy", glyph:"🩸", exhaust:true,
  text:(l,g)=>{const d=8+(l?4:0);return "ألحق " + dv(g,d) + " ضرراً.<br><span class='kw'>استنفاد</span>.";},
  play:(g,t,l)=>{ g.atk(t,8+(l?4:0)); } });

C({ id:"smokeBomb", name:"قنبلة دخان", type:"skill", cost:1, rarity:"common", hero:"rogue", target:"none", glyph:"💨",
  text:(l,g)=> "اكسب " + bv(g,8+(l?3:0)) + " درعاً وطبّق <span class='kw'>وهن</span> 1 على كل الأعداء.",
  play:(g,t,l)=>{ g.block(8+(l?3:0)); g.statusAll("weak",1); } });

C({ id:"adrenaline", name:"أدرينالين", type:"skill", cost:0, rarity:"uncommon", hero:"rogue", target:"none", glyph:"⚡", exhaust:true,
  text:(l)=> "اكسب <b>1</b> طاقة واسحب <b>"+(1+(l?1:0))+"</b> بطاقة.<br><span class='kw'>استنفاد</span>.",
  play:(g,t,l)=>{ g.energy(1); g.draw(1+(l?1:0)); } });

C({ id:"deadlyPoison", name:"سم قاتل", type:"skill", cost:2, rarity:"uncommon", hero:"rogue", target:"enemy", glyph:"🧪",
  text:(l)=> "طبّق <span class='kw'>سم</span> "+(9+(l?4:0))+" على العدو.",
  play:(g,t,l)=>{ g.status(t,"poison",9+(l?4:0)); } });

C({ id:"bladeDance", name:"رقصة النصال", type:"attack", cost:1, rarity:"uncommon", hero:"rogue", target:"enemy", glyph:"💃",
  text:(l,g)=>{const d=4+(l?2:0);return "ألحق " + dv(g,d) + " ضرراً مرتين. إن قتل العدو، اكسب <b>1</b> طاقة.";},
  play:(g,t,l)=>{ const before=t.hp; g.atk(t,4+(l?2:0)); g.atk(t,4+(l?2:0)); if(t.hp<=0 && before>0) g.energy(1); } });

C({ id:"assassinate", name:"اغتيال", type:"attack", cost:2, rarity:"rare", hero:"rogue", target:"enemy", glyph:"☠️",
  text:(l,g)=>{const d=14+(l?5:0);return "ألحق " + dv(g,d) + " ضرراً. إن كان العدو يعاني من <span class='kw'>سم</span> أو <span class='kw'>وهن</span>، ألحق <b>"+(7+(l?3:0))+"</b> ضرراً إضافياً.";},
  play:(g,t,l)=>{ g.atk(t,14+(l?5:0)); if(t.statuses.poison>0||t.statuses.weak>0) g.raw(t,7+(l?3:0)); } });

C({ id:"vanish", name:"تلاشي", type:"skill", cost:1, rarity:"uncommon", hero:"rogue", target:"none", glyph:"🌫️", exhaust:true,
  text:(l,g)=> "اكسب " + bv(g,12+(l?5:0)) + " درعاً.<br><span class='kw'>استنفاد</span>.",
  play:(g,t,l)=>{ g.block(12+(l?5:0)); } });

C({ id:"thiefGift", name:"هدية السارق", type:"skill", cost:1, rarity:"common", hero:"rogue", target:"none", glyph:"💰", exhaust:true,
  text:(l)=> "اكسب <b>"+(14+(l?8:0))+"</b> ذهباً.<br><span class='kw'>استنفاد</span>.",
  play:(g,t,l)=>{ g.gold(14+(l?8:0)); } });

C({ id:"shadowMaster", name:"سيد الظلال", type:"power", cost:2, rarity:"rare", hero:"rogue", target:"none", glyph:"🌘",
  text:(l)=> "كلما لعبت بطاقة هجوم، اكسب <b>1</b> درعاً"+(l?" (2 درع)":"")+".",
  play:(g,t,l)=>{ const n=l?2:1; g.addPower({ id:"shadowMaster", name:"سيد الظلال", glyph:"🌘", cardPlayed:(c,card)=>{ if(card.type==="attack") c.block(n); } }); } });

/* ---------- بطاقات محايدة ---------- */
C({ id:"berserk", name:"جنون القتال", type:"power", cost:0, rarity:"uncommon", hero:"any", target:"none", glyph:"😤",
  text:(l)=> "اكسب <span class='kw'>قوة</span> "+(3+(l?1:0))+". ابدأ كل دور بفقدان <b>2</b> نقاط حياة.",
  play:(g,t,l)=>{ g.status("player","str",3+(l?1:0)); g.addPower({ id:"berserk", name:"جنون القتال", glyph:"😤", turnStart:(c)=>c.loseHp(2) }); } });

C({ id:"goldRush", name:"اندفاع الذهب", type:"skill", cost:1, rarity:"common", hero:"any", target:"none", glyph:"🪙", exhaust:true,
  text:(l)=> "اكسب <b>"+(22+(l?12:0))+"</b> ذهباً.<br><span class='kw'>استنفاد</span>.",
  play:(g,t,l)=>{ g.gold(22+(l?12:0)); } });

C({ id:"battleFocus", name:"تركيز القتال", type:"power", cost:2, rarity:"rare", hero:"any", target:"none", glyph:"🎯",
  text:(l)=> "في بداية كل دور، اسحب "+(l?"بطاقتين إضافيتين":"بطاقة إضافية أخرى")+".",
  play:(g,t,l)=>{ g.addPower({ id:"battleFocus", name:"تركيز القتال", glyph:"🎯", turnStart:(c)=>c.draw(l?2:1) }); } });

C({ id:"siphon", name:"نزف", type:"attack", cost:1, rarity:"uncommon", hero:"any", target:"enemy", glyph:"🩹",
  text:(l,g)=>{const d=6+(l?2:0);return "ألحق " + dv(g,d) + " ضرراً واستعد <b>3</b> نقاط حياة.";},
  play:(g,t,l)=>{ g.atk(t,6+(l?2:0)); g.heal(3); } });

C({ id:"purge", name:"تطهير", type:"skill", cost:1, rarity:"uncommon", hero:"any", target:"none", glyph:"🕯️", exhaust:true,
  text:(l)=> "أزل كل التأثيرات السلبية عنك واستعد <b>"+(4+(l?3:0))+"</b> نقاط حياة.",
  play:(g,t,l)=>{ ["vuln","weak","poison","burn"].forEach(k=>g.combat.player.statuses[k]=0); g.heal(4+(l?3:0)); } });

/* ---------- لعنات ---------- */
C({ id:"curseSloth", name:"لعنة التثاقل", type:"curse", cost:-1, rarity:"curse", hero:"any", target:"none", glyph:"🕸️", unplayable:true,
  text:()=> "لا تُلعب. تحتل مكاناً في يدك.",
  play:()=>{} });

C({ id:"cursePain", name:"لعنة الألم", type:"curse", cost:-1, rarity:"curse", hero:"any", target:"none", glyph:"💔", unplayable:true,
  text:()=> "لا تُلعب. إن بقيت في يدك في نهاية الدور، افقد <b>2</b> نقاط حياة.",
  play:()=>{} });

/* ---------------- الآثار ---------------- */
const RELICS = {};
function R(def){ RELICS[def.id] = def; }

R({ id:"sandShield", name:"درع الصحراء", glyph:"🛡️", rarity:"basic",
  desc:"ابدأ كل معركة بـ 4 درع.",
  combatStart:(g)=> g.block(4) });
R({ id:"nileCharm", name:"تعويذة النيل", glyph:"🐍", rarity:"basic",
  desc:"ابدأ كل معركة بتطبيق 2 سم على كل الأعداء.",
  combatStart:(g)=> g.aliveEnemies().forEach(e=>g.status(e,"poison",2)) });
R({ id:"nightRing", name:"خاتم الليل", glyph:"💍", rarity:"basic",
  desc:"اسحب بطاقة إضافية في أول دور من كل معركة.",
  combatStart:(g)=> g.draw(1) });
R({ id:"falconPendant", name:"قلادة الصقر", glyph:"🦅", rarity:"common",
  desc:"في الدور الأول من كل معركة، اكسب طاقة إضافية.",
  startEnergy:1 });
R({ id:"bloodAmulet", name:"تميمة الدم", glyph:"🩸", rarity:"common",
  desc:"عند قتل عدو، استعد 4 نقاط حياة.",
  enemyKilled:(g)=> g.heal(4) });
R({ id:"coinPurse", name:"كيس النقود", glyph:"👛", rarity:"common",
  desc:"اكسب 12 ذهباً إضافية بعد كل معركة.",
  combatEnd:(g)=> { g.run.gold += 12; } });
R({ id:"whetstone", name:"مسنّ السيف", glyph:"🪨", rarity:"common",
  desc:"ابدأ كل معركة بقوة 2.",
  combatStart:(g)=> g.status("player","str",2) });
R({ id:"snakeRing", name:"خاتم الأفعى", glyph:"💚", rarity:"common",
  desc:"في بداية كل معركة، طبّق 1 سم على كل الأعداء واسحب بطاقة.",
  combatStart:(g)=> { g.aliveEnemies().forEach(e=>g.status(e,"poison",1)); g.draw(1); } });
R({ id:"ironBelt", name:"حزام حديدي", glyph:"🥋", rarity:"common",
  desc:"زد حياة قصوى بمقدار 10 عند الالتقاط.",
  onPickup:(run)=> { run.maxHp += 10; run.hp += 10; } });
R({ id:"thornCloak", name:"عباءة الأشواك", glyph:"🌵", rarity:"uncommon",
  desc:"ابدأ كل معركة بشوكتين.",
  combatStart:(g)=> g.status("player","thorns",2) });
R({ id:"goldIdol", name:"صنم الذهب", glyph:"🗿", rarity:"uncommon",
  desc:"تحصل على 30% ذهب إضافي من كل مصدر.",
  goldMod:0.3 });
R({ id:"scarab", name:"جعران الحظ", glyph:"🪲", rarity:"uncommon",
  desc:"اسحب بطاقة إضافية في بداية كل دور.",
  turnStartDraw:1 });
R({ id:"oldMirror", name:"مرآة قديمة", glyph:"🪞", rarity:"uncommon",
  desc:"أول مرة تتلقى ضرراً في المعركة، يتلقى المهاجم نفس الضرر.",
  combatStart:(g)=> g.addPower({ id:"oldMirror", name:"مرآة قديمة", glyph:"🪞", firstHit:(c,dmg,src)=> { if(src) c.raw(src, dmg); } }) });
R({ id:"incense", name:"بخور الصحراء", glyph:"🕯️", rarity:"uncommon",
  desc:"في بداية كل دور، استعد 2 نقاط حياة.",
  turnStartHeal:2 });
R({ id:"warHorn", name:"قرن الحرب", glyph:"📯", rarity:"uncommon",
  desc:"ابدأ كل معركة بقوة 1.",
  combatStart:(g)=> g.status("player","str",1) });
R({ id:"emberStone", name:"حجر الجمر", glyph:"🔥", rarity:"uncommon",
  desc:"هجماتك تطبّق 1 حرق.",
  attackBurn:1 });
R({ id:"tombKey", name:"مفتاح المقبرة", glyph:"🗝️", rarity:"rare",
  desc:"مكافآت المعارك تعرض 4 بطاقات بدل 3.",
  rewardCards:1 });
R({ id:"silverScale", name:"ميزان فضي", glyph:"⚖️", rarity:"rare",
  desc:"كل بطاقة تلعبها في الدور الأول تكلف 1 طاقة أقل.",
  firstTurnDiscount:1 });
R({ id:"hourglass", name:"ساعة الرمل", glyph:"⏳", rarity:"rare",
  desc:"زد طاقتك القصوى بمقدار 1.",
  onPickup:(run)=> { run.maxEnergy += 1; } });
R({ id:"pharaohSeal", name:"ختم الفرعون", glyph:"🔱", rarity:"rare",
  desc:"كل 3 بطاقات تلعبها، ألحق 4 ضرر لكل الأعداء.",
  counterAttack:4 });
R({ id:"glassEye", name:"عين زجاجية", glyph:"👁️", rarity:"rare",
  desc:"في بداية كل معركة، اكسب 2 رشاقة.",
  combatStart:(g)=> g.status("player","dex",2) });
R({ id:"eternalFlame", name:"اللهب الأبدي", glyph:"🕯", rarity:"rare",
  desc:"في نهاية كل دور، ألحق 3 ضرر لكل الأعداء.",
  turnEndDamage:3 });


R({ id:"sandBottle", name:"قارورة الرمال", glyph:"🏺", rarity:"common",
  desc:"ابدأ كل معركة بسحب بطاقة إضافية و3 درع.",
  combatStart:(g)=> { g.draw(1); g.block(3); } });
R({ id:"wardenSeal", name:"ختم الحارس", glyph:"🔖", rarity:"uncommon",
  desc:"كل عدو تقتله يمنحك 5 درع.",
  enemyKilled:(g)=> g.block(5) });
R({ id:"pharaohCrown", name:"تاج الفرعون", glyph:"👑", rarity:"rare",
  desc:"زد طاقتك القصوى بمقدار 1، وابدأ كل معركة بقوة 1.",
  onPickup:(run)=> { run.maxEnergy += 1; },
  combatStart:(g)=> g.status("player","str",1) });

/* ---------------- الجرعات ---------------- */
const POTIONS = {};
function P(def){ POTIONS[def.id] = def; }

P({ id:"healPotion", name:"شراب الشفاء", glyph:"🧴", rarity:"common", target:"none",
  desc:"استعد 18 نقطة حياة.", use:(g)=>{ g.heal(18); } });
P({ id:"energyPotion", name:"شراب الطاقة", glyph:"⚗️", rarity:"common", target:"none",
  desc:"اكسب 2 طاقة.", use:(g)=>{ g.energy(2); } });
P({ id:"strengthPotion", name:"شراب القوة", glyph:"🥤", rarity:"uncommon", target:"none",
  desc:"اكسب قوة 3.", use:(g)=>{ g.status("player","str",3); } });
P({ id:"dexPotion", name:"شراب الرشاقة", glyph:"🍵", rarity:"uncommon", target:"none",
  desc:"اكسب رشاقة 3.", use:(g)=>{ g.status("player","dex",3); } });
P({ id:"blockPotion", name:"شراب الدرع", glyph:"🛡️", rarity:"common", target:"none",
  desc:"اكسب 15 درعاً.", use:(g)=>{ g.block(15); } });
P({ id:"poisonPotion", name:"قارورة السم", glyph:"☠️", rarity:"uncommon", target:"enemy",
  desc:"طبّق 8 سم على عدو.", use:(g,t)=>{ g.status(t,"poison",8); } });
P({ id:"firePotion", name:"قارورة النار", glyph:"🔥", rarity:"rare", target:"enemy",
  desc:"أوقع 22 ضرراً على عدو.", use:(g,t)=>{ g.raw(t,22); } });
P({ id:"drawPotion", name:"شراب البصيرة", glyph:"🔮", rarity:"common", target:"none",
  desc:"اسحب 3 بطاقات.", use:(g)=>{ g.draw(3); } });
P({ id:"bombPotion", name:"قنبلة صحراوية", glyph:"💣", rarity:"rare", target:"none",
  desc:"ألحق 14 ضرراً لكل الأعداء.", use:(g)=>{ g.aliveEnemies().forEach(e=>g.raw(e,14)); } });
P({ id:"regenPotion", name:"شراب التجدد", glyph:"🌿", rarity:"uncommon", target:"none",
  desc:"اكسب تجدد 4.", use:(g)=>{ g.status("player","regen",4); } });

P({ id:"reclaimPotion", name:"جرعة الاسترجاع", glyph:"♻️", rarity:"uncommon", target:"none",
  desc:"أعد بطاقة عشوائية من المستنفد إلى يدك.", use:(g)=>{ const c=g.combat; if(c && c.exhaust && c.exhaust.length){ const i=Math.floor(Math.random()*c.exhaust.length); const card=c.exhaust.splice(i,1)[0]; if(card) c.hand.push(card); } } });
P({ id:"fortressPotion", name:"جرعة الحصن", glyph:"🏯", rarity:"common", target:"none",
  desc:"اكسب 12 درعاً واسحب بطاقة.", use:(g)=>{ g.block(12); g.draw(1); } });


/* ---------------- الأعداء ---------------- */
const ENEMIES = {};
function E(def){ ENEMIES[def.id] = def; }

/* ----- الفصل الأول: الواحة المهجورة ----- */
E({ id:"sandScorpion", name:"عقرب الرمال", glyph:"🦂", hp:[26,30], tier:"normal", act:1,
  moves:{
    sting:{ name:"لدغة", dmg:7 },
    pinch:{ name:"قرصة مزدوجة", dmg:4, times:2 },
    venom:{ name:"سم", poison:3 },
    guard:{ name:"تحصّن", block:6 }
  },
  ai:(e,t,r)=> { const p = r(); if(e.turn%3===2) return "venom"; return p<0.55?"sting":p<0.8?"pinch":"guard"; } });

E({ id:"duneRat", name:"فأر الكثبان", glyph:"🐀", hp:[16,20], tier:"normal", act:1,
  moves:{ bite:{ name:"عضّة", dmg:6 }, gnaw:{ name:"قرض", dmg:3, times:2 }, hide:{ name:"اختباء", block:5 } },
  ai:(e,t,r)=> r()<0.7 ? "bite" : r()<0.6 ? "gnaw" : "hide" });

E({ id:"bandit", name:"قاطع طريق", glyph:"🥷", hp:[30,34], tier:"normal", act:1,
  moves:{
    slash:{ name:"ضربة سيف", dmg:9 },
    guard:{ name:"صدّ", block:8 },
    steal:{ name:"سلْب", dmg:6, weak:1 }
  },
  ai:(e,t,r)=> { const p=r(); return p<0.55?"slash":p<0.8?"steal":"guard"; } });

E({ id:"vulture", name:"نسر جارح", glyph:"🦅", hp:[22,26], tier:"normal", act:1,
  moves:{ peck:{ name:"نقر مزدوج", dmg:5, times:2 }, screech:{ name:"صراخ", dmg:4, weak:1 }, soar:{ name:"تحليق", str:2, block:4 } },
  ai:(e,t,r)=> { if(e.turn===0) return "soar"; const p=r(); return p<0.6?"peck":"screech"; } });

E({ id:"sandLizard", name:"سحلية الرمل", glyph:"🦎", hp:[28,32], tier:"normal", act:1,
  moves:{
    lash:{ name:"ذيل سريع", dmg:5, times:2 },
    bite:{ name:"عضّة", dmg:9 },
    harden:{ name:"تقشّر", block:7, str:1 }
  },
  ai:(e,t,r)=> { if(e.turn%4===3) return "harden"; return r()<0.5 ? "lash" : "bite"; } });

E({ id:"sandGolem", name:"رمل متحجر", glyph:"🗿", hp:[44,50], tier:"normal", act:1,
  moves:{ smash:{ name:"هرسة", dmg:14 }, harden:{ name:"تصلّب", block:12 }, quake:{ name:"زلزال", dmg:8, weak:1 } },
  ai:(e,t,r)=> { if(e.turn%3===0) return "harden"; return e.turn%3===2?"quake":"smash"; } });

E({ id:"banditChief", name:"زعيم القطاع", glyph:"🏴", hp:[64,70], tier:"elite", act:1,
  moves:{
    heavySlash:{ name:"ضربة قاضية", dmg:15 },
    rally:{ name:"حشد", str:2, block:8 },
    flurry:{ name:"وابل", dmg:5, times:3 }
  },
  ai:(e,t,r)=> { if(e.turn%4===1) return "rally"; const p=r(); return p<0.5?"heavySlash":"flurry"; } });

E({ id:"scorpionQueen", name:"ملكة العقارب", glyph:"🦂", hp:[60,66], tier:"elite", act:1,
  moves:{
    venomSpray:{ name:"رشّ السم", poison:6, dmg:4 },
    tail:{ name:"ضربة الذيل", dmg:13 },
    brood:{ name:"حماية الحضنة", block:10, poison:2 }
  },
  ai:(e,t,r)=> { if(e.turn%3===0) return "venomSpray"; return r()<0.6?"tail":"brood"; } });

E({ id:"gateKeeper", name:"حارس البوابة", glyph:"👹", hp:[92,98], tier:"boss", act:1,
  moves:{
    slam:{ name:"هرسة الأرض", dmg:17 },
    quake:{ name:"زلزلة", dmg:19, block:4 },
    fortify:{ name:"تحصين", block:16 },
    sandstorm:{ name:"عاصفة رملية", dmg:8, weak:2 },
    rage:{ name:"غضب", str:3, block:6 },
    press:{ name:"ضغط متزايد", dmg:10, str:2 }
  },
  ai:(e,t,r)=> {
    if(e.hp < e.maxHp*0.5 && !e.enraged) { e.enraged = true; return "rage"; }
    if(e.turn>=8 && e.turn%2===0) return "press";
    if(e.turn%4===0) return "fortify";
    const p=r();
    return p<0.5?"slam":p<0.78?"quake":"sandstorm";
  } });


E({ id:"sandWeaver", name:"حائك الرمال", glyph:"🕸️", hp:[34,40], tier:"normal", act:2,
  moves:{
    weave:{ name:"نسج", block:7, str:1 },
    lash:{ name:"جلد مزدوج", dmg:7, times:2 },
    snare:{ name:"شرك", dmg:5, weak:2 }
  },
  ai:(e,t,r)=> { if(e.turn%3===0) return "weave"; return r()<0.55?"lash":"snare"; } });

E({ id:"tombWarden", name:"حارس القبور", glyph:"⚱️", hp:[50,56], tier:"normal", act:2,
  moves:{
    slam:{ name:"هرسة", dmg:12 },
    brace:{ name:"تحصّن", block:10, heal:4 },
    doom:{ name:"نذير", vuln:2, dmg:6 }
  },
  ai:(e,t,r)=> { if(e.turn%4===2) return "brace"; return r()<0.5?"slam":"doom"; } });

E({ id:"dunePhantom", name:"طيف الكثبان", glyph:"🌫️", hp:[50,56], tier:"normal", act:3,
  moves:{
    phase:{ name:"تخلّل", block:8, str:1 },
    rend:{ name:"تمزيق", dmg:9, vuln:1 },
    blight:{ name:"عَفَن", poison:4 }
  },
  ai:(e,t,r)=> { if(e.turn%3===1) return "phase"; return r()<0.5?"rend":"blight"; } });

/* ----- الفصل الثاني: المدينة الغارقة ----- */
E({ id:"mummy", name:"مومياء", glyph:"🧟", hp:[40,46], tier:"normal", act:2,
  moves:{ smash:{ name:"ضربة ملفوفة", dmg:11 }, wither:{ name:"ذبول", weak:2, dmg:5 }, hex:{ name:"لعنة", curse:"curseSloth", dmg:5 } },
  ai:(e,t,r)=> { const p=r(); return p<0.45?"smash":p<0.75?"wither":"hex"; } });

E({ id:"croc", name:"تمساح النيل", glyph:"🐊", hp:[46,52], tier:"normal", act:2,
  moves:{ bite:{ name:"عضّة ساحقة", dmg:13 }, thrash:{ name:"تمزيق", dmg:6, times:2 }, armor:{ name:"جلد صلب", block:10 } },
  ai:(e,t,r)=> { if(e.turn%4===0) return "armor"; const p=r(); return p<0.5?"bite":"thrash"; } });

E({ id:"cultist", name:"كاهن الظلام", glyph:"🧙", hp:[36,42], tier:"normal", act:2,
  moves:{ chant:{ name:"ترتيل", str:2 }, darkBolt:{ name:"سهم مظلم", dmg:9 }, ritual:{ name:"طقس", block:8, str:1 } },
  ai:(e,t,r)=> { if(e.turn===0) return "chant"; const p=r(); return p<0.6?"darkBolt":"ritual"; } });

E({ id:"siltWraith", name:"شبح الطمي", glyph:"👻", hp:[38,44], tier:"normal", act:2,
  moves:{ drain:{ name:"نزف الحياة", dmg:8, heal:6 }, wail:{ name:"عويل", vuln:2, dmg:4 }, fade:{ name:"تلاشٍ", block:9 } },
  ai:(e,t,r)=> { const p=r(); return p<0.45?"drain":p<0.75?"wail":"fade"; } });

E({ id:"scarab", name:"جعران", glyph:"🪲", hp:[15,18], tier:"normal", act:2,
  moves:{ nip:{ name:"قضم", dmg:5 }, skitter:{ name:"تحصّن", block:4 } },
  ai:(e,t,r)=> r()<0.8 ? "nip" : "skitter" });

E({ id:"highPriest", name:"الكاهن الأكبر", glyph:"🧝", hp:[84,90], tier:"elite", act:2,
  moves:{ smite:{ name:"صعقة", dmg:16 }, bless:{ name:"بركة", str:3, block:10 }, mend:{ name:"شفاء", heal:14 }, doom:{ name:"نبوءة", curse:"cursePain", dmg:6 } },
  ai:(e,t,r)=> { if(e.hp < e.maxHp*0.4 && e.turn%2===0) return "mend"; const p=r(); return p<0.5?"smite":p<0.75?"doom":"bless"; } });

E({ id:"twinGuard", name:"حارس التوأم", glyph:"🛡️", hp:[62,70], tier:"elite", act:2,
  moves:{ strike:{ name:"ضربة رمح", dmg:11 }, wall:{ name:"جدار الدروع", block:11, allyBlock:5 }, brace:{ name:"تشكيل", dex:2, block:6 } },
  ai:(e,t,r)=> { if(e.turn%3===2) return "wall"; return r()<0.6?"strike":"brace"; } });

E({ id:"nileSerpent", name:"أفعى النيل", glyph:"🐍", hp:[138,148], tier:"boss", act:2,
  moves:{
    constrict:{ name:"عصر", dmg:16 },
    venom:{ name:"نفث السم", poison:8, dmg:5 },
    coil:{ name:"التفاف", block:15, dex:2 },
    wave:{ name:"موجة", dmg:10, weak:2 }
  },
  ai:(e,t,r)=> {
    if(e.turn%4===2) return "coil";
    if(e.hp < e.maxHp*0.5 && !e.enraged) { e.enraged=true; return "venom"; }
    const p=r();
    return p<0.45?"constrict":p<0.75?"wave":"venom";
  } });


E({ id:"mirageLord", name:"سيد السراب", glyph:"🌁", hp:[72,80], tier:"elite", act:2,
  moves:{
    veil:{ name:"حجاب", block:14, dex:2 },
    spear:{ name:"رمح السراب", dmg:13 },
    delusion:{ name:"توهيم", dmg:7, weak:2, vuln:1 }
  },
  ai:(e,t,r)=> { if(e.turn%4===0) return "veil"; return r()<0.5?"spear":"delusion"; } });

/* ----- الفصل الثالث: قصر الرمال ----- */

E({ id:"palaceLancer", name:"رمّاح القصر", glyph:"🔱", hp:[58,64], tier:"normal", act:3,
  moves:{
    thrust:{ name:"طعنة", dmg:11 },
    brace:{ name:"سند الرمح", block:9, str:1 },
    impale:{ name:"تسليخ", dmg:7, vuln:2 }
  },
  ai:(e,t,r)=> { if(e.turn%3===2) return "impale"; return r()<0.5?"thrust":"brace"; } });

E({ id:"serpentMother", name:"حاضنة الأفاعي", glyph:"🐍", hp:[52,58], tier:"normal", act:3,
  moves:{
    brood:{ name:"حضن", block:6, poison:3 },
    lash:{ name:"صفع مزدوج", dmg:5, times:2 },
    spit:{ name:"بصق السم", poison:5, weak:1 }
  },
  ai:(e,t,r)=> { if(e.turn%4===0) return "brood"; return r()<0.5?"lash":"spit"; } });

E({ id:"sandKnight", name:"فارس الرمال", glyph:"🐎", hp:[54,60], tier:"normal", act:3,
  moves:{ lance:{ name:"طعنة رمح", dmg:16 }, guard:{ name:"درع الفارس", block:14 }, charge:{ name:"اندفاع", dmg:9, str:2 } },
  ai:(e,t,r)=> { if(e.turn%4===3) return "charge"; const p=r(); return p<0.55?"lance":"guard"; } });

E({ id:"djinn", name:"جنّي", glyph:"🧞", hp:[46,52], tier:"normal", act:3,
  moves:{ flame:{ name:"لهب أزرق", dmg:13 }, mirage:{ name:"سراب", vuln:2, weak:1 }, wish:{ name:"أمنية", str:2, heal:6 } },
  ai:(e,t,r)=> { const p=r(); return p<0.5?"flame":p<0.8?"mirage":"wish"; } });

E({ id:"sorcerer", name:"ساحر القصر", glyph:"🧙‍♂️", hp:[44,50], tier:"normal", act:3,
  moves:{ fireball:{ name:"كرة نار", dmg:15 }, hex:{ name:"لعنة", vuln:2, weak:1 }, barrier:{ name:"حاجز", block:13 } },
  ai:(e,t,r)=> { if(e.turn%3===0) return "barrier"; const p=r(); return p<0.6?"fireball":"hex"; } });

E({ id:"stoneSentinel", name:"حارس حجري", glyph:"🗿", hp:[62,70], tier:"normal", act:3,
  moves:{ crush:{ name:"سحق", dmg:18 }, fortify:{ name:"تحصين حجري", block:18 }, tremor:{ name:"رجفة", dmg:7, times:2 } },
  ai:(e,t,r)=> { if(e.turn%3===1) return "fortify"; return e.turn%3===2?"tremor":"crush"; } });

E({ id:"bladeMaster", name:"سيد النصال", glyph:"🗡️", hp:[98,106], tier:"elite", act:3,
  moves:{ flurry:{ name:"وابل نصال", dmg:6, times:4 }, parry:{ name:"صدّ", block:13, dex:2 }, execute:{ name:"ضربة قاضية", dmg:24 } },
  ai:(e,t,r)=> { if(e.turn%3===1) return "parry"; return r()<0.55?"flurry":"execute"; } });

E({ id:"eclipsePriest", name:"كاهن الكسوف", glyph:"🌑", hp:[88,96], tier:"elite", act:3,
  moves:{ eclipse:{ name:"كسوف", vuln:3, weak:2 }, voidBolt:{ name:"سهم العدم", dmg:17 }, drainLife:{ name:"امتصاص", dmg:11, heal:11 } },
  ai:(e,t,r)=> { if(e.turn%4===0) return "eclipse"; const p=r(); return p<0.55?"voidBolt":"drainLife"; } });

E({ id:"sandLord", name:"سيد الرمال", glyph:"👑", hp:[222,232], tier:"boss", act:3,
  moves:{
    sweep:{ name:"كنس مزدوج", dmg:12, times:2 },
    sandstorm:{ name:"عاصفة كبرى", dmg:9, weak:2, vuln:1 },
    armor:{ name:"درع الرمال", block:18 },
    crush:{ name:"سحق", dmg:23 },
    summon:{ name:"استدعاء", summon:"sandKnight", block:8 },
    rage:{ name:"غضب الصحراء", str:4, block:10 },
    press:{ name:"ضغط متزايد", dmg:10, str:2 }
  },
  ai:(e,t,r)=> {
    if(e.hp < e.maxHp*0.55 && !e.enraged) { e.enraged=true; return "rage"; }
    if(e.turn>=6 && e.turn%2===0) return "press";
    if(e.turn%5===4 && e.summoned < 3) { e.summoned = (e.summoned||0)+1; return "summon"; }
    if(e.turn%4===3) return "armor";
    const p=r();
    return p<0.4?"sweep":p<0.7?"crush":"sandstorm";
  } });

/* ---------------- مجموعات المواجهات ---------------- */
const ENCOUNTERS = {
  1: {
    normal: [
      ["sandScorpion"], ["duneRat","duneRat"], ["bandit"], ["vulture"],
      ["duneRat","sandScorpion"], ["bandit","duneRat"], ["vulture","vulture"],
      ["sandGolem"], ["sandScorpion","sandScorpion"]
    ],
    elite: [["banditChief"], ["scorpionQueen"], ["banditChief","duneRat"]],
    boss: [["gateKeeper"]]
  },
  2: {
    normal: [
      ["mummy"], ["croc"], ["cultist"], ["siltWraith"], ["scarab","scarab","scarab"],
      ["mummy","scarab"], ["cultist","siltWraith"], ["croc","mummy"], ["siltWraith","siltWraith"],
      ["sandWeaver"], ["tombWarden"], ["sandWeaver","scarab"], ["tombWarden","siltWraith"]
    ],
    elite: [["highPriest"], ["twinGuard","twinGuard"], ["highPriest","scarab"], ["mirageLord"], ["mirageLord","scarab"]],
    boss: [["nileSerpent"]]
  },
  3: {
    normal: [
      ["sandKnight"], ["djinn"], ["sorcerer"], ["stoneSentinel"], ["sandKnight","sorcerer"],
      ["djinn","djinn"], ["stoneSentinel","sorcerer"], ["sandKnight","sandKnight"],
      ["dunePhantom"], ["dunePhantom","djinn"],
      ["palaceLancer"], ["serpentMother"], ["palaceLancer","serpentMother"]
    ],
    elite: [["bladeMaster"], ["eclipsePriest"], ["bladeMaster","sorcerer"]],
    boss: [["sandLord"]]
  }
};

const ACT_NAMES = { 1: "الواحة المهجورة", 2: "المدينة الغارقة", 3: "قصر الرمال" };
const NODE_TYPES = {
  combat: { glyph: "⚔️", name: "قتال" },
  elite:  { glyph: "💀", name: "نخبة" },
  event:  { glyph: "❓", name: "حدث" },
  shop:   { glyph: "🏪", name: "متجر" },
  rest:   { glyph: "🔥", name: "مخيم" },
  treasure:{ glyph: "🎁", name: "كنز" },
  boss:   { glyph: "👑", name: "زعيم" }
};

/* ---------------- الأحداث ---------------- */
const EVENTS = [
  {
    id:"drySpring", title:"النبع الجاف", glyph:"🏜️",
    text:"تصل إلى نبعٍ جفّ منذ سنين. في قاعه بقايا ماءٍ عكر، وعلى حافته كيس نقودٍ تركه مسافرٌ لم يكمل طريقه.",
    choices:[
      { label:"اشرب الماء العكر", hint:"استعد 14 نقطة حياة، وافقد 4 بسبب المرض", effect:(run,g)=> { g.heal(14); g.run.hp = Math.max(1, g.run.hp-4); } },
      { label:"خذ الكيس واترك الماء", hint:"اكسب 35 ذهباً", effect:(run,g)=> { g.gold(35); } },
      { label:"امضِ في طريقك", hint:"لا شيء", effect:()=>{} }
    ]
  },
  {
    id:"wishWell", title:"بئر الأمنيات", glyph:"🕳️",
    text:"بئر حجري قديم في وسط الرمال، حوله ألواح منقوشة تقول إن من يرمي فيه شيئاً ثميناً يعود إليه بشيءٍ أعظم. في القاع لمعة معدنية، ولا أحد يعرف كم عمقه.",
    choices:[
      { label:"ارمِ 60 ذهباً", hint:"تحصل على أثر عشوائي (تحتاج 60 ذهباً)", effect:(run,g)=> { if(run.gold < 60){ g.toast("لا تملك 60 ذهباً"); return; } run.gold = run.gold - 60; const id = g.pickRelic(); if (id) g.gainRelic(id); } },
      { label:"ارمِ 8 من حياتك", hint:"تحصل على أثر عشوائي مقابل دمك", effect:(run,g)=> { g.run.hp = Math.max(1, g.run.hp - 8); const id = g.pickRelic(); if (id) g.gainRelic(id); } },
      { label:"امضِ في طريقك", hint:"لا شيء", effect:()=>{} }
    ]
  },
  {
    id:"travelMerchant", title:"تاجر متجول", glyph:"🧳",
    text:"رجلٌ عجوز يجلس على صندوقٍ خشبي، يعرض عليك قطعةً أثرية واحدة بثمنٍ بخس. يقول إنها «تجلب الحظ»، لكن عينيه لا تثبتان.",
    choices:[
      { label:"اشترِ القطعة (55 ذهباً)", hint:"تحصل على أثر عشوائي", cost:55,
        effect:(run,g)=> { const r = g.pickRelic(); if(r) g.gainRelic(r); } },
      { label:"بايعه بطاقة من مجموعتك", hint:"احذف بطاقة من مجموعتك واكسب 25 ذهباً", effect:(run,g)=> { g.removeCardPrompt(()=> g.gold(25)); } },
      { label:"اتركه", hint:"لا شيء", effect:()=>{} }
    ]
  },
  {
    id:"oldTomb", title:"مقبرة قديمة", glyph:"⚰️",
    text:"بابٌ حجري مفتوح قليلاً، ومن الداخل هواءٌ بارد رغم حرارة الصحراء. على الجدار كتابة: «من يأخذ، يأخذ معه».",
    choices:[
      { label:"ادخل وخذ ما في الداخل", hint:"أثر نادر، مع لعنة تنضم لمجموعتك", effect:(run,g)=> { const r = g.pickRelic("rare"); if(r) g.gainRelic(r); g.addCardToDeck("curseSloth"); } },
      { label:"اقرأ الكتابة وتراجع", hint:"استعد 8 نقاط حياة", effect:(run,g)=> { g.heal(8); } }
    ]
  },
  {
    id:"raiders", title:"قطّاع الطرق", glyph:"🏴‍☠️",
    text:"ثلاثة رجالٍ بسيوفٍ صدئة يسدّون الممر. أحدهم يمد يده: «كل ما معك، أو دمك».",
    choices:[
      { label:"ادفع 40 ذهباً", hint:"تتجنب القتال", cost:40, effect:()=>{} },
      { label:"قاتلهم", hint:"معركة نخبة", effect:(run,g)=> g.startEliteEvent() },
      { label:"اهرب بين الصخور", hint:"افقد 10 نقاط حياة", effect:(run,g)=> { g.run.hp = Math.max(1, g.run.hp-10); } }
    ]
  },
  {
    id:"ruins", title:"أنقاض المكتبة", glyph:"📜",
    text:"رفوفٌ محروقة، وبين الرماد كتابٌ لم تمسّه النار. صفحاته تشرح ما لم تفهمه من قبل عن بطاقاتك.",
    choices:[
      { label:"اقرأ الكتاب", hint:"طوّر بطاقة من مجموعتك", effect:(run,g)=> g.upgradeCardPrompt() },
      { label:"بِع ما تبقى من الرقوق", hint:"اكسب 45 ذهباً", effect:(run,g)=> { g.gold(45); } }
    ]
  },
  {
    id:"blindMonk", title:"الراهب الأعمى", glyph:"🧘",
    text:"يجلس على حصيرةٍ بالية، يمد يده بلا كلام. حين تضع ذهباً في كفه، يبتسم ويقول: «الآن أراك».",
    choices:[
      { label:"أعطه 30 ذهباً", hint:"احذف بطاقة من مجموعتك", cost:30, effect:(run,g)=> g.removeCardPrompt() },
      { label:"أعطه 50 ذهباً", hint:"طوّر بطاقتين", cost:50, effect:(run,g)=> { g.upgradeCardPrompt(()=> g.upgradeCardPrompt()); } },
      { label:"اعتذر وامضِ", hint:"لا شيء", effect:()=>{} }
    ]
  },
  {
    id:"goldenIdol", title:"التمثال الذهبي", glyph:"🗿",
    text:"تمثالٌ من ذهبٍ خالص لعصفور، في حجم كفّك. مفتاحه في قاعدة التمثال، وقاعدته مربوطة بحبلٍ رفيع يمتد في الظلام.",
    choices:[
      { label:"خذ التمثال", hint:"اكسب 60 ذهباً وافقد 12 نقطة حياة", effect:(run,g)=> { g.gold(60); g.run.hp = Math.max(1, g.run.hp-12); } },
      { label:"صلِّ أمامه", hint:"استعد 12 نقطة حياة", effect:(run,g)=> { g.heal(12); } },
      { label:"اقطع الحبل أولاً", hint:"افقد 6 نقاط حياة واكسب 30 ذهباً", effect:(run,g)=> { g.run.hp = Math.max(1, g.run.hp-6); g.gold(30); } }
    ]
  },
  {
    id:"bedouinTent", title:"خيمة بدوية", glyph:"⛺",
    text:"امرأةٌ عجوز تقدم لك شاياً بالنيجران. «الطريق طويل»، تقول، «اجلس قليلاً».",
    choices:[
      { label:"اجلس واشرب الشاي", hint:"استعد 20 نقطة حياة", effect:(run,g)=> { g.heal(20); } },
      { label:"اسألها عن الطريق", hint:"زد حياتك القصوى 5", effect:(run,g)=> { g.run.maxHp += 5; g.run.hp += 5; } },
      { label:"اشترِ منها جرعة", hint:"25 ذهباً مقابل جرعة عشوائية", cost:25, effect:(run,g)=> { g.gainRandomPotion(); } }
    ]
  },
  {
    id:"lockedChest", title:"صندوق مقفل", glyph:"🧰",
    text:"صندوقٌ حديدي في الرمال، قفله مكسور لكن غطاءه مثقّل بالحجارة. شيءٌ ما بداخله يتحرك.",
    choices:[
      { label:"افتحه بحذر", hint:"50% أثر، و50% فخ يفقدك 10 نقاط حياة",
        effect:(run,g)=> { if(g.rng.next() < 0.5) { const r=g.pickRelic(); if(r) g.gainRelic(r); } else { g.run.hp = Math.max(1, g.run.hp-10); g.toast("فخ! فقدت 10 نقاط حياة"); } } },
      { label:"اكسره بالحجارة من بعيد", hint:"اكسب 30 ذهباً", effect:(run,g)=> { g.gold(30); } }
    ]
  },
  {
    id:"mirage", title:"سراب", glyph:"🌫️",
    text:"مدينةٌ كاملة تتراءى في الأفق، مياهها تلمع. كلما اقتربت، ابتعدت. لكن تحت قدميك شيءٌ يلمع حقاً.",
    choices:[
      { label:"احفر حيث يلمع", hint:"جرعتان عشوائيتان", effect:(run,g)=> { g.gainRandomPotion(); g.gainRandomPotion(); } },
      { label:"اطلب من السراب ماءً", hint:"استعد 10 نقاط حياة واكسب 15 ذهباً", effect:(run,g)=> { g.heal(10); g.gold(15); } }
    ]
  },
  {
    id:"wanderingSmith", title:"الحدّاد التائه", glyph:"🔨",
    text:"رجلٌ ضخم يسحب عربةً عليها سندان. «بطاقاتك صدئة»، يقول، «أعطني وقتاً».",
    choices:[
      { label:"أعطه 40 ذهباً", hint:"طوّر بطاقة", cost:40, effect:(run,g)=> g.upgradeCardPrompt() },
      { label:"أعطه 70 ذهباً", hint:"أثر عشوائي", cost:70, effect:(run,g)=> { const r=g.pickRelic(); if(r) g.gainRelic(r); } },
      { label:"ساعده في حمل السندان", hint:"افقد 5 نقاط حياة واكسب 30 ذهباً", effect:(run,g)=> { g.run.hp=Math.max(1,g.run.hp-5); g.gold(30); } }
    ]
  }
];

/* =========================================================
   الجولة الثانية — إضافات
   ========================================================= */

/* ---------------- مستويات الصعوبة ---------------- */
const DIFFICULTIES = {
  easy:   { id:"easy",   name:"مبتدئ", glyph:"🌤", color:"#7fd6a2",
            desc:"حياة أكثر، أعداء أضعف، وجرعة شفاء في البداية.",
            hpMul:1.15, enemyHpMul:0.85, enemyDmgMul:0.9, goldMul:1, scoreMul:0.8, startPotions:["healPotion"] },
  normal: { id:"normal", name:"عادي",  glyph:"⚖️", color:"#e8b64c",
            desc:"التوازن الأصلي للعبة.",
            hpMul:1, enemyHpMul:1, enemyDmgMul:1, goldMul:1, scoreMul:1, startPotions:[] },
  hard:   { id:"hard",   name:"خبير",  glyph:"🔥", color:"#e0644a",
            desc:"أعداء أقوى وأشرس، ذهب أكثر، ونقاط أعلى.",
            hpMul:1, enemyHpMul:1.12, enemyDmgMul:1.07, goldMul:1.2, scoreMul:1.35, startPotions:[] }
};

/* ---------------- بطاقات جديدة ---------------- */
C({ id:"sandBlast", name:"عصف الرمل", type:"attack", cost:1, rarity:"common", hero:"any", target:"enemy", glyph:"🌪",
  text:(l,g)=>{const d=7+(l?3:0);return "ألحق " + dv(g,d) + " ضرراً وطبّق <span class='kw'>هشاشة</span> " + (1+(l?1:0)) + ".";},
  play:(g,t,l)=>{ g.atk(t, 7+(l?3:0)); g.status(t,"vuln",1+(l?1:0)); } });

C({ id:"twinStrike", name:"ضربة مزدوجة", type:"attack", cost:1, rarity:"common", hero:"any", target:"enemy", glyph:"⚔",
  text:(l,g)=>{const d=4+(l?2:0);return "ألحق " + dv(g,d) + " ضرراً مرتين.";},
  play:(g,t,l)=>{ g.atk(t, 4+(l?2:0), 2); } });

C({ id:"whirlingSand", name:"زوبعة", type:"skill", cost:1, rarity:"common", hero:"any", target:"none", glyph:"🌀",
  text:(l,g)=> "اكسب " + bv(g,6+(l?2:0)) + " درعاً، ثم ضع على كل الأعداء وهناً 1.",
  play:(g,t,l)=>{ g.block(6+(l?2:0)); g.statusAll("weak",1); } });

C({ id:"mirrorImage", name:"صورة مرآة", type:"skill", cost:1, rarity:"uncommon", hero:"any", target:"none", glyph:"🪞",
  text:(l,g)=> "اكسب " + bv(g,7+(l?3:0)) + " درعاً واسحب بطاقة.",
  play:(g,t,l)=>{ g.block(7+(l?3:0)); g.draw(1); } });

C({ id:"oasis", name:"واحة", type:"skill", cost:1, rarity:"rare", hero:"any", target:"none", glyph:"🌴", exhaust:true,
  text:(l)=> "استعد <b>" + (9+(l?4:0)) + "</b> نقطة حياة.",
  play:(g,t,l)=>{ g.heal(9+(l?4:0)); } });

C({ id:"bloodRite", name:"طقس الدم", type:"skill", cost:0, rarity:"rare", hero:"any", target:"none", glyph:"🩸", exhaust:true,
  text:(l)=> "افقد 4 نقاط حياة، اكسب <b>2</b> طاقة واسحب <b>" + (2+(l?1:0)) + "</b> بطاقات.",
  play:(g,t,l)=>{ g.run.hp = Math.max(1, g.run.hp - 4); g.energy(2); g.draw(2+(l?1:0)); } });

C({ id:"purify", name:"تطهّر", type:"skill", cost:1, rarity:"uncommon", hero:"any", target:"none", glyph:"💧", exhaust:true,
  text:()=> "أزل <span class='kw'>وهن</span> و<span class='kw'>هشاشة</span> و<span class='kw'>سم</span> و<span class='kw'>حرق</span> عنك، واستعد 4 نقاط حياة.",
  play:(g)=>{ const s=g.combat.player.statuses; ["weak","vuln","poison","burn"].forEach(k=>{ s[k]=0; }); g.heal(4); } });

/* المحارب */
C({ id:"ram", name:"صدمة الدرع", type:"attack", cost:1, rarity:"uncommon", hero:"warrior", target:"enemy", glyph:"🛡",
  text:(l)=> "ألحق ضرراً يساوي درعك الحالي" + (l?" مضروباً في 1.5":"") + ".",
  play:(g,t,l)=>{ const b=g.combat.player.block || 0; const d = l ? Math.round(b*1.5) : b; if (d>0) g.atk(t, d); else g.toast("لا درع لديك الآن"); } });

C({ id:"ironWill", name:"إرادة الحديد", type:"power", cost:2, rarity:"rare", hero:"warrior", target:"none", glyph:"⛓",
  text:(l)=> "اكسب <span class='kw'>قوة</span> <b>" + (2+(l?1:0)) + "</b> و<span class='kw'>رشاقة</span> <b>2</b> بشكل دائم، واستعد <b>6</b> نقاط حياة.",
  play:(g,t,l)=>{ g.status("player","str",2+(l?1:0)); g.status("player","dex",2); g.heal(6); } });

/* الحكيم */
C({ id:"focus", name:"تركيز", type:"skill", cost:0, rarity:"common", hero:"mage", target:"none", glyph:"💠", exhaust:true,
  text:(l)=> "اسحب <b>" + (2+(l?1:0)) + "</b> بطاقات.",
  play:(g,t,l)=>{ g.draw(2+(l?1:0)); } });

C({ id:"emberBurst", name:"انفجار الجمر", type:"attack", cost:2, rarity:"uncommon", hero:"mage", target:"enemy", glyph:"🔥",
  text:(l,g)=>{const d=11+(l?4:0);return "ألحق " + dv(g,d) + " ضرراً وطبّق <span class='kw'>حرق</span> " + (3+(l?2:0)) + ".";},
  play:(g,t,l)=>{ g.atk(t, 11+(l?4:0)); g.status(t,"burn",3+(l?2:0)); } });

C({ id:"acidRain", name:"مطر حمضي", type:"attack", cost:2, rarity:"rare", hero:"mage", target:"none", glyph:"☔",
  text:(l,g)=>{const d=6+(l?2:0);return "ألحق " + dv(g,d) + " ضرراً لكل الأعداء وطبّق <span class='kw'>سم</span> " + (3+(l?1:0)) + ".";},
  play:(g,t,l)=>{ g.atkAll(6+(l?2:0)); g.statusAll("poison",3+(l?1:0)); } });

/* الظل */
C({ id:"venomDagger", name:"خنجر السم", type:"attack", cost:1, rarity:"common", hero:"rogue", target:"enemy", glyph:"🗡",
  text:(l,g)=>{const d=4+(l?2:0);return "ألحق " + dv(g,d) + " ضرراً وطبّق <span class='kw'>سم</span> " + (3+(l?2:0)) + ".";},
  play:(g,t,l)=>{ g.atk(t, 4+(l?2:0)); g.status(t,"poison",3+(l?2:0)); } });

C({ id:"backstabPlus", name:"طعنة مباغتة", type:"attack", cost:1, rarity:"uncommon", hero:"rogue", target:"enemy", glyph:"🔪",
  text:(l,g)=>{const d=8+(l?3:0);return "ألحق " + dv(g,d) + " ضرراً. إن كان العدو بكامل حياته ألحق <b>" + (5+(l?3:0)) + "</b> ضرراً إضافياً.";},
  play:(g,t,l)=>{ const full = t && t.hp >= t.maxHp; g.atk(t, (8+(l?3:0)) + (full ? 5+(l?3:0) : 0)); } });

C({ id:"shadowDance", name:"رقصة الظل", type:"power", cost:2, rarity:"rare", hero:"rogue", target:"none", glyph:"🌑",
  text:(l)=> "في بداية كل دور، اكسب <b>" + (3+(l?2:0)) + "</b> درعاً واسحب <b>1</b> بطاقة.",
  play:(g,t,l)=>{ g.addPower({ id:"shadowDance", name:"رقصة الظل", glyph:"🌑", turnStart:(c)=>{ c.block(3+(l?2:0)); c.draw(1); } }); } });

/* ---------------- آثار جديدة ---------------- */
R({ id:"dustCloak", name:"عباءة الغبار", glyph:"🧥", rarity:"common",
  desc:"ابدأ كل معركة برشاقة 1.", combatStart:(g)=> g.status("player","dex",1) });
R({ id:"hunterCharm", name:"تميمة القنّاص", glyph:"🎯", rarity:"common",
  desc:"ابدأ كل معركة بتطبيق هشاشة 1 على كل الأعداء.",
  combatStart:(g)=> g.aliveEnemies().forEach(e=>g.status(e,"vuln",1)) });
R({ id:"stoneHeart", name:"قلب من حجر", glyph:"🪨", rarity:"uncommon",
  desc:"زد حياتك القصوى 8 عند الالتقاط واستعد 8 نقاط حياة.",
  onPickup:(run)=> { run.maxHp += 8; run.hp += 8; } });
R({ id:"serpentFang", name:"ناب الأفعى", glyph:"🐍", rarity:"rare",
  desc:"هجماتك تطبّق 2 حرق.", attackBurn:2 });
R({ id:"mirageVeil", name:"حجاب السراب", glyph:"🌫️", rarity:"rare",
  desc:"ابدأ كل معركة بـ 8 درع وبطاقة إضافية.",
  combatStart:(g)=> { g.block(8); g.draw(1); } });
R({ id:"phoenixFeather", name:"ريشة العنقاء", glyph:"🪶", rarity:"rare",
  desc:"بعد كل معركة، استعد 8 نقاط حياة.",
  combatEnd:(g)=> g.heal(8) });

/* ---------------- جرعات جديدة ---------------- */
P({ id:"swiftPotion", name:"شراب العجلة", glyph:"⚡", rarity:"uncommon", target:"none",
  desc:"اكسب 1 طاقة واسحب بطاقتين.", use:(g)=>{ g.energy(1); g.draw(2); } });
P({ id:"thornPotion", name:"قارورة الأشواك", glyph:"🌵", rarity:"uncommon", target:"none",
  desc:"اكسب 4 أشواك.", use:(g)=> g.status("player","thorns",4) });
P({ id:"venomFlask", name:"قارورة السموم", glyph:"🧪", rarity:"rare", target:"none",
  desc:"طبّق 5 سم على كل الأعداء.", use:(g)=> g.statusAll("poison",5) });

/* ---------------- أعداء جدد ---------------- */
E({ id:"jackal", name:"ابن آوى", glyph:"🐺", hp:[24,28], tier:"normal", act:1,
  moves:{ bite:{ name:"عضّة", dmg:8 }, howl:{ name:"عواء", str:2, block:4 }, rend:{ name:"تمزيق", dmg:4, times:2 } },
  ai:(e,t,r)=> { if (e.turn===0) return "howl"; const p=r(); return p<0.55 ? "bite" : "rend"; } });

E({ id:"sandWisp", name:"وَمَض الرمل", glyph:"💨", hp:[20,24], tier:"normal", act:1,
  moves:{ gust:{ name:"عصف", dmg:5, weak:1 }, swirl:{ name:"دوامة", dmg:3, times:3 }, fade:{ name:"تلاشٍ", block:7 } },
  ai:(e,t,r)=> { const p=r(); return p<0.45 ? "gust" : p<0.8 ? "swirl" : "fade"; } });

E({ id:"leech", name:"علق النيل", glyph:"🐛", hp:[34,40], tier:"normal", act:2,
  moves:{ drain:{ name:"امتصاص", dmg:8, heal:6 }, toxin:{ name:"إفراز", poison:4 }, coil:{ name:"التفاف", block:8, dmg:4 } },
  ai:(e,t,r)=> { const p=r(); if (e.hp < e.maxHp*0.5 && p<0.5) return "drain"; return p<0.45 ? "toxin" : p<0.8 ? "drain" : "coil"; } });

E({ id:"waterPriest", name:"كاهن الماء", glyph:"🧜", hp:[38,44], tier:"normal", act:2,
  moves:{ bolt:{ name:"سهم ماء", dmg:9 }, bless:{ name:"بركة", allyBlock:8 }, curse:{ name:"لعنة الغرق", dmg:5, vuln:1 } },
  ai:(e,t,r)=> { const p=r(); return p<0.45 ? "bolt" : p<0.7 ? "bless" : "curse"; } });

E({ id:"mirageDancer", name:"راقصة السراب", glyph:"💃", hp:[46,52], tier:"normal", act:3,
  moves:{ spin:{ name:"دوران", dmg:6, times:2 }, dazzle:{ name:"بهاء", weak:2, dmg:4 }, veil:{ name:"حجاب", block:12 } },
  ai:(e,t,r)=> { const p=r(); return p<0.5 ? "spin" : p<0.78 ? "dazzle" : "veil"; } });

E({ id:"sandWorm", name:"دودة الرمال", glyph:"🪱", hp:[58,64], tier:"normal", act:3,
  moves:{ swallow:{ name:"بلع", dmg:17 }, burrow:{ name:"حفر", block:14 }, thrash:{ name:"تخبّط", dmg:7, times:2 } },
  ai:(e,t,r)=> { if (e.turn%3===0) return "burrow"; const p=r(); return p<0.5 ? "swallow" : "thrash"; } });

/* ضمّ الأعداء الجدد إلى مجموعات المواجهات */
ENCOUNTERS[1].normal.push(["jackal"], ["sandWisp","sandWisp"], ["jackal","sandWisp"]);
ENCOUNTERS[2].normal.push(["leech"], ["waterPriest"], ["leech","waterPriest"]);
ENCOUNTERS[3].normal.push(["mirageDancer"], ["sandWorm"], ["mirageDancer","mirageDancer"]);

/* ---------------- أحداث جديدة ---------------- */
EVENTS.push({
  id:"desertCaravan", title:"قافلة تجارية", glyph:"🐪",
  text:"قافلةٌ من ثلاثين جملاً تعبر الرمال، أجراسها تُسمع قبل أن تُرى. زعيمها ينظر إليك، ثم إلى سيفك.",
  choices:[
    { label:"احمِ القافلة حتى الغروب", hint:"افقد 8 نقاط حياة واكسب 45 ذهباً",
      effect:(run,g)=> { g.run.hp = Math.max(1, g.run.hp - 8); g.gold(45); } },
    { label:"اجلس معهم على النار", hint:"استعد 14 نقطة حياة",
      effect:(run,g)=> { g.heal(14); } },
    { label:"بادلهم حكاياتك بجرعة", hint:"جرعة عشوائية",
      effect:(run,g)=> { g.gainRandomPotion(); } }
  ]
});

EVENTS.push({
  id:"sunkenLibrary", title:"مكتبة غارقة", glyph:"📚",
  text:"قاعةٌ تحت الماء، رفوفها لم تمسّها الرطوبة. مخطوطاتٌ تتوهج بلون العسل، وصفحاتها تهمس حين تلمسها.",
  choices:[
    { label:"اقرأ مخطوطاً واحداً", hint:"طوّر بطاقة",
      effect:(run,g)=> { g.upgradeCardPrompt(); } },
    { label:"احمل الرف كله للبائع", hint:"اكسب 40 ذهباً",
      effect:(run,g)=> { g.gold(40); } },
    { label:"ألقِ بطاقة في النار المقدسة", hint:"أزل بطاقة من مهملك",
      effect:(run,g)=> { if (g.removeCardPrompt) g.removeCardPrompt(); } }
  ]
});

/* =========================================================
   الجولة الثالثة — إنجازات وعهود وزعماء جدد
   ========================================================= */

/* ---------------- الإنجازات ---------------- */
const ACHIEVEMENTS = [
  { id:"firstBlood", name:"أول دم", glyph:"🩸", desc:"اقتل أول عدو.",
    check:(r)=> (r.kills || 0) >= 1 },
  { id:"act1", name:"عابر الواحة", glyph:"🌵", desc:"أكمل الفصل الأول.",
    check:(r)=> (r.actsCleared || 0) >= 1 },
  { id:"act2", name:"غوّاص المدينة", glyph:"🌊", desc:"أكمل الفصل الثاني.",
    check:(r)=> (r.actsCleared || 0) >= 2 },
  { id:"act3", name:"فاتح القصر", glyph:"👑", desc:"أكمل الفصل الثالث.",
    check:(r)=> (r.actsCleared || 0) >= 3 },
  { id:"cycle2", name:"بلا نهاية", glyph:"♾️", desc:"ابدأ الدورة الثانية في الوضع اللانهائي.",
    check:(r)=> (r.cycle || 1) >= 2 },
  { id:"collector", name:"جامع الآثار", glyph:"🏺", desc:"اجمع 12 أثراً في رحلة واحدة.",
    check:(r)=> (r.relics || []).length >= 12 },
  { id:"bigDeck", name:"مكتبة متنقلة", glyph:"📚", desc:"أنهِ رحلة بمجموعة من 30 بطاقة أو أكثر.",
    check:(r)=> (r.deck || []).length >= 30 },
  { id:"rich", name:"تاجر الرمال", glyph:"💰", desc:"اجمع 400 ذهب في رحلة واحدة.",
    check:(r)=> (r.gold || 0) >= 400 },
  { id:"hunter", name:"صيّاد", glyph:"🎯", desc:"اقتل 40 عدواً في رحلة واحدة.",
    check:(r)=> (r.kills || 0) >= 40 },
  { id:"elites", name:"كاسر النخبة", glyph:"💀", desc:"اهزم 5 أعداء من النخبة في رحلة واحدة.",
    check:(r)=> (r.elites || 0) >= 5 },
  { id:"hard3", name:"حدّ الصحراء", glyph:"🔥", desc:"أكمل الفصل الثالث على صعوبة خبير.",
    check:(r)=> r.difficulty === "hard" && (r.actsCleared || 0) >= 3 },
  { id:"daily", name:"تحدي اليوم", glyph:"📅", desc:"العب رحلة ببذرة اليوم.",
    check:(r)=> !!r.daily },
  { id:"veteran", name:"محترف", glyph:"🎖", desc:"العب 10 رحلات.",
    check:(r, m)=> (m.runs || 0) >= 10 },
  { id:"champion", name:"بطل", glyph:"🏆", desc:"افز 3 مرات.",
    check:(r, m)=> (m.wins || 0) >= 3 }
];

/* ---------------- العهود: مكافأة بعد كل زعيم ---------------- */
const PACTS = [
  { id:"pactStr", name:"عهد القوة", glyph:"💪", desc:"ابدأ كل معركة بقوة 2.",
    apply:(run)=>{ run.pactStr = (run.pactStr || 0) + 2; } },
  { id:"pactBlock", name:"عهد الدرع", glyph:"🛡️", desc:"ابدأ كل معركة بـ 6 درع.",
    apply:(run)=>{ run.pactBlock = (run.pactBlock || 0) + 6; } },
  { id:"pactDex", name:"عهد الرشاقة", glyph:"🍃", desc:"ابدأ كل معركة برشاقة 2.",
    apply:(run)=>{ run.pactDex = (run.pactDex || 0) + 2; } },
  { id:"pactEnergy", name:"عهد الطاقة", glyph:"⚡", desc:"زد طاقتك القصوى 1.",
    apply:(run)=>{ run.maxEnergy += 1; } },
  { id:"pactHp", name:"عهد الحياة", glyph:"❤️", desc:"زد حياتك القصوى 15 واستعد 15.",
    apply:(run)=>{ run.maxHp += 15; run.hp += 15; } },
  { id:"pactGold", name:"عهد الذهب", glyph:"🪙", desc:"اكسب 30 ذهباً الآن و25% ذهباً إضافياً بعدها.",
    apply:(run)=>{ run.gold += 30; run.pactGold = (run.pactGold || 0) + 0.25; } },
  { id:"pactDraw", name:"عهد البصيرة", glyph:"🔮", desc:"اسحب بطاقة إضافية في بداية كل دور.",
    apply:(run)=>{ run.pactDraw = (run.pactDraw || 0) + 1; } },
  { id:"pactBlood", name:"عهد الدم", glyph:"🩸", desc:"ابدأ كل معركة بقوة 3، لكن تفقد 10 من حياتك القصوى الآن.",
    apply:(run)=>{ run.pactStr = (run.pactStr || 0) + 3; run.maxHp = Math.max(20, run.maxHp - 10); run.hp = Math.max(1, Math.min(run.hp, run.maxHp) - 10); } },
  { id:"pactSword", name:"عهد السيف والحجر", glyph:"⚔️", desc:"ابدأ كل معركة بقوة 1 و4 درع، لكن كل ذهب تكسبه يقل 20%.",
    apply:(run)=>{ run.pactStr = (run.pactStr || 0) + 1; run.pactBlock = (run.pactBlock || 0) + 4; run.pactGold = (run.pactGold || 0) - 0.2; } },
  { id:"pactMiser", name:"عهد البخيل", glyph:"💰", desc:"كل ذهب تكسبه يزيد 50%، لكن ابدأ كل معركة بسم 2 على نفسك.",
    apply:(run)=>{ run.pactGold = (run.pactGold || 0) + 0.5; run.pactPoison = (run.pactPoison || 0) + 2; } },
  { id:"pactFury", name:"عهد الغضب", glyph:"🔥", desc:"زد طاقتك القصوى 1، لكن ابدأ كل معركة بسم 3 على نفسك.",
    apply:(run)=>{ run.maxEnergy += 1; run.pactPoison = (run.pactPoison || 0) + 3; } }
];

/* ---------------- زعماء جدد ---------------- */
E({ id:"sandTitan", name:"العملاق الرملي", glyph:"🗿", hp:[108,118], tier:"boss", act:1,
  moves:{
    crush:{ name:"سحق", dmg:18 },
    sandArmor:{ name:"درع الرمل", block:20, str:1 },
    quake:{ name:"زلزلة", dmg:10, vuln:1 },
    roar:{ name:"زئير", str:3, block:8 }
  },
  ai:(e,t,r)=> {
    if (e.hp < e.maxHp * 0.45 && !e.enraged){ e.enraged = true; return "roar"; }
    if (e.turn % 3 === 0) return "sandArmor";
    const p = r();
    return p < 0.55 ? "crush" : "quake";
  } });

E({ id:"drownedPharaoh", name:"الفرعون الغريق", glyph:"🧟‍♂️", hp:[148,158], tier:"boss", act:2,
  moves:{
    flood:{ name:"طوفان", dmg:14, weak:1 },
    curse:{ name:"لعنة الغرق", dmg:10, curse:"curseSloth" },
    renew:{ name:"تجدد", heal:14, block:10 },
    wrath:{ name:"غضب الفراعنة", dmg:10, str:3 }
  },
  ai:(e,t,r)=> {
    if (e.turn % 4 === 3) return "renew";
    if (e.hp < e.maxHp * 0.5 && !e.enraged){ e.enraged = true; return "wrath"; }
    const p = r();
    return p < 0.5 ? "flood" : "curse";
  } });

E({ id:"mirageSultan", name:"سلطان السراب", glyph:"🧞", hp:[216,228], tier:"boss", act:3,
  moves:{
    blades:{ name:"شفرة السراب", dmg:11, times:2 },
    illusions:{ name:"أوهام", block:14, dex:2 },
    sandstorm:{ name:"عاصفة", dmg:17, weak:2 },
    summonWisp:{ name:"استدعاء", summon:"sandWisp", block:8 },
    mirrorBlades:{ name:"شفرات مرايا", dmg:11, str:2 }
  },
  ai:(e,t,r)=> {
    if (e.turn>=6 && e.turn%2===0) return "mirrorBlades";
    if (e.turn % 5 === 2 && e.hp < e.maxHp * 0.7) return "summonWisp";
    if (e.turn % 4 === 0) return "illusions";
    const p = r();
    return p < 0.5 ? "blades" : "sandstorm";
  } });

ENCOUNTERS[1].boss.push(["sandTitan"]);
ENCOUNTERS[2].boss.push(["drownedPharaoh"]);
ENCOUNTERS[3].boss.push(["mirageSultan"]);

/* ---------------- بطاقات إضافية ---------------- */
C({ id:"daggerFan", name:"مروحة الخناجر", type:"attack", cost:1, rarity:"uncommon", hero:"rogue", target:"none", glyph:"🗡",
  text:(l,g)=>{const d=4+(l?2:0);return "ألحق " + dv(g,d) + " ضرراً لكل الأعداء وطبّق <span class='kw'>سم</span> " + (1+(l?1:0)) + ".";},
  play:(g,t,l)=>{ g.atkAll(4+(l?2:0)); g.statusAll("poison",1+(l?1:0)); } });

C({ id:"shieldWall", name:"جدار الدرع", type:"skill", cost:1, rarity:"uncommon", hero:"warrior", target:"none", glyph:"🧱",
  text:(l,g)=> "اكسب " + bv(g,9+(l?3:0)) + " درعاً. إن كان لديك 10 درع أو أكثر، اسحب بطاقة.",
  play:(g,t,l)=>{ g.block(9+(l?3:0)); if ((g.combat.player.block || 0) >= 10) g.draw(1); } });

C({ id:"venomBloom", name:"زهرة السم", type:"skill", cost:1, rarity:"rare", hero:"mage", target:"none", glyph:"🌺",
  text:(l)=> "ضاعف <span class='kw'>سم</span> كل الأعداء" + (l?" واسحب بطاقة":"") + ".",
  play:(g,t,l)=>{ g.aliveEnemies().forEach(e=>{ e.statuses.poison = Math.max(0, (e.statuses.poison || 0) * 2); }); if (l) g.draw(1); } });

C({ id:"secondWindPlus", name:"نفَس عميق", type:"skill", cost:1, rarity:"rare", hero:"any", target:"none", glyph:"🌬", exhaust:true,
  text:(l)=> "استعد <b>" + (5+(l?3:0)) + "</b> نقاط حياة واسحب <b>2</b> بطاقات.",
  play:(g,t,l)=>{ g.heal(5+(l?3:0)); g.draw(2); } });

C({ id:"heavyBlowPlus", name:"ضربة ساحقة", type:"attack", cost:2, rarity:"uncommon", hero:"any", target:"enemy", glyph:"🔨",
  text:(l,g)=>{const d=14+(l?5:0);return "ألحق " + dv(g,d) + " ضرراً. إن كان العدو <span class='kw'>هشّاً</span> ألحق <b>6</b> ضرراً إضافياً.";},
  play:(g,t,l)=>{ const bonus = (t && t.statuses && t.statuses.vuln > 0) ? 6 : 0; g.atk(t, 14+(l?5:0)+bonus); } });

C({ id:"ritualDagger", name:"خنجر الطقس", type:"attack", cost:0, rarity:"common", hero:"any", target:"enemy", glyph:"🩸",
  text:(l,g)=>{const d=3+(l?2:0);return "ألحق " + dv(g,d) + " ضرراً وافقد 2 نقطة حياة.";},
  play:(g,t,l)=>{ g.atk(t, 3+(l?2:0)); g.run.hp = Math.max(1, g.run.hp - 2); } });

/* ---------------- آثار إضافية ---------------- */
R({ id:"brassLamp", name:"قنديل نحاسي", glyph:"🪔", rarity:"uncommon",
  desc:"في بداية كل دور، استعد 1 نقطة حياة، واكسب 10% ذهباً إضافياً.",
  turnStartHeal:1, goldMod:0.1 });
R({ id:"desertRose", name:"وردة الصحراء", glyph:"🌹", rarity:"rare",
  desc:"هجماتك تطبّق 1 حرق، وفي بداية كل دور استعد 1 نقطة حياة.",
  attackBurn:1, turnStartHeal:1 });
R({ id:"ancientCoin", name:"عملة قديمة", glyph:"🪙", rarity:"common",
  desc:"تحصل على 20% ذهب إضافي من كل مصدر.",
  goldMod:0.2 });

/* =========================================================
   الجولة الرابعة — المقاتل الرابع وأحداث جديدة
   ========================================================= */

/* ---------------- القنّاص ---------------- */
HEROES.archer = {
  id:"archer", name:"القنّاص", title:"عين الصحراء", glyph:"🏹", color:"#d7a14a",
  hp:70, energy:3, relic:"hawkFeather",
  desc:"يضرب من بعيد ويفتح ثغرات العدو. يطبّق الهشاشة والوهن ثم يفرغ السهام في اللحظة المناسبة.",
  style:"هشاشة وسهام",
  deck:["shot","shot","shot","shot","shot","crouch","crouch","crouch","crouch","aimedShot","huntersMark"]
};

R({ id:"hawkFeather", name:"ريشة الصقر", glyph:"🪶", rarity:"basic",
  desc:"ابدأ كل معركة بتطبيق وهن 1 على كل الأعداء.",
  combatStart:(g)=> g.statusAll("weak",1) });

/* بطاقات أساسية للقنّاص */
C({ id:"shot", name:"سهم", type:"attack", cost:1, rarity:"basic", hero:"archer", target:"enemy", glyph:"🏹",
  text:(l,g)=>{const d=5+(l?3:0);return "ألحق " + dv(g,d) + " ضرر.";},
  play:(g,t,l)=>{ g.atk(t, 5+(l?3:0)); } });

C({ id:"crouch", name:"انخفاض", type:"skill", cost:1, rarity:"basic", hero:"archer", target:"none", glyph:"🌾",
  text:(l,g)=>{const b=5+(l?3:0);return "اكسب " + bv(g,b) + " درعاً.";},
  play:(g,t,l)=>{ g.block(5+(l?3:0)); } });

C({ id:"aimedShot", name:"سهم مصوّب", type:"attack", cost:1, rarity:"basic", hero:"archer", target:"enemy", glyph:"🎯",
  text:(l,g)=>{const d=8+(l?3:0);return "ألحق " + dv(g,d) + " ضرراً وطبّق <span class='kw'>هشاشة</span> 1.";},
  play:(g,t,l)=>{ g.atk(t, 8+(l?3:0)); g.status(t,"vuln",1); } });

C({ id:"huntersMark", name:"علامة الصيّاد", type:"skill", cost:1, rarity:"basic", hero:"archer", target:"enemy", glyph:"🔻",
  text:(l)=> "طبّق <span class='kw'>هشاشة</span> " + (2+(l?1:0)) + " على عدو واسحب بطاقة.",
  play:(g,t,l)=>{ g.status(t,"vuln",2+(l?1:0)); g.draw(1); } });

/* بطاقات القنّاص المميزة */
C({ id:"volley", name:"وابل السهام", type:"attack", cost:2, rarity:"rare", hero:"archer", target:"enemy", glyph:"🏹",
  text:(l,g)=>{const d=5+(l?2:0);return "ألحق " + dv(g,d) + " ضرراً ثلاث مرات.";},
  play:(g,t,l)=>{ g.atk(t, 5+(l?2:0), 3); } });

C({ id:"piercingArrow", name:"سهم نافذ", type:"attack", cost:1, rarity:"uncommon", hero:"archer", target:"enemy", glyph:"➡️",
  text:(l,g)=>{const d=9+(l?4:0);return "ألحق " + dv(g,d) + " ضرراً وطبّق <span class='kw'>وهن</span> 1.";},
  play:(g,t,l)=>{ g.atk(t, 9+(l?4:0)); g.status(t,"weak",1); } });

C({ id:"trapWire", name:"سلك الفخ", type:"skill", cost:1, rarity:"uncommon", hero:"archer", target:"none", glyph:"🪤",
  text:(l,g)=> "اكسب " + bv(g,6+(l?2:0)) + " درعاً و<span class='kw'>أشواك</span> " + (3+(l?1:0)) + ".",
  play:(g,t,l)=>{ g.block(6+(l?2:0)); g.status("player","thorns",3+(l?1:0)); } });

C({ id:"snipe", name:"قنص", type:"attack", cost:2, rarity:"rare", hero:"archer", target:"enemy", glyph:"🔭",
  text:(l,g)=>{const d=18+(l?6:0);return "ألحق " + dv(g,d) + " ضرراً. إن كان العدو <span class='kw'>هشّاً</span> اسحب بطاقتين.";},
  play:(g,t,l)=>{ const vuln = t && t.statuses && t.statuses.vuln > 0; g.atk(t, 18+(l?6:0)); if (vuln) g.draw(2); } });

C({ id:"rainOfArrows", name:"مطر السهام", type:"attack", cost:2, rarity:"uncommon", hero:"archer", target:"none", glyph:"🌧",
  text:(l,g)=>{const d=5+(l?2:0);return "ألحق " + dv(g,d) + " ضرراً لكل الأعداء وطبّق <span class='kw'>هشاشة</span> 1.";},
  play:(g,t,l)=>{ g.atkAll(5+(l?2:0)); g.statusAll("vuln",1); } });

/* ---------------- أحداث جديدة ---------------- */
EVENTS.push({
  id:"lostCaravan", title:"قافلة تائهة", glyph:"🐫",
  text:"ثلاثة جمال دائخة وخيمة ممزقة، ورجل يلوّح لك من بعيد. «ضللنا الطريق ثلاثة أيام»، يقول بصوت جاف.",
  choices:[
    { label:"دلّهم على الطريق", hint:"استعد 10 نقاط حياة واكسب 20 ذهباً",
      effect:(run,g)=> { g.heal(10); g.gold(20); } },
    { label:"خذ مؤونتهم", hint:"اكسب 45 ذهباً وافقد 6 نقاط حياة",
      effect:(run,g)=> { g.gold(45); g.run.hp = Math.max(1, g.run.hp - 6); } },
    { label:"اجلس معهم قليلاً", hint:"جرعة عشوائية",
      effect:(run,g)=> { g.gainRandomPotion(); } }
  ]
});

EVENTS.push({
  id:"cursedWell", title:"بئر ملعون", glyph:"🕳️",
  text:"بئر حجري في وسط الرمال، ماؤه أسود لكنه صافٍ كالمرآة. حبل قديم ملقى على الحافة، ولا أحد حوله.",
  choices:[
    { label:"اشرب من الماء", hint:"50% تستعد 25 نقطة حياة، و50% تفقد 12",
      effect:(run,g)=> { if (g.rng.next() < 0.5){ g.heal(25); } else { g.run.hp = Math.max(1, g.run.hp - 12); g.toast("الماء مسموم! فقدت 12 نقطة حياة"); } } },
    { label:"اغتسل واترك بطاقة", hint:"أزل بطاقة من مهملك واستعد 6 نقاط حياة",
      effect:(run,g)=> { g.heal(6); if (g.removeCardPrompt) g.removeCardPrompt(); } },
    { label:"ارمِ عملة في البئر", hint:"افقد 15 ذهباً واكسب جرعة",
      effect:(run,g)=> { if (g.spendGold) g.spendGold(15); else g.run.gold = Math.max(0, g.run.gold - 15); g.gainRandomPotion(); } }
  ]
});

EVENTS.push({
  id:"oldHunter", title:"الصياد العجوز", glyph:"🧓",
  text:"رجل مسنّ يجلس على صخرة وينحت سهماً من عظم. «كل من مرّ من هنا مات»، يقول دون أن يرفع رأسه، «إلا الذين تعلّموا».",
  choices:[
    { label:"تعلّم منه", hint:"طوّر بطاقة",
      effect:(run,g)=> { g.upgradeCardPrompt(); } },
    { label:"اسمع حكاياته حتى الفجر", hint:"زد حياتك القصوى 8 واستعد 8",
      effect:(run,g)=> { g.run.maxHp += 8; g.run.hp += 8; } },
    { label:"خذ السهم العظمي", hint:"اكسب 35 ذهباً",
      effect:(run,g)=> { g.gold(35); } }
  ]
});

/* =========================================================
   الجولة الخامسة — آثار وحدث
   ========================================================= */
R({ id:"daggerCharm", name:"تميمة الخناجر", glyph:"🗡️", rarity:"uncommon",
  desc:"كل 3 بطاقات تلعبها، ألحق 2 ضرر لكل الأعداء.",
  counterAttack:2 });
R({ id:"sacredDust", name:"غبار مقدّس", glyph:"✨", rarity:"rare",
  desc:"في نهاية كل دور، ألحق 2 ضرر لكل الأعداء، وفي بداية كل دور استعد 1 نقطة حياة.",
  turnEndDamage:2, turnStartHeal:1 });

EVENTS.push({
  id:"sunsetMarket", title:"سوق الغروب", glyph:"🏮",
  text:"خيامٌ صغيرة تُنصب مع غروب الشمس وتُطوى قبل الفجر. بائعٌ أعمى يمدّ يده نحوك: «كل شيء هنا يُشترى، حتى الوقت».",
  choices:[
    { label:"بِع بطاقة من مهملك", hint:"أزل بطاقة واكسب 25 ذهباً",
      effect:(run,g)=> { g.gold(25); if (g.removeCardPrompt) g.removeCardPrompt(); } },
    { label:"اشترِ جرعة", hint:"25 ذهباً مقابل جرعة عشوائية",
      effect:(run,g)=> { if (g.spendGold && !g.spendGold(25)) return; g.gainRandomPotion(); } },
    { label:"اجلس تحت القناديل", hint:"استعد 12 نقطة حياة",
      effect:(run,g)=> { g.heal(12); } }
  ]
});

EVENTS.push({
  id:"sandstormShelter", title:"ملجأ العاصفة", glyph:"🌪",
  text:"العاصفة قادمة، والسور المهدّم هو الملجأ الوحيد. تحت الحجارة بابٌ صغير لا يزال مغلقاً، وخلفك ثلاثون متراً من الرمال المتحركة.",
  choices:[
    { label:"انتظر داخل الملجأ", hint:"استعد 8 نقاط حياة",
      effect:(run,g)=> { g.heal(8); } },
    { label:"اخرج قبل أن تُطمر", hint:"افقد 5 نقاط حياة واكسب 30 ذهباً",
      effect:(run,g)=> { g.run.hp = Math.max(1, g.run.hp - 5); g.gold(30); } },
    { label:"احفر تحت الباب", hint:"جرعة عشوائية و10 ذهباً",
      effect:(run,g)=> { g.gainRandomPotion(); g.gold(10); } }
  ]
});

/* ---------------- نخبة إضافية ---------------- */
E({ id:"tombGuardian", name:"حارس المقبرة", glyph:"🗿", hp:[78,86], tier:"elite", act:2,
  moves:{
    cleave:{ name:"شقّ", dmg:13 },
    ward:{ name:"حراسة", block:14, str:2 },
    hex:{ name:"لعنة القبر", dmg:6, curse:"cursePain" },
    slam:{ name:"هرسة", dmg:9, vuln:1 }
  },
  ai:(e,t,r)=> { if (e.turn % 3 === 0) return "ward"; const p=r(); return p<0.45 ? "cleave" : p<0.75 ? "slam" : "hex"; } });

E({ id:"sandAssassin", name:"سفّاح الرمال", glyph:"🥷", hp:[72,80], tier:"elite", act:3,
  moves:{
    flurry:{ name:"وابل طعنات", dmg:5, times:3 },
    venom:{ name:"طلاء سام", dmg:7, poison:5 },
    vanish:{ name:"اختفاء", block:12, dex:2 },
    execute:{ name:"ضربة قاضية", dmg:20 }
  },
  ai:(e,t,r)=> { if (e.turn % 4 === 3) return "vanish"; const p=r(); if (e.hp < e.maxHp*0.4 && p<0.4) return "execute"; return p<0.5 ? "flurry" : "venom"; } });

ENCOUNTERS[2].elite.push(["tombGuardian"]);
ENCOUNTERS[3].elite.push(["sandAssassin"]);

/* =========================================================
   الجولة الثالثة — إضافات (بطاقات، آثار، أحداث، وضع لا نهائي)
   ========================================================= */

/* ---------------- بطاقات جديدة ---------------- */
C({ id:"guardStrike", name:"ضربة الحارس", type:"attack", cost:1, rarity:"common", hero:"warrior", target:"enemy", glyph:"🛡",
  text:(l,g)=>{const bonus = g && g.combat ? Math.floor((g.combat.player.block||0)/2) : 0; return "ألحق <b>" + (4+(l?3:0)+bonus) + "</b> ضرراً + نصف درعك.";},
  play:(g,t,l)=>{ g.atk(t, 4+(l?3:0) + Math.floor((g.combat.player.block||0)/2)); } });

C({ id:"piercingShot", name:"سهم خارق", type:"attack", cost:2, rarity:"uncommon", hero:"archer", target:"enemy", glyph:"🎯",
  text:(l)=> "ألحق <b>" + (12+(l?4:0)) + "</b> ضرراً <span class='kw'>يتجاهل الدرع</span>.",
  play:(g,t,l)=>{ g.pierce(t, 12+(l?4:0)); } });

C({ id:"venomCloud", name:"سحابة السم", type:"skill", cost:2, rarity:"uncommon", hero:"mage", target:"none", glyph:"☁️",
  text:(l)=> "طبّق <span class='kw'>سم</span> " + (5+(l?3:0)) + " و<span class='kw'>وهن</span> 2 على كل الأعداء.",
  play:(g,t,l)=>{ g.statusAll("poison", 5+(l?3:0)); g.statusAll("weak", 2); } });

C({ id:"shadowGlide", name:"انزلاق الظل", type:"skill", cost:0, rarity:"common", hero:"rogue", target:"none", glyph:"👣", exhaust:true,
  text:(l,g)=> "اكسب " + bv(g,4+(l?3:0)) + " درعاً واسحب بطاقة.",
  play:(g,t,l)=>{ g.block(4+(l?3:0)); g.draw(1); } });

C({ id:"sandMist", name:"حجاب الرمل", type:"skill", cost:1, rarity:"common", hero:"any", target:"none", glyph:"🌫",
  text:(l,g)=> "اكسب " + bv(g,9+(l?4:0)) + " درعاً.",
  play:(g,t,l)=>{ g.block(9+(l?4:0)); } });

C({ id:"oasisDream", name:"حلم الواحة", type:"skill", cost:2, rarity:"rare", hero:"any", target:"none", glyph:"💭", exhaust:true,
  text:(l)=> "استعد <b>" + (7+(l?4:0)) + "</b> نقطة حياة واسحب بطاقتين.",
  play:(g,t,l)=>{ g.heal(7+(l?4:0)); g.draw(2); } });

/* ---------------- آثار جديدة ---------------- */
R({ id:"sunDial", name:"مزولة الشمس", glyph:"🌞", rarity:"uncommon",
  desc:"استعد نقطتي حياة في بداية كل دور.",
  turnStartHeal:2 });
R({ id:"warDrum", name:"طبل الحرب", glyph:"🥁", rarity:"uncommon",
  desc:"ابدأ كل معركة بقوة 2.",
  combatStart:(g)=> g.status("player","str",2) });
R({ id:"goldenScarab", name:"الجعران الذهبي", glyph:"🪙", rarity:"rare",
  desc:"بطاقة إضافية في كل غنيمة.",
  rewardCards:1 });

/* ---------------- أحداث جديدة ---------------- */
EVENTS.push({
  id:"forgottenWell", title:"بئر مهجور", glyph:"🕳",
  text:"حبلٌ بالٍ يتدلى في بئر قديم، والماء في قاعه أسود لا يعكس شيئاً. شيءٌ لامع يلمع في القاع.",
  choices:[
    { label:"انزل إلى القاع", hint:"افقد 7 نقاط حياة واكسب أثراً", cost:0,
      effect:(run,g)=> { run.hp = Math.max(1, run.hp - 7); const id = g.pickRelic(); if (id) g.gainRelic(id); } },
    { label:"املأ قربتك واشرب", hint:"استعد 13 نقطة حياة", cost:0,
      effect:(run,g)=> { g.heal(13); } },
    { label:"ارمِ عملة في البئر", hint:"افقد 25 ذهباً واكسب جرعة", cost:25,
      effect:(run,g)=> { g.gainRandomPotion(); } }
  ] });

EVENTS.push({
  id:"sageShrine", title:"مقام الحكيم", glyph:"🕌",
  text:"مقامٌ صغير منحوت في الصخر، نقشٌ قديم على بابه: «من أعطى الصحراء، أعطته». المارة يتركون هنا قرابينهم.",
  choices:[
    { label:"قدّم قرباناً من ذهبك", hint:"افقد 30 ذهباً وزد حياتك القصوى 8", cost:30,
      effect:(run,g)=> { run.maxHp += 8; run.hp += 8; } },
    { label:"اقرأ النقوش حتى الفجر", hint:"استعد 10 نقاط حياة", cost:0,
      effect:(run,g)=> { g.heal(10); } },
    { label:"خذ الحجر الكريم من المذبح", hint:"افقد 6 نقاط حياة واكسب جرعة و20 ذهباً", cost:0,
      effect:(run,g)=> { run.hp = Math.max(1, run.hp - 6); g.gainRandomPotion(); g.gold(20); } }
  ] });

/* ---------------- إنجاز الأرشيف ---------------- */
ACHIEVEMENTS.push({ id:"bestiary", name:"مؤرّخ الصحراء", glyph:"📖", desc:"سجّل كل أعداء الفصول الثلاثة في أرشيف الأعداء.",
  check:(r, m)=> Object.keys((m && m.bestiary) || {}).filter(id => ENEMIES[id]).length >= Object.keys(ENEMIES).length });

/* =========================================================
   الجولة 18 — نخبة وأحداث جديدة
   ========================================================= */

/* ----- نخبة جديدة ----- */
E({ id:"cityJailer", name:"سجّان المدينة", glyph:"🗝️", hp:[78,86], tier:"elite", act:2,
  moves:{
    shackle:{ name:"قيد حديدي", dmg:9, weak:2 },
    slam:{ name:"صرير الباب", dmg:14 },
    bolster:{ name:"تعزيز الحراسة", block:12, str:2 },
    floodCell:{ name:"إغراق الزنزانة", dmg:6, times:2, vuln:1 }
  },
  ai:(e,t,r)=> {
    if (e.turn % 4 === 1) return "bolster";
    const p = r();
    return p < 0.45 ? "slam" : p < 0.75 ? "shackle" : "floodCell";
  } });

E({ id:"mirrorWarden", name:"حارسة المرايا", glyph:"🪞", hp:[100,110], tier:"elite", act:3,
  moves:{
    reflect:{ name:"انعكاس الضربة", dmg:14, block:8 },
    shards:{ name:"شظايا", dmg:7, times:3 },
    glare:{ name:"وهج", vuln:2, weak:1 },
    mirrorSelf:{ name:"نسخة مرآة", block:10, str:2 }
  },
  ai:(e,t,r)=> {
    if (e.turn % 4 === 3) return "mirrorSelf";
    if (e.turn % 3 === 2) return "glare";
    const p = r();
    return p < 0.55 ? "reflect" : "shards";
  } });

ENCOUNTERS[2].elite.push(["cityJailer"]);
ENCOUNTERS[3].elite.push(["mirrorWarden"]);

/* ----- أحداث الفصل الثالث ----- */
EVENTS.push({
  id:"palaceVault", title:"خزانة القصر", glyph:"🗄️", act:3,
  text:"خزانةٌ من حديد لا يصدأ، قفلها نقشٌ لم يعُد أحد يقرأه. على غطائها غبارٌ لم تُزح عنه يدٌ منذ سقوط المدينة.",
  choices:[
    { label:"اكسر القفل بعضلاتك", hint:"افقد 9 نقاط حياة واكسب أثراً و35 ذهباً", cost:0,
      effect:(run,g)=> { run.hp = Math.max(1, run.hp - 9); g.gold(35); const id = g.pickRelic(); if (id) g.gainRelic(id); } },
    { label:"افتحها بمفتاح اشتريته", hint:"افقد 45 ذهباً واكسب أثراً بلا خسارة حياة", cost:45,
      effect:(run,g)=> { const id = g.pickRelic(); if (id) g.gainRelic(id); } },
    { label:"خذ ما في الدرج الأعلى فقط", hint:"اكسب 25 ذهباً وجرعة", cost:0,
      effect:(run,g)=> { g.gold(25); g.gainRandomPotion(); } }
  ] });

EVENTS.push({
  id:"ghostServants", title:"خدم القصر", glyph:"🫖", act:3,
  text:"أشباحٌ في ثياب خدمٍ تحمل صواني لم يبقَ عليها طعام. أحدهم يمدّ لك كأساً، ويقول بصوتٍ كأنه من تحت الماء: «الضيف لا يُرد».",
  choices:[
    { label:"اشرب ما قدّموه", hint:"استعد 16 نقطة حياة وافقد 20 ذهباً", cost:20,
      effect:(run,g)=> { g.heal(16); } },
    { label:"أعطهم ذهباً واطلب بركتهم", hint:"افقد 35 ذهباً وزد حياتك القصوى 6", cost:35,
      effect:(run,g)=> { run.maxHp += 6; run.hp += 6; } },
    { label:"اعتذر وامضِ", hint:"لا شيء يحدث", cost:0,
      effect:(run,g)=> { } }
  ] });

EVENTS.push({
  id:"prisonerCage", title:"أقفاص الأسرى", glyph:"⛓️", act:3,
  text:"صفٌّ من الأقفاص في باحة القصر، في كل قفصٍ وجهٌ ينظر إليك. أحدهم يهمس: «المفاتيح عند الحارس… أو عند من يدفع أكثر».",
  choices:[
    { label:"حرّرهم جميعاً", hint:"افقد 10 نقاط حياة واكسب 55 ذهباً وجرعة", cost:0,
      effect:(run,g)=> { run.hp = Math.max(1, run.hp - 10); g.gold(55); g.gainRandomPotion(); } },
    { label:"بِعهم للحارس", hint:"اكسب 95 ذهباً وافقد 6 من حياتك القصوى", cost:0,
      effect:(run,g)=> { g.gold(95); run.maxHp = Math.max(20, run.maxHp - 6); run.hp = Math.min(run.hp, run.maxHp); } },
    { label:"حرّر واحداً فقط", hint:"افقد 4 نقاط حياة واكسب 20 ذهباً", cost:0,
      effect:(run,g)=> { run.hp = Math.max(1, run.hp - 4); g.gold(20); } }
  ] });

EVENTS.push({
  id:"mirrorHall", title:"قاعة المرايا", glyph:"🪞", act:3,
  text:"قاعةٌ كل جدارها مرايا، وفي كل مرآة أنت بثيابٍ أخرى. واحدةٌ فقط تُريك ما أنت عليه الآن، والباقي تُريك ما كنتَ ستصير.",
  choices:[
    { label:"انظر في المرآة الصادقة", hint:"اكسب أثراً وافقد 12 نقطة حياة", cost:0,
      effect:(run,g)=> { run.hp = Math.max(1, run.hp - 12); const id = g.pickRelic(); if (id) g.gainRelic(id); } },
    { label:"حطّم المرايا الكاذبة", hint:"افقد 30 ذهباً واكسب جرعتين", cost:30,
      effect:(run,g)=> { g.gainRandomPotion(); g.gainRandomPotion(); } },
    { label:"غطِّ المرايا واخرج", hint:"استعد 9 نقاط حياة", cost:0,
      effect:(run,g)=> { g.heal(9); } }
  ] });

EVENTS.push({
  id:"sandPoet", title:"شاعر الرمال", glyph:"🎻",
  text:"راعٍ يجلس على كثيب، ينشد أبياتاً عن واحةٍ لم يرها أحد. يقول إن من يسمع القصيدة كاملةً حتى النهاية يخرج أخفّ مما دخل.",
  choices:[
    { label:"أنصت حتى آخر بيت", hint:"استعد 12 نقطة حياة", effect:(run,g)=>{ g.heal(12); } },
    { label:"أعطه 30 ذهباً ليعلّمك بيتاً", hint:"طوّر بطاقة من مجموعتك", cost:30, effect:(run,g)=>{ g.upgradeCardPrompt ? g.upgradeCardPrompt() : g.heal(6); } },
    { label:"امضِ في طريقك", hint:"لا شيء", effect:()=>{} }
  ]
});

EVENTS.push({
  id:"derelictCaravan", title:"قافلة تائهة", glyph:"🐪",
  text:"جملان يجرّان عربةً مائلة، وحولها بضائع مبعثرة ولا أحد يحرسها. أثر أقدامٍ كثيرة يبتعد عنها ناحية الشمال.",
  choices:[
    { label:"خذ المؤن وسر", hint:"استعد 20 نقطة حياة واكسب 25 ذهباً", effect:(run,g)=>{ g.heal(20); g.gold(25); } },
    { label:"تتبّع الأثر بحثاً عن أصحابها", hint:"احصل على أثر، وافقد 10 نقاط حياة", effect:(run,g)=>{ g.run.hp = Math.max(1, g.run.hp-10); const r = g.pickRelic(); if(r) g.gainRelic(r); } },
    { label:"اتركها كما هي", hint:"لا شيء", effect:()=>{} }
  ]
});


EVENTS.push({
  id:"drownedLamp", title:"مصباح الغريق", glyph:"🪔", act:2,
  text:"مصباحٌ نحاسي يطفو على وجه الماء العكر، وشعلته ما زالت حيّة رغم الغرق. تحت الماء ظلٌّ يده ممدودة نحو المقبض، لا يتحرك.",
  choices:[
    { label:"اسحب المصباح من يده", hint:"احصل على أثر نادر، واحتمال أن تصيبك لعنة", cost:0,
      effect:(run,g)=> { const r = g.pickRelic("rare"); if (r) g.gainRelic(r);
        if (g.rng.chance(0.5)) { g.addCardToDeck("cursePain"); g.toast("الظل لمس يدك: لعنة دخلت مجموعتك", "bad"); }
        else g.toast("خرج المصباح بلا ثمن", "relic"); } },
    { label:"أطفئ الشعلة وامضِ", hint:"استعد 8 نقاط حياة وأزل بطاقة من مجموعتك", cost:0,
      effect:(run,g)=> { g.heal(8); g.removeCardPrompt(); } },
    { label:"اتركه في مكانه", hint:"لا شيء", cost:0, effect:()=>{} }
  ] });

/* ----- الفصل الثالث: زعيم بديل ----- */
E({ id:"sealKeeper", name:"حارس الأختام", glyph:"👁️", hp:[168,180], tier:"boss", act:3,
  moves:{
    sealStrike:{ name:"ضربة الختم", dmg:14, times:2 },
    dustChoke:{ name:"خنق الغبار", dmg:9, weak:2, poison:3 },
    brandSeal:{ name:"ختم اللعنة", curse:"cursePain", dmg:6, block:10 },
    sealWall:{ name:"جدار الأختام", block:16, str:1 },
    callWarden:{ name:"استدعاء حارس", summon:"stoneSentinel", block:8 },
    lastSeal:{ name:"الختم الأخير", dmg:24 }
  },
  ai:(e,t,r)=>{
    if (e.hp < e.maxHp * 0.5 && !e.enraged){ e.enraged = true; return "lastSeal"; }
    if (e.turn % 6 === 5 && (e.summoned || 0) < 2){ e.summoned = (e.summoned || 0) + 1; return "callWarden"; }
    if (e.turn % 4 === 2) return "brandSeal";
    if (e.turn % 5 === 3) return "sealWall";
    const p = r();
    return p < 0.45 ? "sealStrike" : p < 0.8 ? "dustChoke" : "sealWall";
  } });
ENCOUNTERS[3].boss.push(["sealKeeper"]);

EVENTS.push({
  id:"soulScale", title:"ميزان الأرواح", glyph:"⚖️",
  text:"ميزانٌ نحاسي معلّق في الهواء بلا حامل، كفّتاه تتحرّكان وحدها. صوتٌ من تحت الرمل: «ضع شيئاً، وخذ ما يعادله. لا شيء بلا ثمن».",
  choices:[
    { label:"ضع من عمرك", hint:"تفقد 5 نقاط حياة قصوى، وتحصل على أثر نادر", effect:(run,g)=>{
        run.maxHp = Math.max(20, run.maxHp - 5); run.hp = Math.min(run.hp, run.maxHp);
        const r = g.pickRelic("rare"); if (r) g.gainRelic(r);
      } },
    { label:"ضع 60 ذهباً", hint:"جرعة عشوائية و12 نقطة حياة", cost:60, effect:(run,g)=>{ g.gainRandomPotion(); g.heal(12); } },
    { label:"اقلب الكفّة الفارغة", hint:"احذف بطاقة من مجموعتك واكسب 20 ذهباً", effect:(run,g)=>{ g.removeCardPrompt(()=> g.gold(20)); } }
  ]
});

EVENTS.push({
  id:"sealDoor", title:"باب الأختام", glyph:"🗝️",
  text:"بابٌ حجري في قلب الرمال، على وجهه ثلاثة أختامٍ من النحاس. اثنان مكسوران، والثالث ينبض كأنه قلب. من خلفه صوت ماءٍ يجري.",
  choices:[
    { label:"اكسر الختم الثالث بيدك", hint:"أثر، مقابل 12 نقطة حياة", effect:(run,g)=>{ g.run.hp = Math.max(1, g.run.hp - 12); const r = g.pickRelic(); if (r) g.gainRelic(r); } },
    { label:"افتحه باللعنة", hint:"أضف لعنة إلى مجموعتك، وطوّر بطاقتين", effect:(run,g)=>{ g.addCardToDeck("cursePain"); g.upgradeCardPrompt(()=> g.upgradeCardPrompt()); } },
    { label:"انزع النحاس المكسور", hint:"اكسب 35 ذهباً", effect:(run,g)=>{ g.gold(35); } }
  ]
});

/* ----- الفصل الثاني: زعيم بديل + بطاقتان ----- */
E({ id:"drownJudge", name:"قاضي الغرق", glyph:"⚖️", hp:[140,152], tier:"boss", act:2,
  moves:{
    verdict:{ name:"الحكم", dmg:16, weak:1 },
    drownChain:{ name:"سلسلة الغرق", dmg:8, times:2, poison:2 },
    callWitness:{ name:"استدعاء شاهد", summon:"siltWraith", block:10 },
    judgmentSeal:{ name:"ختم الحكم", curse:"curseOfNile", dmg:6 },
    lastVerdict:{ name:"الحكم الأخير", dmg:26 }
  },
  ai:(e,t,r)=>{
    if (e.hp < e.maxHp * 0.45 && !e.enraged){ e.enraged = true; return "lastVerdict"; }
    if (e.turn % 5 === 3 && (e.summoned || 0) < 2){ e.summoned = (e.summoned || 0) + 1; return "callWitness"; }
    if (e.turn % 4 === 2) return "judgmentSeal";
    const p = r();
    return p < 0.5 ? "verdict" : "drownChain";
  } });
ENCOUNTERS[2].boss.push(["drownJudge"]);

C({ id:"drownVenom", name:"سُمّ الغرق", type:"attack", cost:1, rarity:"common", hero:"any", target:"enemy", glyph:"⚗️",
  text:(l,g)=>{const d=6+(l?2:0);return "ألحق " + dv(g,d) + " ضرراً وطبّق <span class='kw'>سم</span> " + (2+(l?1:0)) + ".";},
  play:(g,t,l)=>{ g.atk(t, 6+(l?2:0)); g.status(t, "poison", 2+(l?1:0)); } });

C({ id:"venomTrap", name:"استغلال السم", type:"attack", cost:1, rarity:"uncommon", hero:"any", target:"enemy", glyph:"🪤",
  text:(l,g)=>{const d=5+(l?3:0);return "ألحق " + dv(g,d) + " ضرراً زائداً <b>2</b> لكل نقطة <span class='kw'>سم</span> على العدو، ثم طبّق <b>1</b> سم.";},
  play:(g,t,l)=>{ const e = (t && t.statuses) ? t : (g.enemyByUid ? g.enemyByUid(t) : null); const p = (e && e.statuses && e.statuses.poison) || 0; g.atk(t, 5+(l?3:0)+p*2); g.status(t,"poison",1); } });

/* ----- آثار v47 ----- */
R({ id:"patienceBracelet", name:"سِوار الصبر", glyph:"⛓️", rarity:"uncommon",
  desc:"ابدأ كل معركة برشاقة 2، فكل بطاقة درع تعطي 2 إضافية.",
  combatStart:(g)=> g.status("player","dex",2) });

R({ id:"scribeLamp", name:"قنديل الكاتب", glyph:"🕯️", rarity:"rare",
  desc:"اسحب بطاقة إضافية في بداية كل دور، وفي دورك الأول طاقة إضافية.",
  turnStartDraw:1, startEnergy:1 });

R({ id:"zealRing", name:"خاتم العزم", glyph:"💠", rarity:"uncommon",
  desc:"في دورك الأول من كل معركة، اكسب طاقة إضافية واحدة.",
  startEnergy:1 });

R({ id:"siltCenser", name:"مبخرة الطمي", glyph:"🪔", rarity:"rare",
  desc:"ابدأ كل معركة بسم 3 على كل الأعداء.",
  combatStart:(g)=> g.statusAll("poison",3) });

/* ----- الفصل الأول: زعيم بديل + حدثان ----- */
E({ id:"wellLady", name:"سيدة البئر", glyph:"🕳️", hp:[92,100], tier:"boss", act:1,
  moves:{
    wellPull:{ name:"سحب إلى البئر", dmg:12, weak:1 },
    blackWater:{ name:"ماء أسود", dmg:7, poison:3 },
    callRats:{ name:"نداء الجرذان", summon:"duneRat", block:8 },
    murmur:{ name:"همهمة", str:2, block:8 },
    finalPull:{ name:"السحب الأخير", dmg:20 }
  },
  ai:(e,t,r)=>{
    if (e.hp < e.maxHp * 0.45 && !e.enraged){ e.enraged = true; return "finalPull"; }
    if (e.turn % 4 === 3 && (e.summoned || 0) < 2){ e.summoned = (e.summoned || 0) + 1; return "callRats"; }
    if (e.turn % 3 === 2) return "murmur";
    const p = r();
    return p < 0.55 ? "wellPull" : "blackWater";
  } });
ENCOUNTERS[1].boss.push(["wellLady"]);

EVENTS.push({
  id:"thirstyTraveler", title:"المسافر العطشان", glyph:"⚱️", act:1,
  text:"رجلٌ جالس في ظل صخرة، شفتاه متشققتان وقربته فارغة. يمد يده بلا كلام، ويشير إلى قربتك المعلّقة على كتفك.",
  choices:[
    { label:"اسقه من قربتك", hint:"تفقد 8 نقاط حياة، وتكسب 5 نقاط حياة قصوى", effect:(run,g)=>{
        g.loseHp(8); run.maxHp += 5; g.heal(5);
      } },
    { label:"خذ متاعه وامضِ", hint:"اكسب 45 ذهباً", effect:(run,g)=>{ g.gold(45); } },
    { label:"اعتذر وامضِ", hint:"لا شيء", effect:()=>{} }
  ]
});

EVENTS.push({
  id:"sandWager", title:"نرد الرمل", glyph:"🪙", act:1,
  text:"رجلٌ ملثّم يقلّب حجرين في كفه: أحدهما أبيض والآخر أسود. «اختر، واربح ضعف ما وضعت. أو اخسر وامضِ صامتاً».",
  choices:[
    { label:"ضع 25 ذهباً", hint:"نصف فرصة: جرعة عشوائية و40 ذهباً، وإلا خسرت الرهان", cost:25,
      effect:(run,g)=>{ if (g.rng.chance(0.5)){ g.gainRandomPotion(); g.gold(40); } else { g.toast("خسرت الرهان"); } } },
    { label:"ضع 60 ذهباً على الأثر", hint:"ثلث فرصة: أثر عشوائي، وإلا خسرت الرهان", cost:60,
      effect:(run,g)=>{ if (g.rng.chance(0.34)){ const r = g.pickRelic(); if (r) g.gainRelic(r); } else { g.toast("خسرت الرهان"); } } },
    { label:"لا تراهن", hint:"لا شيء", effect:()=>{} }
  ]
});

/* ----- بطاقتان للقنّاص + جرعة (v49) ----- */
C({ id:"splitArrow", name:"سهم مشطور", type:"attack", cost:1, rarity:"uncommon", hero:"archer", target:"none", glyph:"🌪️",
  text:(l,g)=>{const d=4+(l?2:0);return "ألحق " + dv(g,d) + " ضرراً لكل الأعداء.";},
  play:(g,t,l)=>{ g.atkAll(4+(l?2:0)); } });

C({ id:"reckoningArrow", name:"سهم الحساب", type:"attack", cost:1, rarity:"rare", hero:"archer", target:"enemy", glyph:"🪶",
  text:(l,g)=>{const n=(g.combat&&g.combat.cardsPlayedThisTurn)||0;const d=4+(l?3:0)+n*2;return "ألحق " + dv(g,d) + " ضرراً زائداً <b>2</b> لكل بطاقة لعبتها هذا الدور.";},
  play:(g,t,l)=>{ const n=(g.combat&&g.combat.cardsPlayedThisTurn)||0; g.atk(t, 4+(l?3:0)+n*2); } });

P({ id:"hunterPotion", name:"جرعة الصيّاد", glyph:"🪃", rarity:"uncommon", target:"none",
  desc:"هشاشة 2 على كل الأعداء، واسحب بطاقة.",
  use:(g)=>{ g.statusAll("vuln",2); g.draw(1); } });

/* ----- بطاقة لكل بطل (v50) ----- */
C({ id:"bleedingStrike", name:"ضربة الجرح", type:"attack", cost:1, rarity:"uncommon", hero:"warrior", target:"enemy", glyph:"🩸",
  text:(l,g)=>{const d=13+(l?4:0);return "تفقد <b>4</b> نقاط حياة، وألحق " + dv(g,d) + " ضرراً.";},
  play:(g,t,l)=>{ g.loseHp(4); g.atk(t, 13+(l?4:0)); } });

C({ id:"risingFlame", name:"لهيب متصاعد", type:"attack", cost:2, rarity:"uncommon", hero:"mage", target:"enemy", glyph:"🪄",
  text:(l,g)=>{const d=6+(l?2:0);return "ألحق " + dv(g,d) + " ضرراً، ومرّتين إن كان العدو <span class='kw'>محترقاً</span>.";},
  play:(g,t,l)=>{ const e=(t&&t.statuses)?t:null; const burn=(e&&e.statuses.burn)||0; const d=6+(l?2:0); g.atk(t, burn>0?d*2:d); } });

C({ id:"pickpocket", name:"نشل", type:"attack", cost:1, rarity:"common", hero:"rogue", target:"enemy", glyph:"🗡️",
  text:(l,g)=>{const d=6+(l?3:0);return "ألحق " + dv(g,d) + " ضرراً واكسب " + (8+(l?4:0)) + " ذهباً.";},
  play:(g,t,l)=>{ g.atk(t, 6+(l?3:0)); g.gold(8+(l?4:0)); } });

C({ id:"pinningShot", name:"سهم التثبيت", type:"attack", cost:1, rarity:"uncommon", hero:"archer", target:"enemy", glyph:"🕸️",
  text:(l,g)=>{const d=6+(l?3:0);return "ألحق " + dv(g,d) + " ضرراً وطبّق <span class='kw'>ضعف</span> " + (2+(l?1:0)) + ".";},
  play:(g,t,l)=>{ g.atk(t, 6+(l?3:0)); g.status(t,"weak",2+(l?1:0)); } });

/* ----- أحداث الفصل الثاني + جرعة نادرة (v51) ----- */
EVENTS.push({
  id:"cityVault", title:"خزانة المدينة", glyph:"🔒", act:2,
  text:"بابٌ حديدي في جدار غارق، خلفه صناديق نحاسية وعليها بطاقةٌ واحدة معلّقة بخيط. القفل صدئ لكنه ما زال متماسكاً.",
  choices:[
    { label:"اكسر القفل بالعتلة", hint:"اكسب 70 ذهباً وجرعة عشوائية، وتفقد 10 نقاط حياة", effect:(run,g)=>{
        g.run.hp = Math.max(1, g.run.hp - 10); g.gold(70); g.gainRandomPotion();
      } },
    { label:"خذ البطاقة المعلّقة", hint:"بطاقة نادرة عشوائية تنضم لمجموعتك", effect:(run,g)=>{
        const id = (g.pickRewardCards(1, 25) || [])[0]; if (id) g.addCardToDeck(id);
      } },
    { label:"امضِ في طريقك", hint:"لا شيء", effect:()=>{} }
  ]
});

EVENTS.push({
  id:"lastDrowning", title:"الغريق الأخير", glyph:"🩸", act:2,
  text:"يدٌ تخرج من الماء الأسود وتتشبّث بحافة الحجر. على إصبعها خاتمٌ نحاسي، واليد لا تتحرك ولا تغرق.",
  choices:[
    { label:"اسحبه من الماء", hint:"تفقد 6 نقاط حياة، وتكسب 4 حياة قصوى وشفاء 10", effect:(run,g)=>{
        g.loseHp(6); run.maxHp += 4; g.heal(10);
      } },
    { label:"خذ الخاتم واتركه", hint:"أثر عشوائي، ولعنة الألم تنضم لمجموعتك", effect:(run,g)=>{
        const r = g.pickRelic(); if (r) g.gainRelic(r); g.addCardToDeck("cursePain");
      } },
    { label:"اتركه وامضِ", hint:"لا شيء", effect:()=>{} }
  ]
});

P({ id:"sacrificePotion", name:"جرعة التضحية", glyph:"🪓", rarity:"rare", target:"none",
  desc:"افقد 6 نقاط حياة، واكسب قوة 2 ورشاقة 2 بشكل دائم.",
  use:(g)=>{ g.loseHp(6); g.status("player","str",2); g.status("player","dex",2); } });

/* ----- بطاقة شفاء محايدة (v52) ----- */
C({ id:"smallSpring", name:"نبع صغير", type:"skill", cost:1, rarity:"uncommon", hero:"any", target:"none", glyph:"🐟",
  text:(l,g)=>{const h=6+(l?3:0);const b=4+(l?2:0);return "استعد " + h + " نقاط حياة واكسب " + bv(g,b) + " درعاً.";},
  play:(g,t,l)=>{ g.heal(6+(l?3:0)); g.block(6+(l?2:0)); } });

/* ----- أحداث الفصل الثالث (v53) ----- */
EVENTS.push({
  id:"sultanTable", title:"مائدة السلطان", glyph:"🍽️", act:3,
  text:"مائدة طويلة في قاعة خالية، عليها أطباق لم يمسّها أحد وصينية ذهبية في الطرف. الهواء بارد، والطعام ساخن — وهذا أسوأ ما فيه.",
  choices:[
    { label:"كل واشرب حتى الشبع", hint:"استعد 25 نقطة حياة، وافقد 15 ذهباً", effect:(run,g)=>{
        g.heal(25); run.gold = Math.max(0, run.gold - 15);
      } },
    { label:"خذ الصينية الذهبية", hint:"اكسب 80 ذهباً، ولعنة الألم تنضم لمجموعتك", effect:(run,g)=>{
        g.gold(80); g.addCardToDeck("cursePain");
      } },
    { label:"امضِ ولا تلمس شيئاً", hint:"لا شيء", effect:()=>{} }
  ]
});

EVENTS.push({
  id:"palaceArmory", title:"قاعة الأسلحة", glyph:"🏛️", act:3,
  text:"صفوف من الأسلحة على الجدران، كلها مصقولة كأنها جديدة. على الرفّ سيفان متشابهان، وفي الزاوية درعٌ ثقيل وصندوق حديد خفيف.",
  choices:[
    { label:"خذ السيف واصقل سلاحك", hint:"طوّر بطاقتين من مجموعتك", effect:(run,g)=>{ g.upgradeCardPrompt(()=> g.upgradeCardPrompt()); } },
    { label:"خذ الدرع", hint:"اكسب 7 حياة قصوى واستعد 7", effect:(run,g)=>{ run.maxHp += 7; g.heal(7); } },
    { label:"بِع الحديد", hint:"اكسب 55 ذهباً", effect:(run,g)=>{ g.gold(55); } }
  ]
});

EVENTS.push({
  id:"palaceFountain", title:"نافورة القصر", glyph:"⛲", act:3,
  text:"نافورة تعمل بلا صوت في وسط الصحن، ماؤها صافٍ كأنه زجاج. في قاعها عملات قديمة، وعلى حافتها نقشٌ: «من يشرب ينسى، ومن يغتسل يُنسى».",
  choices:[
    { label:"اغتسل في الماء", hint:"احذف بطاقة من مجموعتك", effect:(run,g)=>{ g.removeCardPrompt(); } },
    { label:"اشرب حتى ترتوي", hint:"استعد 18 نقطة حياة", effect:(run,g)=>{ g.heal(18); } },
    { label:"ارمِ عملة واستخرج ما في القاع", hint:"احصل على أثر، وافقد 12 نقطة حياة", effect:(run,g)=>{
        g.run.hp = Math.max(1, g.run.hp - 12); const r = g.pickRelic(); if (r) g.gainRelic(r);
      } }
  ]
});

/* ----- أثر v54 ----- */
R({ id:"goldRing", name:"خاتم الذهب", glyph:"🪙", rarity:"rare",
  desc:"كل ذهب تكسبه يزيد 25%.",
  goldMod:0.25 });

/* ----- حدث v55: سوق الغرقى (الفصل الثاني) ----- */
EVENTS.push({
  id:"drownedMarket", title:"سوق الغرقى", glyph:"🛶", act:2,
  text:"أكشاك خشبية عائمة على ماء ساكن، والباعة يبيعون ما انتُشل من بيوت غرقى: زجاجات هواء، صناديق مغلقة، وبطاقات مبللة ما زال حبرها ظاهراً. لا أحد يسأل من أنت، ولا أحد ينظر في عينيك.",
  choices:[
    { label:"اشترِ زجاجة هواء", hint:"ادفع 40 ذهباً: استعد 18 حياة و+4 حياة قصوى", effect:(run,g)=>{
        run.gold = Math.max(0, run.gold - 40); run.maxHp += 4; g.heal(18);
      } },
    { label:"بِع بطاقة من مجموعتك", hint:"احذف بطاقة واكسب 55 ذهباً", effect:(run,g)=>{
        g.gold(55); g.removeCardPrompt();
      } },
    { label:"افتح صندوقاً مغلقاً", hint:"احصل على أثر، وافقد 10 نقاط حياة", effect:(run,g)=>{
        run.hp = Math.max(1, run.hp - 10); const r = g.pickRelic(); if (r) g.gainRelic(r);
      } }
  ]
});

/* ----- بطاقات v56: تعميق بطل القوس (كان أقل الأبطال بطاقات) ----- */
C({ id:"windArrow", name:"سهم الرياح", type:"attack", cost:0, rarity:"common", hero:"archer", target:"enemy", glyph:"🌬️",
  text:(l,g)=>{const d=3+(l?2:0);return "ألحق " + dv(g,d) + " ضرراً، واسحب بطاقة.";},
  play:(g,t,l)=>{ g.atk(t, 3+(l?2:0)); g.draw(1); } });

C({ id:"duskVolley", name:"وابل الغسق", type:"attack", cost:2, rarity:"rare", hero:"archer", target:"none", glyph:"🌆",
  text:(l,g)=>{const d=4+(l?2:0);return "ألحق " + dv(g,d) + " ضرراً لكل الأعداء <b>مرّتين</b>.";},
  play:(g,t,l)=>{ g.atkAll(4+(l?2:0), 2); } });

/* ----- حدث v57: بائع الماء (الفصل الأول) ----- */
EVENTS.push({
  id:"waterSeller", title:"بائع الماء", glyph:"🫙", act:1,
  text:"غلامٌ يجرّ قربةً على ظهر حمار، والهواء يقتل من ثقله. يبيع الكأس بذهب، ويقايض بالعرق، ولا يعطي شيئاً بلا مقابل. الحمار ينظر إليك كأنه يعرف كم بقي لك.",
  choices:[
    { label:"اشترِ كأسين واشرب", hint:"ادفع 25 ذهباً: استعد 12 نقطة حياة", cost:25,
      effect:(run,g)=>{ run.gold = Math.max(0, run.gold - 25); g.heal(12); } },
    { label:"اعمل معه ساعة على البئر", hint:"اكسب 40 ذهباً، وافقد 5 نقاط حياة", effect:(run,g)=>{
        run.hp = Math.max(1, run.hp - 5); g.gold(40);
      } },
    { label:"امضِ صامتاً", hint:"لا شيء", effect:()=>{} }
  ]
});

/* ----- جرعة v58 ----- */
P({ id:"sandFlask", name:"قارورة الرمل", glyph:"🏺", rarity:"uncommon", target:"none",
  desc:"اكسب 10 درعاً، وطبّق هشاشة 2 على كل الأعداء.",
  use:(g)=>{ g.block(10); g.statusAll("vuln",2); } });

/* ----- عدو v59: سحلية الشمس (الفصل الأول) ----- */
E({ id:"sunLizard", name:"سحلية الشمس", glyph:"🦎", hp:[26,30], tier:"normal", act:1,
  moves:{
    tail:{ name:"ذيل قاطع", dmg:9 },
    glare:{ name:"وهج", dmg:4, vuln:2 },
    shed:{ name:"انسلاخ", block:8, str:1 }
  },
  ai:(e,t,r)=> { const p = r(); if(e.turn%3===2) return "glare"; return p<0.62?"tail":p<0.88?"glare":"shed"; } });

/* ----- حدث v60: حارس العبّارة (الفصل الثاني) ----- */
EVENTS.push({
  id:"ferryKeeper", title:"حارس العبّارة", glyph:"⛵", act:2,
  text:"رجل طويل واقف في ماءٍ يصل إلى ركبتيه، يمسك حبلاً مربوطاً بعبّارة خشبية. «العبور بثمنه»، يقول، ولا يشرح ما الثمن. العبّارة تتسع لشخص واحد، والماء خلفها أسود تماماً.",
  choices:[
    { label:"ادفع الأجرة", hint:"ادفع 35 ذهباً: بطاقة نادرة عشوائية تنضم لمجموعتك", cost:35,
      effect:(run,g)=>{ const pool = g.cardPool().filter(c => c.rarity === "rare"); const pick = pool.length ? g.rng.pick(pool) : null; if (pick) g.addCardToDeck(pick.id); } },
    { label:"اعمل مجدّفاً مكانه", hint:"اكسب 50 ذهباً، وافقد 8 نقاط حياة", effect:(run,g)=>{
        run.hp = Math.max(1, run.hp - 8); g.gold(50);
      } },
    { label:"اقفز واسبح", hint:"افقد 12 نقطة حياة، واكسب 6 حياة قصوى وشفاء 6", effect:(run,g)=>{
        run.hp = Math.max(1, run.hp - 12); run.maxHp += 6; g.heal(6);
      } }
  ]
});

/* ----- أثر v61 ----- */
R({ id:"ghoulFang", name:"ناب الغول", glyph:"🦷", rarity:"rare",
  desc:"عند قتل عدو، اكسب 1 قوة في هذه المعركة.",
  enemyKilled:(g)=>{ try { g.status("player","str",1); } catch(e){} } });

/* ----- حدث v62: عتبة الفجر (الفصل الثالث) ----- */
EVENTS.push({
  id:"dawnGate", title:"عتبة الفجر", glyph:"🌅", act:3,
  text:"بابٌ من حجر أبيض في نهاية ممر طويل، عليه نقش: «من دخل خفيفاً خرج ثقيلاً، ومن دخل ثقيلاً خرج خفيفاً». خلفه ضوء لا يشبه شمس الصحراء، ولا يرمي ظلاً.",
  choices:[
    { label:"اترك سلاحك عند العتبة", hint:"احذف بطاقة من مجموعتك، واستعد 15 نقطة حياة", effect:(run,g)=>{
        g.heal(15); g.removeCardPrompt();
      } },
    { label:"ادخل بما معك", hint:"تفقد 10 من حياتك القصوى، وتأخذ أثراً", effect:(run,g)=>{
        run.maxHp = Math.max(20, run.maxHp - 10); run.hp = Math.min(run.hp, run.maxHp);
        const r = g.pickRelic(); if (r) g.gainRelic(r);
      } },
    { label:"امضِ ولا تدخل", hint:"لا شيء", effect:()=>{} }
  ]
});

/* ----- عدو v63: عنكبوت المقبرة (الفصل الثاني) ----- */
E({ id:"graveSpider", name:"عنكبوت المقبرة", glyph:"🕷️", hp:[40,46], tier:"normal", act:2,
  moves:{
    bite:{ name:"لدغة مخدّرة", dmg:10 },
    web:{ name:"شبكة كفن", dmg:4, weak:2 },
    swarm:{ name:"حشد الصغار", dmg:6, times:2 }
  },
  ai:(e,t,r)=> { if(e.turn%3===1) return "web"; const p=r(); return p<0.55?"bite":"swarm"; } });

/* ----- بطاقة v64: زوبعة اليد (المحارب) ----- */
C({ id:"handStorm", name:"زوبعة اليد", type:"attack", cost:2, rarity:"uncommon", hero:"warrior", target:"enemy", glyph:"🌀",
  text:(l,g)=>{ const per = l?5:4; return "ألحق <b>" + per + "</b> ضرراً عن كل بطاقة في يدك."; },
  play:(g,t,l)=>{ const per = l?5:4; const n = g.combat ? g.combat.hand.length : 0; g.atk(t, per * n); } });

/* ----- أثر v65: خاتم الغسق ----- */
R({ id:"duskRing", name:"خاتم الغسق", glyph:"💍", rarity:"rare",
  desc:"أول بطاقة تلعبها في كل دور لا تكلّف طاقة.",
  firstCardFree:1 });

/* ----- جرعة v66: زيت الغسق ----- */
P({ id:"mudFlask", name:"قارورة الوحل", glyph:"🟤", rarity:"uncommon", target:"none",
  desc:"طبّق 3 هشاشة و3 وهن على كل الأعداء.", use:(g)=>{ g.statusAll("vuln",3); g.statusAll("weak",3); } });
P({ id:"duskOil", name:"زيت الغسق", glyph:"🫗", rarity:"uncommon", target:"none",
  desc:"اسحب 3 بطاقات، واحصل على نقطة طاقة إضافية.",
  use:(g)=>{ g.draw(3); if (g.combat) g.combat.energy += 1; } });

/* ----- حدث v67: خيّاط الأكفان (الفصل الأول) ----- */
EVENTS.push({
  id:"shroudTailor", title:"خيّاط الأكفان", glyph:"🧵", act:1,
  text:"رجل يجلس على حجر، يخيط كفناً أبيض بإبرة عظمية. يرفع عينيه فقط حين تقترب: «كل من مرّ من هنا احتاج واحداً. بعضهم اشتراه مقدّماً». ثم يعود للخياطة.",
  choices:[
    { label:"اشترِ كفناً مقدّماً", hint:"ادفع 25 ذهباً: احذف بطاقة من مجموعتك", cost:25,
      effect:(run,g)=>{ if (g.removeCardPrompt) g.removeCardPrompt(); } },
    { label:"اعمل عنده ساعة", hint:"اكسب 18 ذهباً، واخسر 3 نقاط حياة من الإبرة",
      effect:(run,g)=>{ run.hp = Math.max(1, run.hp - 3); g.gold(18); } },
    { label:"امضِ", hint:"لا شيء", effect:()=>{} }
  ]
});

/* ----- عدو v68: ضبع الرمال (الفصل الأول) ----- */
E({ id:"sandHyena", name:"ضبع الرمال", glyph:"🐺", hp:[27,32], tier:"normal", act:1,
  moves:{
    bite:{ name:"عضّة", dmg:9 },
    cackle:{ name:"قهقهة", dmg:4, weak:1 },
    frenzy:{ name:"نوبة", dmg:4, times:2 }
  },
  ai:(e,t,r)=> { if(e.turn%3===2) return "cackle"; const p=r(); return p<0.55?"bite":"frenzy"; } });

/* ----- أثر v69: قلب الصحراء ----- */
R({ id:"desertHeart", name:"قلب الصحراء", glyph:"🫀", rarity:"uncommon",
  desc:"إذا كانت حياتك تحت النصف، هجماتك تلحق +2 ضرر.",
  lowHpAtk:2 });

/* ----- بطاقة v70: قربان الرمل ----- */
C({ id:"sandOffering", name:"قربان الرمل", type:"skill", cost:0, rarity:"uncommon", hero:"any", target:"none", glyph:"🩸",
  text:(l,g)=>{ const b=8+(l?3:0); return "افقد 3 نقاط حياة، واكسب " + bv(g,b) + " درعاً."; },
  play:(g,t,l)=>{ const run=g.run; if(run) run.hp=Math.max(1, run.hp-3); g.block(8+(l?3:0)); } });

/* ----- عدو v71: أمير الطمي (نخبة الفصل الثاني) ----- */
E({ id:"siltPrince", name:"أمير الطمي", glyph:"🟤", hp:[80,88], tier:"elite", act:2,
  moves:{
    siltLash:{ name:"سوط الطمي", dmg:13 },
    drown:{ name:"غمر", dmg:7, times:2 },
    mudArmor:{ name:"درع الطين", block:14, str:1 },
    mire:{ name:"وحل", weak:2, vuln:2 }
  },
  ai:(e,t,r)=> {
    if (e.turn % 4 === 1) return "mudArmor";
    const p = r();
    return p < 0.4 ? "drown" : p < 0.75 ? "siltLash" : "mire";
  } });
