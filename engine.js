/* =========================================================
   حرب البطاقات — محرّك اللعبة
   كل حالة اللعبة هنا: الخريطة، القتال، الحفظ، المكافآت.
   ========================================================= */
"use strict";

/* ---------------- عشوائية قابلة للتكرار ---------------- */
function hashSeed(str){
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++){ h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  return h >>> 0;
}
class Rng {
  constructor(seed){ this.s = (typeof seed === "number" ? seed : hashSeed(String(seed))) >>> 0 || 1; }
  next(){
    this.s = (this.s + 0x6D2B79F5) >>> 0;
    let t = this.s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  int(a, b){ return a + Math.floor(this.next() * (b - a + 1)); }
  pick(arr){ return arr[Math.floor(this.next() * arr.length)]; }
  chance(p){ return this.next() < p; }
  shuffle(arr){
    for (let i = arr.length - 1; i > 0; i--){ const j = Math.floor(this.next() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; }
    return arr;
  }
}

/* ---------------- أدوات ---------------- */
const SAVE_KEY = "hb_run_v1";
const META_KEY = "hb_meta_v1";
const SETTINGS_KEY = "hb_settings_v1";
const CARD_LIMIT = 10;

function todayKey(d){
  const x = d || new Date();
  const m = String(x.getMonth() + 1).padStart(2, "0");
  const day = String(x.getDate()).padStart(2, "0");
  return x.getFullYear() + "-" + m + "-" + day;
}
function clone(o){ return JSON.parse(JSON.stringify(o)); }
function fmt(n){ return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ","); }

const STATUS_KEYS = ["str","dex","vuln","weak","poison","burn","regen","thorns"];
function blankStatus(){ const s = {}; STATUS_KEYS.forEach(k => s[k] = 0); return s; }

/* =========================================================
   الحالة العامة
   ========================================================= */
const G = {
  run: null,
  combat: null,
  rng: new Rng(Date.now()),
  enemyQueue: [],
  enemyIndex: 0,
  meta: null,
  settings: null,

  /* ---------- الحفظ ---------- */
  loadMeta(){
    try { this.meta = JSON.parse(localStorage.getItem(META_KEY)) || null; } catch(e){ this.meta = null; }
    /* SIM-FIX-12: a wrong-shape stored value (e.g. the string "12345") is truthy
       but not an object — assigning this.meta.heroes on it throws TypeError in
       strict mode and kills the boot. Reset any non-object value to defaults. */
    if (!this.meta || typeof this.meta !== "object" || Array.isArray(this.meta)){
      this.meta = { runs: 0, wins: 0, bestScore: 0, bestFloor: 0, kills: 0, heroes: {}, daily: {}, version: 1 };
    }
    if (!this.meta.heroes || typeof this.meta.heroes !== "object" || Array.isArray(this.meta.heroes)) this.meta.heroes = {};
    if (!this.meta.daily || typeof this.meta.daily !== "object" || Array.isArray(this.meta.daily)) this.meta.daily = {};
    if (!this.meta.bestiary || typeof this.meta.bestiary !== "object") this.meta.bestiary = {};
    if (!this.meta.hints || typeof this.meta.hints !== "object") this.meta.hints = {};
    if (this.meta.history !== undefined && !Array.isArray(this.meta.history)) this.meta.history = [];
    return this.meta;
  },
  saveMeta(){ try { localStorage.setItem(META_KEY, JSON.stringify(this.meta)); } catch(e){} },

  /* أرشيف الأعداء: يُسجَّل العدو بعد أول مواجهة له */
  noteEnemy(id){
    if (!ENEMIES[id]) return false;
    if (!this.meta) this.loadMeta();
    if (!this.meta.bestiary || typeof this.meta.bestiary !== "object") this.meta.bestiary = {};
    const isNew = !this.meta.bestiary[id];
    this.meta.bestiary[id] = (this.meta.bestiary[id] || 0) + 1;
    this.saveMeta();
    if (isNew && this.run) { try { this.checkAchievements(); } catch(e){} }
    return isNew;
  },
  bestiarySeen(){ return Object.keys((this.meta && this.meta.bestiary) || {}).filter(id => ENEMIES[id]); },
  loadSettings(){
    try { this.settings = JSON.parse(localStorage.getItem(SETTINGS_KEY)) || null; } catch(e){ this.settings = null; }
    /* SIM-FIX-12: same wrong-shape class as loadMeta — a truthy non-object
       (e.g. "12345") would throw on `this.settings.advisor = ...` below. */
    if (!this.settings || typeof this.settings !== "object" || Array.isArray(this.settings)) this.settings = { sound: true, vibrate: true, fast: false, advisor: true };
    if (this.settings.advisor === undefined) this.settings.advisor = true;
    return this.settings;
  },
  saveSettings(){ try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(this.settings)); } catch(e){} },

  saveRun(){
    if (!this.run){ try { localStorage.removeItem(SAVE_KEY); } catch(e){} return; }
    try {
      this.run.rngState = this.rng.s;
      localStorage.setItem(SAVE_KEY, JSON.stringify(this.run));
    } catch(e){}
  },
  loadSavedRun(){
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return null;
      const r = JSON.parse(raw);
      if (!r || !r.hero || !HEROES[r.hero]) return null;
      return r;
    } catch(e){ return null; }
  },
  clearSave(){ try { localStorage.removeItem(SAVE_KEY); } catch(e){} },

  /* ---------- بداية رحلة ---------- */
  newRun(heroId, seedText, opts){
    opts = opts || {};
    const hero = HEROES[heroId] || HEROES.warrior;
    const diffId = opts.difficulty || (this.meta && this.meta.difficulty) || "normal";
    const diff = DIFFICULTIES[diffId] || DIFFICULTIES.normal;
    const startHp = Math.max(1, Math.round(hero.hp * diff.hpMul));
    const seed = seedText || ("run-" + Date.now());
    this.rng = new Rng(seed);
    const run = {
      version: 2,
      seed: seed,
      seedText: seedText || "",
      daily: !!opts.daily,
      dailyKey: opts.daily ? todayKey() : "",
      hero: hero.id,
      difficulty: diff.id,
      hp: startHp, maxHp: startHp,
      gold: 99,
      maxEnergy: hero.energy,
      deck: hero.deck.map(id => ({ id: id, up: 0 })),
      relics: [hero.relic],
      potions: [null, null, null],
      act: 1, cycle: 1, floor: 0,
      map: null, nodeId: null, path: [],
      kills: 0, elites: 0, bosses: 0,
      score: 0,
      startedAt: Date.now(),
      combat: null,
      pending: null,
      stats: { damageDealt: 0, damageTaken: 0, cardsPlayed: 0, goldEarned: 0, turns: 0, biggestHit: 0, elites: 0, bosses: 0 }
    };
    (diff.startPotions || []).forEach((pid, i) => { run.potions[i] = pid; });
    run.map = this.generateAct(1);
    this.run = run;
    this.combat = null;
    // أثر البداية
    const relic = RELICS[hero.relic];
    if (relic && relic.onPickup) relic.onPickup(run, this);
    this.meta.runs = (this.meta.runs || 0) + 1;
    this.saveMeta();
    this.saveRun();
    return run;
  },

  resumeRun(saved){
    this.run = saved;
    this.rng = new Rng(saved.rngState || hashSeed(saved.seed || "x"));
    this.combat = saved.combat || null;
    if (this.combat){
      // استكمال دور اللاعب إن انقطع الحفظ في دور العدو
      if (this.combat.phase === "enemy") this.combat.phase = "player";
    }
    return this.run;
  },

  /* ---------- الخريطة ---------- */
  generateAct(act){
    const rng = this.rng;
    const floors = 15;
    const map = { act: act, floors: [], boss: null };
    for (let f = 0; f < floors; f++){
      let count;
      if (f === 0 || f === floors - 1) count = 1;
      else if (f === floors - 2) count = rng.int(2, 3);
      else count = rng.int(2, 4);
      const row = [];
      for (let i = 0; i < count; i++){
        row.push({
          id: "n" + f + "_" + i,
          floor: f,
          idx: i,
          type: this.pickNodeType(act, f, i, floors, rng),
          next: [],
          done: false
        });
      }
      map.floors.push(row);
    }
    map.floors[floors - 1][0].type = "boss";
    // وصلات
    for (let f = 0; f < floors - 1; f++){
      const cur = map.floors[f], nxt = map.floors[f + 1];
      cur.forEach((node, i) => {
        const ratio = cur.length === 1 ? 0 : i / (cur.length - 1);
        let j = Math.round(ratio * (nxt.length - 1));
        const targets = new Set([j]);
        if (nxt.length > 1){
          if (rng.chance(0.45) && j + 1 < nxt.length) targets.add(j + 1);
          else if (rng.chance(0.3) && j - 1 >= 0) targets.add(j - 1);
        }
        targets.forEach(t => node.next.push(nxt[t].id));
      });
      // ضمان أن لكل عقدة أب
      nxt.forEach((node, j) => {
        const hasParent = cur.some(n => n.next.indexOf(node.id) >= 0);
        if (!hasParent){
          const ratio = nxt.length === 1 ? 0 : j / (nxt.length - 1);
          const i = Math.round(ratio * (cur.length - 1));
          cur[i].next.push(node.id);
        }
      });
    }
    map.boss = map.floors[floors - 1][0];
    return map;
  },

  pickNodeType(act, floor, idx, floors, rng){
    if (floor === 0) return "combat";
    if (floor === floors - 1) return "boss";
    if (floor === 8) return "treasure";
    if (floor === floors - 2) return "rest";
    const r = rng.next();
    if (floor >= 3 && r < 0.13) return "elite";
    if (r < 0.50) return "combat";
    if (r < 0.68) return "event";
    if (r < 0.80) return "shop";
    if (r < 0.92) return "rest";
    return "treasure";
  },

  currentNode(){
    if (!this.run || !this.run.nodeId) return null;
    const map = this.run.map;
    for (const row of map.floors) for (const n of row) if (n.id === this.run.nodeId) return n;
    return null;
  },
  nodeById(id){
    const map = this.run.map;
    for (const row of map.floors) for (const n of row) if (n.id === id) return n;
    return null;
  },
  reachableNodes(){
    const run = this.run;
    if (!run) return [];
    if (!run.nodeId) return [run.map.floors[0][0]];
    const cur = this.nodeById(run.nodeId);
    if (!cur) return [run.map.floors[0][0]];
    const ids = cur.next;
    const out = [];
    ids.forEach(id => { const n = this.nodeById(id); if (n) out.push(n); });
    return out;
  },

  /* ---------- دخول عقدة ---------- */
  enterNode(id){
    const run = this.run;
    const node = this.nodeById(id);
    if (!node) return null;
    if (run.nodeId && run.nodeId !== id){
      const cur = this.nodeById(run.nodeId);
      if (cur) cur.done = true;
    }
    run.nodeId = id;
    run.floor = node.floor;
    run.pending = node.type;
    this.saveRun();
    return node;
  },

  /* ---------- مواجهات ---------- */
  encounterFor(kind, act){
    const rng = this.rng;
    const table = ENCOUNTERS[Math.min(3, act)] || ENCOUNTERS[3];
    const pool = table[kind] || table.normal;
    return rng.pick(pool).slice();
  },

  /* ---------- القتال ---------- */
  startCombat(kind, enemyIds){
    const run = this.run;
    const ids = enemyIds || this.encounterFor(kind || "normal", run.act);
    const cycle = run.cycle || 1;
    const scale = 1 + 0.22 * (cycle - 1);
    const enemies = ids.map((id, i) => this.makeEnemy(id, i, scale, cycle));
    // تلطيف مواجهات الجماعة: عدوّان أو ثلاثة في مواجهة واحدة يخفّفان قليلاً
    const crowd = ids.length >= 3 ? { hp: 0.72, dmg: 0.78 } : ids.length === 2 ? { hp: 0.82, dmg: 0.85 } : { hp: 1, dmg: 1 };
    enemies.forEach(e => {
      e.dmgMul = crowd.dmg;
      if (crowd.hp < 1){ const h = Math.max(1, Math.round(e.maxHp * crowd.hp)); e.maxHp = h; e.hp = h; }
    });
    const c = {
      kind: kind || "normal",
      enemies: enemies,
      player: { block: 0, statuses: blankStatus() },
      hand: [], draw: [], discard: [], exhaust: [], powerZone: [],
      powers: [],
      energy: run.maxEnergy,
      maxEnergy: run.maxEnergy,
      turn: 0,
      phase: "player",
      cardsPlayedThisTurn: 0,
      cardsPlayedTotal: 0,
      attackCardsThisTurn: 0,
      firstHitTaken: false,
      rewardGiven: false,
      fx: [],
      log: [],
      ended: false
    };
    this.combat = c;
    run.combat = c;
    // بناء مجموع السحب
    c.draw = this.rng.shuffle(run.deck.map(card => ({ id: card.id, up: card.up || 0, uid: "c" + Math.random().toString(36).slice(2, 9) })));
    this.rollAllIntents();
    this.startPlayerTurn(true);
    // آثار بداية المعركة والعهود بعد بدء الدور الأول،
    // لأن startPlayerTurn يصفّر الدرع — وإلا يضيع درع البداية.
    run.relics.forEach(rid => { const r = RELICS[rid]; if (r && r.combatStart) r.combatStart(this); });
    if (run.pactBlock) this.block(run.pactBlock);
    if (run.pactStr) this.status("player", "str", run.pactStr);
    if (run.pactDex) this.status("player", "dex", run.pactDex);
    if (run.pactPoison) this.status("player", "poison", run.pactPoison);
    this.saveRun();
    return c;
  },

  diff(){
    const id = this.run && this.run.difficulty;
    return DIFFICULTIES[id] || DIFFICULTIES.normal;
  },

  setDifficulty(id){
    if (!DIFFICULTIES[id]) return;
    if (!this.meta) this.meta = {};
    this.meta.difficulty = id;
    this.saveMeta();
  },

  makeEnemy(id, idx, scale, cycle){
    const def = ENEMIES[id] || ENEMIES.duneRat;
    try { this.noteEnemy(id); } catch(e){}
    const hp = Math.round(this.rng.int(def.hp[0], def.hp[1]) * scale * this.diff().enemyHpMul);
    return {
      uid: "e" + idx + "_" + id,
      id: id,
      name: def.name,
      glyph: def.glyph,
      tier: def.tier,
      hp: hp, maxHp: hp,
      block: 0,
      statuses: blankStatus(),
      turn: 0,
      intent: null,
      alive: true,
      summoned: 0,
      strBonus: Math.min(3, cycle - 1)
    };
  },

  rollAllIntents(){ this.combat.enemies.forEach(e => { if (e.alive) this.rollIntent(e); }); },

  rollIntent(e){
    const def = ENEMIES[e.id];
    if (!def) return;
    let moveId = null;
    try { moveId = def.ai(e, e.turn, () => this.rng.next()); } catch(err){ moveId = "sting"; }
    if (!def.moves[moveId]) moveId = Object.keys(def.moves)[0];
    e.intent = Object.assign({ moveId: moveId }, def.moves[moveId]);
    return e.intent;
  },

  aliveEnemies(){ return this.combat ? this.combat.enemies.filter(e => e.alive) : []; },
  randomEnemy(){ const a = this.aliveEnemies(); return a.length ? this.rng.pick(a) : null; },
  enemyByUid(uid){ return this.combat ? this.combat.enemies.find(e => e.uid === uid) : null; },

  /* ---------- حسابات ---------- */
  calcAtk(base){
    const c = this.combat;
    let d = base + (c ? c.player.statuses.str : 0);
    if (c && c.player.statuses.weak > 0) d = Math.floor(d * 0.75);
    const lowBonus = this.relicSum("lowHpAtk");
    if (lowBonus > 0 && this.run && this.run.maxHp > 0 && this.run.hp * 2 < this.run.maxHp) d += lowBonus;
    return Math.max(0, d);
  },
  calcBlock(base){
    const c = this.combat;
    let b = base + (c ? c.player.statuses.dex : 0);
    return Math.max(0, b);
  },
  enemyAtkValue(e, base){
    let d = base + (e.statuses.str || 0) + (e.strBonus || 0);
    if (e.statuses.weak > 0) d = Math.floor(d * 0.75);
    d = d * this.diff().enemyDmgMul * (e.dmgMul || 1) * (e.tier === "boss" ? 1.12 : 1);
    return Math.max(0, Math.round(d));
  },

  relicSum(key){
    if (!this.run) return 0;
    let sum = 0;
    this.run.relics.forEach(rid => { const r = RELICS[rid]; if (r && r[key]) sum += r[key]; });
    return sum;
  },
  hasRelic(id){ return !!(this.run && this.run.relics.indexOf(id) >= 0); }
};

/* =========================================================
   القتال: أفعال أساسية
   ========================================================= */
Object.assign(G, {

  log(msg){
    if (!this.combat) return;
    this.combat.log.push(msg);
    if (this.combat.log.length > 30) this.combat.log.shift();
  },

  fx(type, target, amount, extra){
    if (!this.combat) return;
    this.combat.fx.push({ type: type, uid: target && target.uid ? target.uid : "player", amount: amount, extra: extra });
  },

  damage(target, amount, opts){
    opts = opts || {};
    const c = this.combat;
    if (!c || amount <= 0) return 0;
    const isPlayer = (target === "player" || target === c.player);
    const holder = isPlayer ? c.player : target;
    if (!isPlayer && !holder.alive) return 0;
    let dmg = Math.max(0, Math.round(amount));
    if (holder.statuses.vuln > 0) dmg = Math.floor(dmg * 1.5);
    if (!opts.pierce && holder.block > 0){
      const absorbed = Math.min(holder.block, dmg);
      holder.block -= absorbed;
      dmg -= absorbed;
      if (absorbed > 0){
        this.fx("block", holder, absorbed);
        if (holder.block === 0) this.fx("blockbreak", holder, absorbed);
      }
    }
    if (dmg <= 0) return 0;
    if (isPlayer){
      this.run.hp -= dmg;
      if (!this.run.stats) this.run.stats = {};
      this.run.stats.damageTaken = (this.run.stats.damageTaken || 0) + dmg;
      this.fx("dmg", "player", dmg);
      if (!c.firstHitTaken){
        c.firstHitTaken = true;
        c.powers.forEach(pw => { if (pw.firstHit) { try { pw.firstHit(this, dmg, opts.src); } catch(err){} } });
      }
      if (this.run.hp <= 0){
        this.run.hp = 0;
        this.run.deathBy = { name: (opts.src && opts.src.name) ? opts.src.name : (opts.pierce ? "سمّ" : "ضربة"), dmg: dmg };
        this.defeat();
        return dmg;
      }
    } else {
      holder.hp -= dmg;
      this.fx("dmg", holder, dmg);
      if (!this.run.stats) this.run.stats = {};
      this.run.stats.damageDealt = (this.run.stats.damageDealt || 0) + dmg;
      if (dmg > (this.run.stats.biggestHit || 0)) this.run.stats.biggestHit = dmg;
      if (holder.hp <= 0){ holder.hp = 0; holder.alive = false; this.onEnemyDeath(holder); }
    }
    return dmg;
  },

  atk(target, base, times){
    times = times || 1;
    let total = 0;
    for (let i = 0; i < times; i++){
      if (!this.run || !this.run.hp) break;
      if (!target || (target.alive === false)) break;
      const d = this.calcAtk(base);
      total += this.damage(target, d, { attack: true });
      if (target.statuses && target.statuses.thorns > 0){
        this.damage("player", target.statuses.thorns, { pierce: true });
      }
    }
    const burn = this.relicSum("attackBurn");
    if (burn > 0 && target && target.alive !== false) this.status(target, "burn", burn);
    return total;
  },

  atkAll(base, times){
    this.aliveEnemies().slice().forEach(e => this.atk(e, base, times));
  },

  raw(target, amount){ return this.damage(target, amount, {}); },
  pierce(target, amount){ return this.damage(target, amount, { pierce: true }); },

  block(n){
    const c = this.combat;
    if (!c) return;
    const amount = Math.max(0, Math.round(n));
    if (amount <= 0) return;
    c.player.block += amount;
    this.fx("blockgain", "player", amount);
  },

  status(target, key, n){
    const c = this.combat;
    if (!c || !n) return;
    const holder = (target === "player" || target === c.player) ? c.player : target;
    if (!holder || holder.statuses === undefined) return;
    if (holder.alive === false) return;
    holder.statuses[key] = Math.max(0, (holder.statuses[key] || 0) + n);
    this.fx("status", holder, n, key);
  },

  statusAll(key, n){ this.aliveEnemies().forEach(e => this.status(e, key, n)); },

  draw(n){
    const c = this.combat;
    if (!c) return;
    for (let i = 0; i < n; i++){
      if (c.hand.length >= CARD_LIMIT) break;
      if (!c.draw.length){
        if (!c.discard.length) break;
        c.draw = this.rng.shuffle(c.discard);
        c.discard = [];
        this.log("أُعيد خلط المهمل في مجموع السحب");
      }
      const card = c.draw.pop();
      if (card) c.hand.push(card);
    }
  },

  energy(n){
    const c = this.combat;
    if (!c) return;
    c.energy = Math.max(0, c.energy + n);
  },

  heal(n){
    const run = this.run;
    if (!run || n <= 0) return;
    const before = run.hp;
    run.hp = Math.min(run.maxHp, run.hp + Math.round(n));
    const gained = run.hp - before;
    if (gained > 0) this.fx("heal", "player", gained);
  },

  loseHp(n){
    const run = this.run;
    if (!run) return;
    run.hp = Math.max(0, run.hp - Math.round(n));
    this.fx("dmg", "player", n);
    if (run.hp <= 0) this.defeat();
  },

  gold(n){
    const run = this.run;
    if (!run) return;
    const mult = (1 + this.relicSum("goldMod") + (run.pactGold || 0)) * this.diff().goldMul;
    const amount = Math.round(n * mult);
    run.gold += amount;
    run.stats = run.stats || {};
    run.stats.goldEarned = (run.stats.goldEarned || 0) + amount;
    if (typeof UI !== "undefined" && UI.toast) UI.toast("+" + amount + " ذهب", "gold");
  },

  spendGold(n){
    if (!this.run || this.run.gold < n) return false;
    this.run.gold -= n;
    return true;
  },

  addPower(power){
    const c = this.combat;
    if (!c) return;
    c.powers.push(power);
  },

  cardCost(card){
    const def = CARDS[card.id];
    if (!def) return 0;
    if (def.unplayable) return 999;
    let cost = def.cost;
    if (card.up && def.costUp !== undefined) cost = def.costUp;
    if (this.combat && this.combat.turn === 1){
      const disc = this.relicSum("firstTurnDiscount");
      cost = Math.max(0, cost - disc);
    }
    if (this.combat && !this.combat.firstCardUsed && this.relicSum("firstCardFree") > 0) cost = 0;
    return Math.max(0, cost);
  },

  canPlay(card){
    const def = CARDS[card.id];
    if (!def || def.unplayable) return false;
    return this.cardCost(card) <= this.combat.energy;
  },

  playCard(handIndex, targetUid){
    const c = this.combat;
    if (!c || c.phase !== "player" || c.ended) return { ok: false, msg: "ليس دورك" };
    const card = c.hand[handIndex];
    if (!card) return { ok: false, msg: "البطاقة غير موجودة" };
    const def = CARDS[card.id];
    if (!def) return { ok: false, msg: "بطاقة غير معروفة" };
    if (def.unplayable) return { ok: false, msg: "هذه البطاقة لا تُلعب" };
    const cost = this.cardCost(card);
    if (cost > c.energy) return { ok: false, msg: "لا توجد طاقة كافية" };
    let target = null;
    if (def.target === "enemy"){
      target = targetUid ? this.enemyByUid(targetUid) : null;
      if (!target || !target.alive) target = this.randomEnemy();
      if (!target) return { ok: false, msg: "لا يوجد هدف" };
    }
    c.hand.splice(handIndex, 1);
    c.energy -= cost;
    c.firstCardUsed = true;
    c.cardsPlayedThisTurn++;
    c.cardsPlayedTotal++;
    if (!this.run.stats) this.run.stats = {};
    this.run.stats.cardsPlayed = (this.run.stats.cardsPlayed || 0) + 1;
    if (def.type === "attack") c.attackCardsThisTurn++;
    if (def.type === "skill") c.skillCardsThisTurn = (c.skillCardsThisTurn || 0) + 1;
    c.powers.forEach(p => { if (p.cardPlayed) { try { p.cardPlayed(this, def); } catch(e){} } });
    const seal = this.relicSum("counterAttack");
    if (seal > 0 && c.cardsPlayedThisTurn % 3 === 0) this.aliveEnemies().forEach(e => this.raw(e, seal));
    try {
      def.play(this, target, card.up || 0);
    } catch(err){
      console.error("card error", card.id, err);
    }
    if (def.type === "power"){
      c.powerZone.push(card);
    } else if (def.exhaust){
      c.exhaust.push(card);
    } else {
      c.discard.push(card);
    }
    this.checkCombatEnd();
    this.saveRun();
    return { ok: true };
  },

  startPlayerTurn(first){
    const c = this.combat;
    if (!c || c.ended) return;
    c.turn++;
    if (this.run && this.run.stats) this.run.stats.turns = (this.run.stats.turns || 0) + 1;
    c.phase = "player";
    c.player.block = 0;
    const p = c.player.statuses;
    if (p.poison > 0){
      this.pierce("player", p.poison);
      p.poison--;
    }
    if (p.regen > 0) this.heal(p.regen);
    if (this.run.hp <= 0) return;
    let mixBonus = (!first && c.attackCardsThisTurn > 0 && (c.skillCardsThisTurn || 0) > 0 && c.turn % 2 === 0) ? 1 : 0;
    c.mixGained = mixBonus;
    if (mixBonus) this.log("مكافأة الخلط: +1 طاقة");
    c.energy = c.maxEnergy + (first ? this.relicSum("startEnergy") : 0) + mixBonus;
    const healPerTurn = this.relicSum("turnStartHeal");
    if (healPerTurn > 0) this.heal(healPerTurn);
    c.cardsPlayedThisTurn = 0;
    c.attackCardsThisTurn = 0;
    c.skillCardsThisTurn = 0;
    c.firstCardUsed = false;
    c.powers.forEach(pw => { if (pw.turnStart) { try { pw.turnStart(this); } catch(e){} } });
    const extra = this.relicSum("turnStartDraw") + (this.run.pactDraw || 0);
    this.draw(5 + extra);
    this.log("دورك " + c.turn);
    this.saveRun();
  },

  endTurn(){
    const c = this.combat;
    if (!c || c.phase !== "player" || c.ended) return;
    const keep = [];
    c.hand.forEach(card => {
      const def = CARDS[card.id];
      if (def && def.retain) { keep.push(card); return; }
      if (card.id === "cursePain") this.loseHp(2);
      c.discard.push(card);
    });
    c.hand = keep;
    c.powers.forEach(pw => { if (pw.turnEnd) { try { pw.turnEnd(this); } catch(e){} } });
    const endDmg = this.relicSum("turnEndDamage");
    if (endDmg > 0) this.aliveEnemies().forEach(e => this.raw(e, endDmg));
    const p = c.player.statuses;
    if (p.burn > 0){ this.pierce("player", p.burn); p.burn--; }
    if (p.vuln > 0) p.vuln--;
    if (p.weak > 0) p.weak--;
    if (this.checkCombatEnd()) return;
    c.phase = "enemy";
    c.enemies.forEach(e => { if (e.alive) e.block = 0; });
    this.enemyQueue = c.enemies.filter(e => e.alive);
    this.enemyIndex = 0;
    this.saveRun();
  },

  enemyStep(){
    const c = this.combat;
    if (!c || c.phase !== "enemy") return false;
    while (this.enemyIndex < this.enemyQueue.length){
      const e = this.enemyQueue[this.enemyIndex++];
      if (!e.alive) continue;
      this.enemyAct(e);
      this.checkCombatEnd();
      return this.enemyIndex < this.enemyQueue.length;
    }
    return false;
  },

  enemyAct(e){
    const c = this.combat;
    const it = e.intent;
    if (!it) { e.turn++; this.rollIntent(e); return; }
    this.log(e.name + ": " + (it.name || "يفعل شيئاً"));
    if (e.statuses.poison > 0){
      this.pierce(e, e.statuses.poison);
      e.statuses.poison--;
      if (!e.alive) { e.turn++; return; }
    }
    if (it.dmg){
      const times = it.times || 1;
      for (let i = 0; i < times; i++){
        if (this.run.hp <= 0) break;
        const d = this.enemyAtkValue(e, it.dmg);
        this.damage("player", d, { attack: true, src: e });
        const thorns = c.player.statuses.thorns;
        if (thorns > 0 && e.alive) this.damage(e, thorns, { pierce: true });
      }
    }
    if (it.block) e.block += it.block;
    if (it.allyBlock) c.enemies.forEach(o => { if (o.alive && o !== e) o.block += it.allyBlock; });
    if (it.str) this.status(e, "str", it.str);
    if (it.dex) this.status(e, "dex", it.dex);
    if (it.weak) this.status("player", "weak", it.weak);
    if (it.vuln) this.status("player", "vuln", it.vuln);
    if (it.poison) this.status("player", "poison", it.poison);
    if (it.burn) this.status("player", "burn", it.burn);
    if (it.heal) e.hp = Math.min(e.maxHp, e.hp + it.heal);
    if (it.curse){
      c.discard.push({ id: it.curse, up: 0, uid: "c" + Math.random().toString(36).slice(2, 9) });
      this.log("لعنة انضمت إلى مهملك");
    }
    if (it.summon){
      const scale = 1 + 0.22 * ((this.run.cycle || 1) - 1);
      const ne = this.makeEnemy(it.summon, c.enemies.length, scale, this.run.cycle || 1);
      ne.dmgMul = c.enemies.length >= 3 ? 0.78 : 0.85;
      c.enemies.push(ne);
      this.enemyQueue.push(ne);
      this.rollIntent(ne);
      this.log("استدعى " + ne.name);
    }
    if (e.alive && e.statuses.burn > 0){
      this.pierce(e, e.statuses.burn);
      e.statuses.burn--;
    }
    if (e.alive){
      if (e.statuses.vuln > 0) e.statuses.vuln--;
      if (e.statuses.weak > 0) e.statuses.weak--;
      if (e.statuses.regen > 0) e.hp = Math.min(e.maxHp, e.hp + e.statuses.regen);
    }
    e.turn++;
    if (e.alive) this.rollIntent(e);
  },

  finishEnemyTurn(){
    const c = this.combat;
    if (!c || c.ended) return;
    if (this.run.hp <= 0) return;
    this.startPlayerTurn(false);
  },

  onEnemyDeath(e){
    if (this.combat) this.fx("kill", e, 0);
    this.run.kills++;
    if (e.tier === "elite") this.run.elites++;
    this.run.relics.forEach(rid => { const r = RELICS[rid]; if (r && r.enemyKilled) { try { r.enemyKilled(this, e); } catch(err){} } });
    this.log(e.name + " سقط");
  },

  checkCombatEnd(){
    const c = this.combat;
    if (!c || c.ended) return true;
    if (this.run.over) return true;
    if (this.run.hp <= 0){ this.defeat(); return true; }
    if (this.aliveEnemies().length === 0){
      c.ended = true;
      c.phase = "won";
      this.run.combat = c;
      this.victory();
      return true;
    }
    return false;
  },

  victory(){
    const c = this.combat;
    const run = this.run;
    run.relics.forEach(rid => { const r = RELICS[rid]; if (r && r.combatEnd) { try { r.combatEnd(this); } catch(e){} } });
    if (c.kind === "boss") run.bosses++;
    run.combat = null;
    this.saveRun();
  },

  defeat(){
    const run = this.run;
    if (run.defeatHandled) return;
    run.defeatHandled = true;
    run.hp = 0;
    if (this.combat){ this.combat.ended = true; this.combat.phase = "lost"; }
    this.finishRun(false);
  }
});

/* =========================================================
   المكافآت والبطاقات والآثار والجرعات
   ========================================================= */
Object.assign(G, {

  toast(msg, kind){
    if (typeof UI !== "undefined" && UI.toast) UI.toast(msg, kind);
  },

  cardPool(heroId){
    const hero = heroId || (this.run ? this.run.hero : "warrior");
    return Object.keys(CARDS).map(k => CARDS[k]).filter(c =>
      (c.hero === "any" || c.hero === hero) && c.rarity !== "basic" && c.rarity !== "curse");
  },

  rollRarity(bias){
    const r = this.rng.next() * 100 + (bias || 0);
    if (r < 13) return "rare";
    if (r < 45) return "uncommon";
    return "common";
  },

  pickRewardCards(n, bias){
    const pool = this.cardPool();
    const out = [];
    const used = {};
    let guard = 0;
    while (out.length < n && guard++ < 200){
      const rarity = this.rollRarity(bias);
      let bucket = pool.filter(c => c.rarity === rarity && !used[c.id]);
      if (!bucket.length) bucket = pool.filter(c => !used[c.id]);
      if (!bucket.length) break;
      const card = this.rng.pick(bucket);
      used[card.id] = true;
      out.push(card.id);
    }
    return out;
  },

  buildRewards(kind){
    const run = this.run;
    let gold = 0, cards = 0, potionChance = 0;
    if (kind === "elite"){ gold = this.rng.int(34, 48); cards = 3; potionChance = 0.65; }
    else if (kind === "boss"){ gold = this.rng.int(70, 92); cards = 3; potionChance = 1; }
    else { gold = this.rng.int(15, 24); cards = 3; potionChance = 0.36; }
    cards += this.relicSum("rewardCards");
    const rewards = {
      kind: kind,
      gold: Math.round(gold * (1 + this.relicSum("goldMod"))),
      cards: this.pickRewardCards(cards, kind === "boss" ? 25 : 0),
      potion: this.rng.chance(potionChance) ? this.randomPotionId() : null,
      relic: null
    };
    if (kind === "elite" || kind === "boss"){
      rewards.relic = this.pickRelic(kind === "boss" ? "rare" : null);
    }
    return rewards;
  },

  rerollPrice(kind){
    if (kind === "boss") return 45;
    if (kind === "elite") return 30;
    return 20;
  },

  rerollRewards(rw){
    if (!this.run || !rw || rw.rerolled) return false;
    const price = this.rerollPrice(rw.kind);
    if (!this.spendGold(price)) return false;
    rw.cards = this.pickRewardCards((rw.cards && rw.cards.length) || 3, rw.kind === "boss" ? 25 : 0);
    rw.rerolled = true;
    rw.price = price;
    this.saveRun();
    return true;
  },

  addCardToDeck(id, up){
    if (!this.run) return;
    this.run.deck.push({ id: id, up: up ? 1 : 0 });
    this.saveRun();
  },

  removeCardFromDeck(index){
    if (!this.run) return;
    this.run.deck.splice(index, 1);
    this.saveRun();
  },

  upgradeCardInDeck(index){
    const run = this.run;
    if (!run || !run.deck[index]) return false;
    const card = run.deck[index];
    if (card.up) return false;
    card.up = 1;
    this.saveRun();
    return true;
  },

  upgradableIndexes(){
    if (!this.run) return [];
    const out = [];
    this.run.deck.forEach((c, i) => { if (!c.up && CARDS[c.id] && CARDS[c.id].rarity !== "curse") out.push(i); });
    return out;
  },

  pickRelic(rarity){
    const owned = this.run ? this.run.relics : [];
    let pool = Object.keys(RELICS).map(k => RELICS[k]).filter(r => r.rarity !== "basic" && owned.indexOf(r.id) < 0);
    if (rarity) pool = pool.filter(r => r.rarity === rarity);
    if (!pool.length) pool = Object.keys(RELICS).map(k => RELICS[k]).filter(r => owned.indexOf(r.id) < 0 && r.rarity !== "basic");
    if (!pool.length) return null;
    const relic = this.rng.pick(pool);
    return relic.id;
  },

  gainRelic(id){
    if (!this.run || !id) return;
    if (this.run.relics.indexOf(id) >= 0) return;
    this.run.relics.push(id);
    const r = RELICS[id];
    if (r && r.onPickup) { try { r.onPickup(this.run, this); } catch(e){} }
    this.toast("أثر جديد: " + (r ? r.name : id), "relic");
    this.saveRun();
  },

  randomPotionId(){
    const ids = Object.keys(POTIONS);
    return this.rng.pick(ids);
  },

  gainRandomPotion(){
    const id = this.randomPotionId();
    return this.gainPotion(id);
  },

  gainPotion(id){
    const run = this.run;
    if (!run || !id) return false;
    const slot = run.potions.indexOf(null);
    if (slot < 0) { this.toast("حزام الجرعات ممتلئ"); return false; }
    run.potions[slot] = id;
    this.toast("جرعة: " + POTIONS[id].name, "potion");
    this.saveRun();
    return true;
  },

  usePotion(slot, targetUid){
    const run = this.run;
    if (!run) return { ok: false };
    const id = run.potions[slot];
    if (!id) return { ok: false, msg: "لا توجد جرعة" };
    const potion = POTIONS[id];
    if (!potion) return { ok: false };
    if (!this.combat || this.combat.phase !== "player") return { ok: false, msg: "لا يمكن استخدامها الآن" };
    let target = null;
    if (potion.target === "enemy"){
      target = targetUid ? this.enemyByUid(targetUid) : null;
      if (!target) target = this.randomEnemy();
      if (!target) return { ok: false, msg: "لا يوجد هدف" };
    }
    run.potions[slot] = null;
    try { potion.use(this, target); } catch(e){ console.error(e); }
    this.checkCombatEnd();
    this.saveRun();
    return { ok: true };
  },

  dropPotion(slot){
    if (!this.run) return;
    this.run.potions[slot] = null;
    this.saveRun();
  },

  /* ---------- المتجر ---------- */
  buildShop(){
    const rng = this.rng;
    const cards = this.pickRewardCards(5, 10).map(id => {
      const def = CARDS[id];
      let price = def.rarity === "rare" ? rng.int(115, 150) : def.rarity === "uncommon" ? rng.int(65, 92) : rng.int(40, 56);
      return { id: id, price: price, sold: false };
    });
    const relics = [];
    for (let i = 0; i < 2; i++){
      const id = this.pickRelic();
      if (id && relics.every(r => r.id !== id)){
        const def = RELICS[id];
        const price = def.rarity === "rare" ? rng.int(190, 240) : def.rarity === "uncommon" ? rng.int(140, 175) : rng.int(100, 130);
        relics.push({ id: id, price: price, sold: false });
      }
    }
    const potions = [];
    for (let i = 0; i < 3; i++){
      const id = this.randomPotionId();
      const def = POTIONS[id];
      const price = def.rarity === "rare" ? rng.int(70, 88) : def.rarity === "uncommon" ? rng.int(48, 62) : rng.int(34, 44);
      potions.push({ id: id, price: price, sold: false });
    }
    const shop = { cards: cards, relics: relics, potions: potions, removalPrice: 60, removalUsed: false };
    this.run.shop = shop;
    this.saveRun();
    return shop;
  },

  buyShopCard(index){
    const shop = this.run && this.run.shop;
    if (!shop) return false;
    const item = shop.cards[index];
    if (!item || item.sold) return false;
    if (!this.spendGold(item.price)) { this.toast("ذهب غير كافٍ"); return false; }
    item.sold = true;
    this.addCardToDeck(item.id);
    this.toast("أُضيفت البطاقة إلى مجموعتك");
    this.saveRun();
    return true;
  },

  buyShopRelic(index){
    const shop = this.run && this.run.shop;
    if (!shop) return false;
    const item = shop.relics[index];
    if (!item || item.sold) return false;
    if (!this.spendGold(item.price)) { this.toast("ذهب غير كافٍ"); return false; }
    item.sold = true;
    this.gainRelic(item.id);
    this.saveRun();
    return true;
  },

  buyShopPotion(index){
    const shop = this.run && this.run.shop;
    if (!shop) return false;
    const item = shop.potions[index];
    if (!item || item.sold) return false;
    if (this.run.potions.indexOf(null) < 0) { this.toast("حزام الجرعات ممتلئ"); return false; }
    if (!this.spendGold(item.price)) { this.toast("ذهب غير كافٍ"); return false; }
    item.sold = true;
    this.gainPotion(item.id);
    this.saveRun();
    return true;
  },

  buyRemoval(){
    const shop = this.run && this.run.shop;
    if (!shop || shop.removalUsed) return false;
    if (!this.spendGold(shop.removalPrice)) { this.toast("ذهب غير كافٍ"); return false; }
    shop.removalUsed = true;
    shop.removalPrice = Math.round(shop.removalPrice * 1.5);
    this.saveRun();
    return true;
  },

  /* ---------- المخيم ---------- */
  restHeal(){
    const amount = Math.max(8, Math.round(this.run.maxHp * 0.3));
    this.heal(amount);
    this.toast("استعدت " + amount + " نقطة حياة", "heal");
    this.completeNode();
  },

  restUpgrade(index){
    if (this.upgradeCardInDeck(index)){
      this.toast("طُوّرت البطاقة", "upgrade");
      this.completeNode();
      return true;
    }
    return false;
  },

  /* ---------- التقدم ---------- */
  completeNode(){
    const node = this.currentNode();
    if (node) node.done = true;
    this.saveRun();
  },

  applyPact(id){
    const pact = PACTS.filter(p => p.id === id)[0];
    if (!pact || !this.run) return false;
    this.run.pacts = this.run.pacts || [];
    if (this.run.pacts.indexOf(id) >= 0) return false;
    this.run.pacts.push(id);
    try { pact.apply(this.run, this); } catch(e){ console.error("pact error", id, e); }
    this.saveRun();
    return true;
  },

  checkAchievements(){
    const run = this.run;
    const meta = this.meta;
    if (!run || !meta) return [];
    meta.achievements = meta.achievements || {};
    const unlocked = [];
    ACHIEVEMENTS.forEach(a => {
      if (meta.achievements[a.id]) return;
      let ok = false;
      try { ok = !!a.check(run, meta); } catch(e){ ok = false; }
      if (ok){
        meta.achievements[a.id] = Date.now();
        unlocked.push(a);
      }
    });
    if (unlocked.length){
      this.saveMeta();
      if (typeof UI !== "undefined" && UI.achievementUnlocked) unlocked.forEach(a => UI.achievementUnlocked(a));
    }
    return unlocked;
  },

  finishAct(){
    const run = this.run;
    run.actsCleared = (run.actsCleared || 0) + 1;
    this.checkAchievements();
    const heal = Math.max(10, Math.round(run.maxHp * 0.25));
    this.heal(heal);
    if (run.act < 3){
      run.act++;
      run.cycle = 1;
    } else {
      run.act = 1;
      run.cycle = (run.cycle || 1) + 1;
      run.endless = true;
      run.maxHp += 4;
      run.hp += 4;
    }
    run.map = this.generateAct(run.act);
    run.nodeId = null;
    run.floor = 0;
    run.pending = null;
    run.combat = null;
    this.combat = null;
    this.saveRun();
    return run.act;
  },

  /* ---------- النهاية ---------- */
  computeScore(){
    const r = this.run;
    if (!r) return 0;
    let s = 0;
    s += (r.act - 1) * 15 * 10;
    s += (r.cycle - 1) * 400;
    s += (r.floor || 0) * 8;
    s += r.kills * 6;
    s += r.elites * 25;
    s += r.bosses * 90;
    s += Math.floor(r.gold / 3);
    if (r.endless) s += 250;
    s = s * this.diff().scoreMul;
    return Math.max(0, Math.round(s));
  },

  finishRun(win){
    const run = this.run;
    if (!run) return;
    run.score = this.computeScore();
    const meta = this.meta;
    meta.wins = meta.wins || 0;
    if (win) meta.wins++;
    meta.bestScore = Math.max(meta.bestScore || 0, run.score);
    meta.bestFloor = Math.max(meta.bestFloor || 0, (run.act - 1) * 15 + (run.floor || 0));
    meta.kills = (meta.kills || 0) + run.kills;
    meta.heroes[run.hero] = meta.heroes[run.hero] || { runs: 0, wins: 0, best: 0 };
    meta.heroes[run.hero].runs++;
    if (win) meta.heroes[run.hero].wins++;
    meta.heroes[run.hero].best = Math.max(meta.heroes[run.hero].best, run.score);
    if (run.daily && run.dailyKey){
      const prev = meta.daily[run.dailyKey];
      if (!prev || run.score > prev) meta.daily[run.dailyKey] = run.score;
      const today = todayKey();
      if (meta.lastDailyKey !== today){
        const y = new Date();
        y.setDate(y.getDate() - 1);
        const yKey = todayKey(y);
        meta.dailyStreak = (meta.lastDailyKey === yKey) ? (meta.dailyStreak || 0) + 1 : 1;
        meta.lastDailyKey = today;
      }
    }
    const st = run.stats || {};
    meta.totalDamage = (meta.totalDamage || 0) + (st.damageDealt || 0);
    meta.totalCards = (meta.totalCards || 0) + (st.cardsPlayed || 0);
    meta.totalTurns = (meta.totalTurns || 0) + (st.turns || 0);
    meta.totalTaken = (meta.totalTaken || 0) + (st.damageTaken || 0);
    meta.bestHit = Math.max(meta.bestHit || 0, st.biggestHit || 0);
    meta.lastRun = {
      win: !!win,
      hero: run.hero,
      score: run.score,
      act: run.act,
      cycle: run.cycle,
      floor: run.floor,
      kills: run.kills,
      difficulty: run.difficulty || "normal",
      endless: !!run.endless,
      daily: !!run.daily,
      seed: run.seed,
      relics: (run.relics || []).length,
      deck: (run.deck || []).length,
      deathBy: run.deathBy || null,
      stats: {
        damageDealt: st.damageDealt || 0, damageTaken: st.damageTaken || 0,
        cardsPlayed: st.cardsPlayed || 0, turns: st.turns || 0,
        goldEarned: st.goldEarned || 0, biggestHit: st.biggestHit || 0,
        elites: run.elites || 0, bosses: run.bosses || 0
      },
      at: Date.now()
    };
    meta.history = meta.history || [];
    meta.history.unshift({
      hero: run.hero, score: run.score, act: run.act, cycle: run.cycle,
      win: !!win, difficulty: run.difficulty || "normal", kills: run.kills,
      damageDealt: st.damageDealt || 0, cardsPlayed: st.cardsPlayed || 0, turns: st.turns || 0,
      endless: !!run.endless, daily: !!run.daily, at: Date.now()
    });
    meta.history = meta.history.slice(0, 10);
    this.saveMeta();
    this.checkAchievements();
    this.saveMeta();
    this.lastRunSummary = meta.lastRun;
    this.clearSave();
    run.over = true;
    return meta.lastRun;
  },

  abandonRun(){
    if (!this.run) return;
    this.finishRun(false);
  },

  /* ---------- أسئلة للمستخدم ---------- */
  removeCardPrompt(cb){
    if (typeof UI === "undefined" || !UI.pickCard) { if (cb) cb(); return; }
    const self = this;
    UI.pickCard({
      title: "اختر بطاقة لحذفها",
      deckIndexes: this.run.deck.map((c, i) => i),
      onPick: (index) => {
        self.removeCardFromDeck(index);
        self.toast("حُذفت البطاقة من مجموعتك");
        self.saveRun();
        if (cb) cb();
      }
    });
  },

  upgradeCardPrompt(cb){
    if (typeof UI === "undefined" || !UI.pickCard) { if (cb) cb(); return; }
    const self = this;
    const indexes = this.upgradableIndexes();
    if (!indexes.length) { this.toast("لا توجد بطاقات قابلة للتطوير"); if (cb) cb(); return; }
    UI.pickCard({
      title: "اختر بطاقة لتطويرها",
      deckIndexes: indexes,
      previewUp: true,
      onPick: (index) => {
        self.upgradeCardInDeck(index);
        self.toast("طُوّرت البطاقة");
        if (cb) cb();
      }
    });
  },

  startEliteEvent(){
    const ids = this.encounterFor("elite", this.run.act);
    this.startCombat("elite", ids);
  },

  dailySeedText(){ return "تحدي " + todayKey(); }
});

/* دوال مساعدة عامة للواجهة */
function cardDef(card){ return CARDS[card.id] || CARDS.strike; }
function cardName(card){ const d = cardDef(card); return d.name + (card.up ? "+" : ""); }
function cardText(card, g){
  const d = cardDef(card);
  try { return d.text(card.up || 0, g || null); } catch(e){ return ""; }
  }
