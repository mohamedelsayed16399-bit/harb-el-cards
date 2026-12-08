/* =========================================================
   حرب البطاقات — الواجهة
   ========================================================= */
"use strict";

/* ---------------- الصوت ---------------- */
const Sfx = {
  ctx: null,
  ensure(){
    if (this.ctx) return this.ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
    } catch(e){ this.ctx = null; }
    return this.ctx;
  },
  tone(freq, dur, type, vol, delay){
    const ctx = this.ensure();
    if (!ctx) return;
    const t0 = ctx.currentTime + (delay || 0);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || "sine";
    osc.frequency.setValueAtTime(freq, t0);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol || 0.08, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  },
  noise(dur, vol){
    const ctx = this.ensure();
    if (!ctx) return;
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 1400;
    src.buffer = buf;
    gain.gain.value = vol || 0.16;
    src.connect(filter).connect(gain).connect(ctx.destination);
    src.start();
  },
  play(name){
    if (!G.settings || !G.settings.sound) return;
    switch(name){
      case "click": this.tone(520, 0.05, "triangle", 0.05); break;
      case "card": this.tone(380, 0.08, "triangle", 0.06); this.tone(560, 0.06, "sine", 0.04, 0.03); break;
      case "hit": this.noise(0.13, 0.2); this.tone(120, 0.1, "sine", 0.1); break;
      case "block": this.tone(240, 0.14, "sine", 0.09); this.tone(160, 0.12, "triangle", 0.05, 0.02); break;
      case "heal": this.tone(660, 0.12, "sine", 0.06); this.tone(880, 0.16, "sine", 0.05, 0.07); break;
      case "coin": this.tone(988, 0.07, "triangle", 0.06); this.tone(1319, 0.12, "triangle", 0.05, 0.06); break;
      case "win": [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.28, "triangle", 0.07, i * 0.1)); break;
      case "lose": [392, 330, 262, 196].forEach((f, i) => this.tone(f, 0.4, "sine", 0.08, i * 0.13)); break;
      case "draw": this.tone(700, 0.05, "sine", 0.035); break;
      case "upgrade": this.tone(784, 0.1, "triangle", 0.06); this.tone(1175, 0.16, "triangle", 0.05, 0.08); break;
      case "shieldbreak": this.noise(0.1, 0.14); this.tone(420, 0.1, "square", 0.05); this.tone(180, 0.16, "triangle", 0.06, 0.05); break;
      case "slay": this.tone(150, 0.16, "sine", 0.09); this.noise(0.12, 0.1); this.tone(96, 0.22, "triangle", 0.05, 0.06); break;
    }
  }
};

/* ---------------- الواجهة ---------------- */
const UI = {
  screen: "home",
  selected: -1,
  busy: false,
  rewards: null,
  event: null,
  heroPick: "warrior",
  modalOpen: false,

  init(){
    G.loadMeta();
    G.loadSettings();
    this.bindGlobal();
    this.updateHome();
    this.show("home");
    document.addEventListener("pointerdown", () => Sfx.ensure(), { once: true });
  },

  $(id){ return document.getElementById(id); },

  bindGlobal(){
    document.addEventListener("click", (ev) => {
      const actionEl = ev.target.closest("[data-action]");
      if (actionEl){
        this.handleAction(actionEl.getAttribute("data-action"), actionEl, ev);
        return;
      }
      const handCard = ev.target.closest("[data-hand]");
      if (handCard){
        if (this.pressFired){ this.pressFired = false; return; }
        this.onCardTap(parseInt(handCard.getAttribute("data-hand"), 10));
        return;
      }
      const enemyEl = ev.target.closest("[data-uid]");
      if (enemyEl && this.screen === "combat"){ this.onEnemyTap(enemyEl.getAttribute("data-uid")); return; }
      const nodeEl = ev.target.closest("[data-node]");
      if (nodeEl){ this.onNodeTap(nodeEl.getAttribute("data-node")); return; }
    });
    document.addEventListener("keydown", (ev) => this.onKey(ev));
    // ضغط مطوّل على بطاقة في اليد: معاينة كاملة بنص غير مقصوص
    document.addEventListener("pointerdown", (ev) => {
      const inHand = ev.target.closest && ev.target.closest("[data-hand]");
      const anyCard = !inHand && ev.target.closest && ev.target.closest(".card[data-cid]");
      const anyEnemy = !inHand && !anyCard && ev.target.closest && ev.target.closest("[data-uid]");
      if (anyEnemy && this.screen === "combat" && !this.modalOpen){
        clearTimeout(this.pressTimer);
        this.pressTimer = setTimeout(() => {
          this.pressFired = true;
          this.suppressClick = true;
          this.previewEnemy(anyEnemy.getAttribute("data-uid"));
        }, 420);
        return;
      }
      if ((!inHand && !anyCard) || this.modalOpen) return;
      this.pressIdx = inHand ? parseInt(inHand.getAttribute("data-hand"), 10) : -1;
      this.pressCard = anyCard || null;
      this.pressFired = false;
      clearTimeout(this.pressTimer);
      this.pressTimer = setTimeout(() => {
        this.pressFired = true;
        if (this.pressIdx >= 0) this.previewHandCard(this.pressIdx);
        else if (this.pressCard){
          this.previewCardById(this.pressCard.getAttribute("data-cid"), this.pressCard.getAttribute("data-cup") === "1");
          this.suppressClick = true;
        }
      }, 420);
    }, { passive: true });
    document.addEventListener("click", (ev) => {
      if (!this.suppressClick) return;
      this.suppressClick = false;
      ev.stopPropagation();
      ev.preventDefault();
    }, true);
    const cancelPress = () => { clearTimeout(this.pressTimer); };
    document.addEventListener("pointerup", cancelPress, { passive: true });
    document.addEventListener("pointercancel", cancelPress, { passive: true });
    document.addEventListener("pointermove", cancelPress, { passive: true });
  },

  previewCardById(id, up){
    if (!id || !CARDS[id]) return;
    const html = '<div class="card-preview">' + this.cardEl({ id: id, up: up ? 1 : 0 }, { big: true }) + '</div>' +
      '<p class="card-preview-hint">اضغط في أي مكان للإغلاق</p>';
    this.modal("معاينة البطاقة", html);
  },

  previewEnemy(uid){
    const c = G.combat;
    if (!c) return;
    const e = (c.enemies || []).find(x => x.uid === uid);
    if (!e) return;
    const def = ENEMIES[e.id];
    if (!def) return;
    const curMove = e.intent ? e.intent.moveId : null;
    const rows = Object.keys(def.moves).map(k => {
      const m = def.moves[k];
      const bits = [];
      if (m.dmg) bits.push("⚔️ <bdi>" + G.enemyAtkValue(e, m.dmg) + (m.times ? "×" + m.times : "") + "</bdi>");
      if (m.block) bits.push("🛡️ " + m.block);
      if (m.str) bits.push("💪 " + m.str);
      if (m.dex) bits.push("🌀 " + m.dex);
      if (m.heal) bits.push("❤️ " + m.heal);
      if (m.weak) bits.push("💧 هشاشة " + m.weak);
      if (m.vuln) bits.push("🎯 تركيز " + m.vuln);
      if (m.poison) bits.push("☠️ سم " + m.poison);
      if (m.curse) bits.push("📜 لعنة");
      if (m.summon) bits.push("👥 استدعاء");
      return '<div class="enemy-move' + (k === curMove ? " is-current" : "") + '">' +
        '<div class="enemy-move-name">' + m.name + (k === curMove ? ' <span class="enemy-move-now">الآن</span>' : "") + '</div>' +
        '<div class="enemy-move-num">' + (bits.join(" · ") || "—") + '</div></div>';
    }).join("");
    const html = '<div class="enemy-moves"><div class="enemy-moves-head">❤️ ' + e.hp + '/' + e.maxHp +
      (e.block ? " · 🛡️ " + e.block : "") + '</div>' + rows +
      '<p class="card-preview-hint">هذه كل حركاته: التالية معلّمة بـ«الآن». اضغط في أي مكان للإغلاق</p></div>';
    this.modal("حركات " + def.name, html);
  },

  previewHandCard(idx){
    const c = G.combat;
    if (!c || !c.hand || !c.hand[idx]) return;
    const card = c.hand[idx];
    const html = '<div class="card-preview">' + this.cardEl(card, { big: true }) + '</div>' +
      '<p class="card-preview-hint">اضغط في أي مكان للإغلاق</p>';
    this.modal("معاينة البطاقة", html);
  },

  onKey(ev){
    if (this.modalOpen){ if (ev.key === "Escape") this.closeModal(); return; }
    if (this.screen !== "combat" || this.busy) return;
    if (ev.key === " " || ev.key === "Enter"){ ev.preventDefault(); this.endTurn(); return; }
    if (ev.key === "Escape"){ this.selected = -1; this.renderCombat(); return; }
    const n = parseInt(ev.key, 10);
    if (!isNaN(n) && n >= 1 && n <= 9){
      const idx = n - 1;
      if (G.combat && G.combat.hand[idx]) this.onCardTap(idx);
    }
  },

  show(name){
    if (name !== "combat"){
      const fx = this.$("fx-root");
      if (fx) fx.innerHTML = "";
    }
    document.querySelectorAll(".screen").forEach(s => s.classList.remove("is-active"));
    const el = this.$("screen-" + name);
    if (el) el.classList.add("is-active");
    this.screen = name;
    if (name === "home") this.updateHome();
    if (name === "map") this.renderMap();
    if (name === "stats") this.renderStats();
    if (name === "bestiary") this.renderBestiary();
    if (name === "library") this.renderLibrary();
  },

  handleAction(action, el, ev){
    switch(action){
      case "new-run": Sfx.play("click"); this.heroPick = "warrior"; this.renderHeroSelect(); this.show("hero"); break;
      case "start-run": this.startRun(); break;
      case "continue-run": this.resumeRun(); break;
      case "daily-run": this.startDaily(); break;
      case "go-home": Sfx.play("click"); this.show("home"); break;
      case "open-stats": this.renderStats(); this.show("stats"); break;
      case "open-bestiary": Sfx.play("click"); this.renderBestiary(); this.show("bestiary"); break;
      case "open-library": Sfx.play("click"); this.openLibrary(); break;
      case "lib-tab": this.lib.tab = el.getAttribute("data-tab"); Sfx.play("click"); this.renderLibrary(); break;
      case "lib-filter": {
        const kind = el.getAttribute("data-kind");
        this.lib[kind] = el.getAttribute("data-val");
        Sfx.play("click");
        this.renderLibrary();
        break;
      }
      case "open-settings": this.openSettings(); break;
      case "open-help": this.openHelp(); break;
      case "open-menu": this.openMenu(); break;
      case "open-deck": this.openDeckView(); break;
      case "deck-filter": this._deckFilter = el.getAttribute("data-f") || "all"; this.openDeckView(); break;
      case "view-draw": this.openPile("draw"); break;
      case "view-discard": this.openPile("discard"); break;
      case "view-exhaust": this.openPile("exhaust"); break;
      case "end-turn": this.endTurn(); break;
      case "leave-shop": this.leaveShop(); break;
      case "leave-shop-now": this._shopLeaveConfirmed = true; this.closeModal(); this.leaveShop(); break;
      case "pick-hero": this.heroPick = el.getAttribute("data-hero"); this.renderHeroSelect(); Sfx.play("click"); break;
      case "pick-diff": G.setDifficulty(el.getAttribute("data-diff")); this.renderHeroSelect(); Sfx.play("click"); break;
      case "pick-pact": this.choosePact(el.getAttribute("data-pact")); break;
      case "close-modal": this.closeModal(); break;
      case "abandon-run": this.confirmAbandon(); break;
      case "save-quit": this.saveAndQuit(); break;
      case "toggle-sound": this.toggleSetting("sound", el); break;
      case "toggle-vibrate": this.toggleSetting("vibrate", el); break;
      case "toggle-fast": this.toggleSetting("fast", el); break;
      case "toggle-advisor": this.toggleSetting("advisor", el); break;
      case "reset-meta": this.confirmReset(); break;
      case "reset-hints": G.meta.hints = {}; G.saveMeta(); this.closeModal(); this.toast("ستظهر التلميحات من جديد"); break;
      case "copy-seed": this.copySeed(); break;
      case "share-result": this.shareResult(); break;
      case "new-run-after": this.afterRunAgain(); break;
      case "retry-hero": this.retryRun(false); break;
      case "retry-seed": this.retryRun(true); break;
      case "endless-continue": this.continueEndless(); break;
      case "rest-heal": G.restHeal(); this.afterRest(); break;
      case "rest-upgrade": this.openRestUpgrade(); break;
      case "reward-take": this.takeRewardCard(parseInt(el.getAttribute("data-idx"), 10)); break;
      case "reward-skip": this.skipReward(); break;
      case "reward-reroll": this.rerollReward(); break;
      case "buy-card": this.buyCard(parseInt(el.getAttribute("data-idx"), 10)); break;
      case "buy-relic": this.buyRelic(parseInt(el.getAttribute("data-idx"), 10)); break;
      case "buy-potion": this.buyPotion(parseInt(el.getAttribute("data-idx"), 10)); break;
      case "buy-removal": this.buyRemoval(); break;
      case "event-choice": this.eventChoice(parseInt(el.getAttribute("data-idx"), 10)); break;
      case "use-potion": this.openPotionPicker(parseInt(el.getAttribute("data-idx"), 10)); break;
      case "relic-info": this.showRelicInfo(el.getAttribute("data-relic")); break;
      case "close-modal-backdrop": if (ev.target.classList.contains("modal-backdrop")) this.closeModal(); break;
    }
  },

  /* ---------------- الرئيسية ---------------- */
  updateHome(){
    const saved = G.loadSavedRun();
    const btn = this.$("btn-continue");
    if (btn){
      if (saved && !saved.over){
        btn.hidden = false;
        const hero = HEROES[saved.hero];
        const where = saved.combat ? "في معركة" : "الفصل " + saved.act + " · الطابق " + (saved.floor + 1);
        const sub = this.$("continue-sub");
        if (sub) sub.textContent = (hero ? hero.name : "") + " · " + where;
      } else {
        btn.hidden = true;
      }
    }
    const daily = this.$("daily-seed-label");
    if (daily) daily.textContent = todayKey();
    const streak = this.$("home-streak");
    if (streak){
      const m = G.meta || {};
      const best = (m.daily && m.daily[todayKey()]) || 0;
      const days = m.dailyStreak || 0;
      if (days > 0 && best > 0){
        streak.textContent = "🔥 سلسلة " + days + " يوم · أفضل نتيجة اليوم " + fmt(best);
      } else if (days > 0){
        streak.textContent = "🔥 سلسلة " + days + " يوم — العب اليوم لتحافظ عليها";
      } else {
        streak.textContent = "";
      }
      streak.hidden = !streak.textContent;
    }
  },

  /* ---------------- اختيار المقاتل ---------------- */
  renderHeroSelect(){
    const wrap = this.$("hero-list");
    if (!wrap) return;
    wrap.innerHTML = Object.keys(HEROES).map(id => {
      const h = HEROES[id];
      const picked = id === this.heroPick;
      return '<button class="hero-card' + (picked ? " is-picked" : "") + '" data-action="pick-hero" data-hero="' + id + '">' +
        '<div class="hero-glyph" style="border-color:' + h.color + '55;color:' + h.color + '">' + h.glyph + '</div>' +
        '<div class="hero-body">' +
          '<div class="hero-name">' + h.name + '<span class="hero-tag">' + h.style + '</span></div>' +
          '<div class="hero-desc">' + h.desc + '</div>' +
          '<div class="hero-stats"><span>❤️ <b>' + h.hp + '</b> حياة</span><span>⚡ <b>' + h.energy + '</b> طاقة</span>' +
          '<span>🂠 <b>' + h.deck.length + '</b> بطاقة</span></div>' +
        '</div>' +
      '</button>';
    }).join("");
    const btn = this.$("btn-start-run");
    if (btn) btn.textContent = "ابدأ بـ" + (HEROES[this.heroPick] ? HEROES[this.heroPick].name : "");
    const diffRow = this.$("diff-row");
    if (diffRow){
      const cur = (G.meta && G.meta.difficulty) || "normal";
      diffRow.innerHTML = Object.keys(DIFFICULTIES).map(id => {
        const d = DIFFICULTIES[id];
        const on = id === cur;
        return '<button class="diff-btn' + (on ? " is-picked" : "") + '" data-action="pick-diff" data-diff="' + id + '"' +
          ' style="--dc:' + d.color + '" title="' + d.desc + '">' +
          '<span class="diff-glyph">' + d.glyph + '</span><span class="diff-name">' + d.name + '</span>' +
        '</button>';
      }).join("");
      const hint = this.$("diff-hint");
      if (hint) hint.textContent = (DIFFICULTIES[cur] || DIFFICULTIES.normal).desc;
    }
  },

  startRun(){
    G.newRun(this.heroPick);
    Sfx.play("click");
    this.show("map");
    let seen = false;
    try { seen = localStorage.getItem("hb_help_seen") === "1"; } catch(e){}
    if (!seen){
      try { localStorage.setItem("hb_help_seen", "1"); } catch(e){}
      this.openHelp();
    }
  },

  startDaily(){
    const seed = "daily-" + todayKey();
    G.newRun(this.heroPick || "warrior", seed, { daily: true });
    Sfx.play("click");
    this.show("map");
    this.toast("تحدي اليوم — نفس البذرة لكل اللاعبين");
  },

  resumeRun(){
    const saved = G.loadSavedRun();
    if (!saved){ this.updateHome(); return; }
    G.resumeRun(saved);
    if (G.combat && !G.combat.ended){
      this.show("combat");
      this.renderCombat();
    } else {
      this.show("map");
    }
  },

  /* ---------------- الخريطة ---------------- */
  renderMap(){
    const run = G.run;
    if (!run){ this.show("home"); return; }
    const hero = HEROES[run.hero];
    const title = this.$("map-title");
    if (title) title.innerHTML = '<span class="mt-act">الفصل ' + run.act + '</span><span class="mt-name">' + (ACT_NAMES[run.act] || "") + '</span>';
    const hud = this.$("map-hud");
    if (hud){
      hud.innerHTML =
        '<span class="hud-chip hp">❤️ ' + run.hp + '/' + run.maxHp + '</span>' +
        '<span class="hud-chip gold">🪙 ' + run.gold + '</span>' +
        '<span class="hud-chip">' + hero.glyph + ' ' + hero.name + '</span>' +
        (run.cycle > 1 ? '<span class="hud-chip" style="color:#c9a7ff">♾️ دورة ' + run.cycle + '</span>' : '') +
        (function(){ const d = DIFFICULTIES[run.difficulty]; return d && d.id !== "normal" ? '<span class="hud-chip" style="color:' + d.color + '">' + d.glyph + ' ' + d.name + '</span>' : ''; })() +
        (run.pacts || []).map(pid => { const p = PACTS.filter(x => x.id === pid)[0]; return p ? '<span class="hud-chip" title="' + p.name + ': ' + p.desc + '">' + p.glyph + ' ' + p.name + '</span>' : ''; }).join("") +
        (function(){
          const total = (run.map && run.map.floors) ? run.map.floors.length : 0;
          if (!total) return "";
          const left = (total - 1) - (run.floor || 0);
          if (left > 2 || left < 1) return "";
          const txt = left === 1 ? "الزعيم بعد طابق" : "الزعيم بعد طابقين";
          return '<span class="hud-chip boss-soon" title="آخر طابق في الفصل فيه الزعيم">👑 ' + txt + '</span>';
        })();
    }
    const scEl = this.$("map-scroll");
    if (scEl){
      const syncFade = () => {
        const atTop = scEl.scrollTop <= 6;
        const atEnd = scEl.scrollTop + scEl.clientHeight >= scEl.scrollHeight - 6;
        scEl.classList.toggle("fade-top", !atTop);
        scEl.classList.toggle("fade-bottom", !atEnd);
      };
      if (!scEl._fadeBound){
        scEl._fadeBound = true;
        scEl.addEventListener("scroll", syncFade, { passive: true });
      }
      syncFade();
    }
    const resEl = this.$("map-result");
    if (resEl){
      const r = this.eventResult;
      if (r && r.parts && r.parts.length){
        resEl.innerHTML = '<span class="mr-title">نتيجة «' + r.title + '»</span>' +
          r.parts.map(p => '<span class="mr-chip">' + p + '</span>').join("");
        resEl.classList.add("is-on");
        clearTimeout(this._resultTimer);
        this._resultTimer = setTimeout(() => { resEl.classList.remove("is-on"); this.eventResult = null; }, 6000);
      } else if (r){
        resEl.innerHTML = '<span class="mr-title">نتيجة «' + r.title + '»</span><span class="mr-chip">لا تغيير</span>';
        resEl.classList.add("is-on");
        clearTimeout(this._resultTimer);
        this._resultTimer = setTimeout(() => { resEl.classList.remove("is-on"); this.eventResult = null; }, 4000);
      } else {
        resEl.classList.remove("is-on");
        resEl.innerHTML = "";
      }
    }
    const floorsEl = this.$("map-floors");
    if (!floorsEl) return;
    const reachable = G.reachableNodes().map(n => n.id);
    floorsEl.innerHTML = run.map.floors.map((row) => {
      const nodes = row.map(n => {
        const t = NODE_TYPES[n.type] || NODE_TYPES.combat;
        const cls = ["map-node"];
        if (n.type === "boss") cls.push("is-boss");
        if (n.done) cls.push("is-done");
        if (reachable.indexOf(n.id) >= 0) cls.push("is-reachable");
        if (run.nodeId === n.id && !n.done) cls.push("is-current");
        if (!n.done && reachable.indexOf(n.id) < 0 && run.nodeId) cls.push("is-locked");
        return '<div class="' + cls.join(" ") + '" data-node="' + n.id + '" title="' + t.name + '">' + t.glyph + '</div>';
      }).join("");
      return '<div class="map-floor">' + nodes + '</div>';
    }).join("");
    const legend = this.$("map-legend");
    if (legend){
      legend.innerHTML = Object.keys(NODE_TYPES).map(k =>
        '<span>' + NODE_TYPES[k].glyph + " " + NODE_TYPES[k].name + '</span>').join("");
    }
    requestAnimationFrame(() => this.drawMapLinks(reachable));
    const scroll = this.$("map-scroll");
    if (scroll) scroll.scrollTop = scroll.scrollHeight;
  },

  drawMapLinks(){
    const svg = this.$("map-links");
    const canvas = this.$("map-canvas");
    if (!svg || !canvas || !G.run) return;
    const cRect = canvas.getBoundingClientRect();
    svg.setAttribute("viewBox", "0 0 " + cRect.width + " " + cRect.height);
    const positions = {};
    canvas.querySelectorAll(".map-node").forEach(el => {
      const r = el.getBoundingClientRect();
      positions[el.getAttribute("data-node")] = { x: r.left - cRect.left + r.width / 2, y: r.top - cRect.top + r.height / 2 };
    });
    const run = G.run;
    const paths = [];
    run.map.floors.forEach(row => {
      row.forEach(node => {
        const a = positions[node.id];
        if (!a) return;
        node.next.forEach(id => {
          const b = positions[id];
          if (!b) return;
          const mid = (a.y + b.y) / 2;
          const live = (run.nodeId === node.id) || (!run.nodeId && node.floor === 0);
          const cls = node.done ? "done" : (live ? "live" : "");
          paths.push('<path class="' + cls + '" d="M' + a.x + ' ' + a.y + ' C' + a.x + ' ' + mid + ' ' + b.x + ' ' + mid + ' ' + b.x + ' ' + b.y + '"/>');
        });
      });
    });
    svg.innerHTML = paths.join("");
  },

  onNodeTap(id){
    if (!G.run || this.busy) return;
    const reachable = G.reachableNodes().map(n => n.id);
    if (reachable.indexOf(id) < 0) return;
    const node = G.nodeById(id);
    if (!node) return;
    G.enterNode(id);
    Sfx.play("click");
    this.startNode(node);
  },

  startNode(node){
    switch(node.type){
      case "combat": G.startCombat("normal"); this.show("combat"); this.renderCombat(); break;
      case "elite": G.startCombat("elite"); this.show("combat"); this.renderCombat(); break;
      case "boss": G.startCombat("boss"); this.show("combat"); this.renderCombat(); this.bossIntro(); break;
      case "event": this.openRandomEvent(); break;
      case "shop": G.buildShop(); this.renderShop(); this.show("shop"); break;
      case "rest": this.renderRest(); this.show("rest"); break;
      case "treasure": this.openTreasure(); break;
      default: G.startCombat("normal"); this.show("combat"); this.renderCombat();
    }
  },

  /* لافتة ظهور الزعيم: تُقرأ مرة واحدة عند بدء القتال، وتُغلق باللمس أو تلقائياً */
  bossIntro(){
    const c = G.combat;
    if (!c || !c.enemies) return;
    const boss = c.enemies.find(e => e.tier === "boss") || c.enemies[0];
    if (!boss) return;
    const old = document.getElementById("boss-intro");
    if (old) old.remove();
    const el = document.createElement("div");
    el.id = "boss-intro";
    el.className = "boss-intro";
    el.innerHTML = '<div class="boss-intro-in">' +
      '<div class="boss-intro-k">زعيم الفصل</div>' +
      '<div class="boss-intro-glyph">' + boss.glyph + '</div>' +
      '<div class="boss-intro-name">' + boss.name + '</div>' +
      '<div class="boss-intro-hp">❤️ ' + boss.maxHp + '</div>' +
      '<div class="boss-intro-tap">اضغط للمتابعة</div></div>';
    document.body.appendChild(el);
    let done = false;
    const kill = () => {
      if (done) return;
      done = true;
      el.classList.add("is-out");
      setTimeout(() => { if (el.parentNode) el.remove(); }, 320);
    };
    el.addEventListener("click", kill);
    el.addEventListener("touchstart", kill, { passive: true });
    setTimeout(kill, 2300);
  },

  /* ---------------- أدوات واجهة ---------------- */
  toast(msg, kind){
    // شاشة الغنيمة تعرض الذهب والآثار بنفسها: لا تنبيهات فوقها.
    if (this.screen === "reward") return;
    const root = this.$("toast-root");
    if (!root) return;
    const el = document.createElement("div");
    el.className = "toast";
    el.textContent = msg;
    if (kind === "gold") Sfx.play("coin");
    if (kind === "heal") Sfx.play("heal");
    if (kind === "relic" || kind === "upgrade") Sfx.play("upgrade");
    root.appendChild(el);
    // في القتال تنبيه واحد فقط، حتى لا يغطي عدّاد الضرر القادم.
    const maxToasts = this.screen === "combat" ? 1 : 2;
    while (root.children.length > maxToasts) root.removeChild(root.firstChild);
    setTimeout(() => { el.classList.add("is-out"); setTimeout(() => el.remove(), 320); }, 1500);
  },

  vibrate(ms){
    if (G.settings && G.settings.vibrate && navigator.vibrate) { try { navigator.vibrate(ms || 12); } catch(e){} }
  },

  cardEl(card, opts){
    opts = opts || {};
    const def = cardDef(card);
    const cost = def.unplayable ? "✕" : (card.up && def.costUp !== undefined ? def.costUp : def.cost);
    const cls = ["card", "type-" + def.type];
    if (opts.big) cls.push("card-big");
    if (opts.extra) cls.push(opts.extra);
    const attrs = [];
    attrs.push('data-cid="' + def.id + '"');
    if (card.up) attrs.push('data-cup="1"');
    if (opts.hand !== undefined) attrs.push('data-hand="' + opts.hand + '"');
    if (opts.action) attrs.push('data-action="' + opts.action + '"');
    if (opts.idx !== undefined) attrs.push('data-idx="' + opts.idx + '"');
    return '<div class="' + cls.join(" ") + '" ' + attrs.join(" ") + '>' +
      '<div class="card-cost' + (cost === 0 ? " free" : "") + '">' + cost + '</div>' +
      '<div class="card-art">' + def.glyph + '</div>' +
      '<div class="card-name">' + def.name + (card.up ? "+" : "") + '</div>' +
      '<div class="card-text">' + cardText(card, G.combat) + '</div>' +
      (opts.need ? '<div class="card-need" title="ينقصك ' + opts.need + ' طاقة"><span dir="ltr">−' + opts.need + '</span></div>' : "") +
      '<div class="card-type-chip">' + (TYPES[def.type] ? TYPES[def.type].name : "") + '</div>' +
      (card.up ? '<div class="card-up">مطوّرة</div>' : "") +
    '</div>';
  },

  modal(title, bodyHtml){
    this.closeModal();
    const root = this.$("modal-root");
    const wrap = document.createElement("div");
    wrap.className = "modal-backdrop";
    wrap.innerHTML = '<div class="modal" role="dialog" aria-modal="true">' +
      '<div class="modal-head"><div class="modal-title">' + title + '</div>' +
      '<button class="modal-close" data-action="close-modal" aria-label="إغلاق">✕</button></div>' +
      '<div class="modal-body">' + bodyHtml + '</div></div>';
    wrap.addEventListener("click", (e) => { if (e.target === wrap) this.closeModal(); });
    root.appendChild(wrap);
    this.modalOpen = true;
    return wrap;
  },

  closeModal(){
    const root = this.$("modal-root");
    if (root) root.innerHTML = "";
    this.modalOpen = false;
  },

  openHelp(){
    const kw = Object.keys(KEYWORDS).filter(k => k !== "exhaust" && k !== "retain").map(k => {
      const d = KEYWORDS[k];
      return '<div class="help-kw"><span class="help-kw-icon">' + d.icon + '</span><span><b>' + d.name + '</b> — ' + d.desc + '</span></div>';
    }).join("");
    const diffs = Object.keys(DIFFICULTIES).map(id => {
      const d = DIFFICULTIES[id];
      return '<div class="help-kw"><span class="help-kw-icon">' + d.glyph + '</span><span><b>' + d.name + '</b> — ' + d.desc + '</span></div>';
    }).join("");
    const body =
      '<div class="help-sec">الأساسيات</div>' +
      '<div class="kv"><span class="k">1</span><span>اضغط البطاقة ثم العدو لاستخدامها. اضغط البطاقة مرة أخرى لتلعبها إن لم تحتج هدفاً.</span></div>' +
      '<div class="kv"><span class="k">2</span><span>كل بطاقة تستهلك طاقة، وطاقتك تُعاد في بداية كل دور.</span></div>' +
      '<div class="kv"><span class="k">3</span><span>الدرع يمتص الضرر ويختفي في بداية دورك التالي — اجمع درعاً قبل الهجمات الكبيرة.</span></div>' +
      '<div class="kv"><span class="k">4</span><span>الشارة فوق رأس العدو تحمل اسم حركته وأثرها: السيف = ضرر عليك، والدرع = يزيد تحصينه، والأيقونات = ما سيطبّقه عليك (سم، ضعف، هشاشة، لعنة) أو على نفسه (قوة، رشاقة، شفاء، استدعاء).</span></div>' +
      '<div class="kv"><span class="k">5</span><span>الرقم الأحمر أعلى الشاشة = مجموع الضرر القادم في هذا الدور بعد درعك الحالي. وإن ظهر «محجوب» فدرعك يكفي لصدّ كل الضرر.</span></div>' +
      '<div class="kv"><span class="k">6</span><span>بعد كل معركة اختر بطاقة لمجموعتك، وفي المخيم طوّر بطاقة أو استرح.</span></div>' +
      '<div class="kv"><span class="k">7</span><span>لو لعبت في الدور نفسه بطاقة هجوم وبطاقة مهارة، تحصل على +1 طاقة في الدور التالي، مرة كل دورين. تظهر «+1 خلط» بجانب كرة الطاقة وتتحول الطاقة للأخضر لما تفعّل.</span></div>' +
      '<div class="help-sec">الحالات</div>' + kw +
      '<div class="help-sec">الصعوبة</div>' + diffs +
      '<div class="help-sec">بعد كل زعيم</div>' +
      '<div class="kv"><span class="k">🏆</span><span>تختار عهداً دائماً للرحلة: قوة أو درع أو طاقة أو حياة أو ذهب أو سحب. العهد يبقى حتى النهاية.</span></div>' +
      '<div class="help-sec">أبعد من ذلك</div>' +
      '<div class="kv"><span class="k">♾️</span><span>بعد الزعيم الثالث تبدأ دورة جديدة بأعداء أقوى ونقاط أعلى — استمر حتى تسقط.</span></div>' +
      '<div class="kv"><span class="k">📅</span><span>تحدي اليوم يستخدم نفس البذرة لكل اللاعبين. العب كل يوم لتزيد سلسلتك.</span></div>' +
      '<div class="kv"><span class="k">🏅</span><span>هناك ' + ACHIEVEMENTS.length + ' إنجازاً تُفتح مع تقدمك وتُحفظ على جهازك.</span></div>' +
      '<p class="reward-note">الفوز يحتاج ترتيب مجموعتك، لا الضغط السريع.</p>';
    this.modal("إزاي تلعب؟", body);
  },

  openSettings(){
    const s = G.settings;
    const body =
      '<div class="setting-row"><div><div class="setting-label">الصوت</div><div class="setting-desc">مؤثرات صوتية قصيرة</div></div>' +
        '<div class="switch' + (s.sound ? " is-on" : "") + '" data-action="toggle-sound"></div></div>' +
      '<div class="setting-row"><div><div class="setting-label">الاهتزاز</div><div class="setting-desc">اهتزاز خفيف عند الضربات</div></div>' +
        '<div class="switch' + (s.vibrate ? " is-on" : "") + '" data-action="toggle-vibrate"></div></div>' +
      '<div class="setting-row"><div><div class="setting-label">القتال السريع</div><div class="setting-desc">تقصير حركة دور الأعداء</div></div>' +
        '<div class="switch' + (s.fast ? " is-on" : "") + '" data-action="toggle-fast"></div></div>' +
      '<div class="setting-row"><div><div class="setting-label">مستشار المجموعة</div><div class="setting-desc">ترشيح بطاقة واحدة في شاشة المكافأة مع السبب</div></div>' +
        '<div class="switch' + (s.advisor !== false ? " is-on" : "") + '" data-action="toggle-advisor"></div></div>' +
      '<button class="btn btn-ghost btn-wide" data-action="reset-hints" style="margin-top:10px">أعد تلميحات اللعب</button>' +
      '<div class="kv"><span class="k">الإصدار</span><span>1.0.0</span></div>' +
      '<div class="kv"><span class="k">البذرة</span><span style="font-family:monospace">' + (G.run ? G.run.seed : "—") + '</span></div>';
    this.modal("الإعدادات", body);
  },

  toggleSetting(key, el){
    G.settings[key] = !G.settings[key];
    G.saveSettings();
    if (el) el.classList.toggle("is-on", !!G.settings[key]);
    Sfx.play("click");
    if (key === "sound" && G.settings.sound) Sfx.play("coin");
  },

  openMenu(){
    const body =
      '<div class="menu-list">' +
        '<button class="menu-item" data-action="open-deck"><span class="mi-icon">🂠</span> مجموعتك (' + (G.run ? G.run.deck.length : 0) + ')</button>' +
        '<button class="menu-item" data-action="open-help"><span class="mi-icon">❔</span> إزاي تلعب؟</button>' +
        '<button class="menu-item" data-action="open-settings"><span class="mi-icon">⚙️</span> الإعدادات</button>' +
        '<button class="menu-item" data-action="save-quit"><span class="mi-icon">💾</span> حفظ والخروج للرئيسية</button>' +
        '<button class="menu-item is-danger" data-action="abandon-run"><span class="mi-icon">🚪</span> التخلي عن الرحلة</button>' +
      '</div>';
    this.modal("القائمة", body);
  },

  saveAndQuit(){
    G.saveRun();
    this.closeModal();
    this.show("home");
    this.toast("حُفظت الرحلة");
  },

  confirmAbandon(){
    const body = '<p class="reward-note">هل تريد التخلي عن هذه الرحلة؟ ستنتهي وتُحسب في إحصائياتك.</p>' +
      '<div style="display:flex;gap:8px"><button class="btn btn-ghost" style="flex:1" data-action="close-modal">إلغاء</button>' +
      '<button class="btn btn-primary" style="flex:1" data-action="confirm-abandon-real">نعم، تخلى</button></div>';
    this.modal("تأكيد", body);
    const btn = document.querySelector('[data-action="confirm-abandon-real"]');
    if (btn) btn.onclick = () => { G.finishRun(false); this.closeModal(); this.renderEnd(G.lastRunSummary); };
  },

  confirmReset(){
    const body = '<p class="reward-note">ستُمسح كل الإحصائيات المحفوظة على هذا الجهاز. لا يمكن التراجع.</p>' +
      '<div style="display:flex;gap:8px"><button class="btn btn-ghost" style="flex:1" data-action="close-modal">إلغاء</button>' +
      '<button class="btn btn-primary" style="flex:1" data-action="reset-meta-real">امسح</button></div>';
    this.modal("مسح الإحصائيات", body);
    const btn = document.querySelector('[data-action="reset-meta-real"]');
    if (btn) btn.onclick = () => {
      try { localStorage.removeItem(META_KEY); } catch(e){}
      G.loadMeta();
      this.closeModal();
      this.renderStats();
    };
  },

  openDeckView(){
    if (!G.run){ this.toast("لا توجد رحلة جارية"); return; }
    const p = this.deckProfile();
    const deck = G.run.deck;
    const upCount = deck.filter(c => c.up).length;
    const chips = [["attack", p.attack], ["skill", p.skill], ["power", p.power], ["curse", p.curse]]
      .filter(x => x[1] > 0)
      .map(x => '<span class="deck-stat">' + (TYPES[x[0]] ? TYPES[x[0]].glyph + " " + TYPES[x[0]].name : x[0]) + ' <b>' + x[1] + '</b></span>')
      .join("");
    const stats =
      '<div class="deck-stats">' +
        '<span class="deck-stat">🂠 الحجم <b>' + p.n + '</b></span>' +
        '<span class="deck-stat">💧 متوسط التكلفة <b>' + p.avgCost.toFixed(1) + '</b></span>' +
        '<span class="deck-stat">⬆️ مطوّرة <b>' + upCount + '</b></span>' +
        chips +
      '</div>';
    const warns = [];
    const blockShare = p.n ? p.block / p.n : 0;
    if (p.n >= 8 && blockShare < 0.25) warns.push("🛡️ الدرع قليل: " + p.block + " من " + p.n + " بطاقة فقط.");
    if (p.avgCost >= 1.6) warns.push("💧 المجموعة مثقلة: متوسط التكلفة " + p.avgCost.toFixed(1) + "، وقد يضيع دورك بلا بطاقات تُلعَب.");
    if (p.n >= 22) warns.push("🂠 المجموعة كبيرة (" + p.n + " بطاقة): تصل البطاقات المفيدة أقل تكراراً.");
    if (p.curse > 0) warns.push("☠ فيها " + p.curse + " لعنة تُبطئ دورك.");
    const upIdx = new Set((G.upgradableIndexes ? G.upgradableIndexes() : []));
    const mode = this._deckFilter || "all";
    const filt = (c, i) => {
      if (mode === "up") return !c.up && CARDS[c.id] && !CARDS[c.id].unplayable && upIdx.has(i);
      if (mode === "upgraded") return !!c.up;
      if (mode === "cheap") return (cardDef(c).cost || 0) === 0;
      return true;
    };
    const shown = deck.filter(filt);
    const chipBtn = (f, label) => '<button class="deck-filter' + (mode === f ? " is-on" : "") + '" data-action="deck-filter" data-f="' + f + '">' + label + '</button>';
    const filterRow = '<div class="deck-filters">' +
      chipBtn("all", "الكل <b>" + deck.length + "</b>") +
      chipBtn("up", "قابل للتطوير <b>" + upIdx.size + "</b>") +
      chipBtn("upgraded", "مطوّرة <b>" + deck.filter(c => !!c.up).length + "</b>") +
      chipBtn("cheap", "بلا تكلفة <b>" + deck.filter(c => (cardDef(c).cost || 0) === 0).length + "</b>") +
      '</div>';
    const order = ["attack", "skill", "power", "curse"];
    const groups = {};
    shown.forEach(c => {
      const d = cardDef(c);
      if (!d) return;
      (groups[d.type] = groups[d.type] || []).push(c);
    });
    const sections = order.filter(t => groups[t] && groups[t].length).map(t => {
      const list = groups[t].slice().sort((a, b) => (cardDef(a).cost || 0) - (cardDef(b).cost || 0));
      return '<div class="deck-section-title">' + (TYPES[t] ? TYPES[t].glyph + " " + TYPES[t].name : t) + ' (' + list.length + ')</div>' +
        '<div class="deck-grid">' + list.map(c => this.cardEl(c, {})).join("") + '</div>';
    }).join("");
    const body = stats + filterRow +
      (warns.length ? '<div class="deck-warn">' + warns.map(w => '<div>' + w + '</div>').join("") + '</div>' : "") +
      (sections || '<p class="reward-note">لا توجد بطاقات في هذا التصنيف.</p>');
    this.modal("مجموعتك", body);
  },

  openPile(kind){
    if (!G.combat) return;
    const c = G.combat;
    let cards = [], title = "";
    if (kind === "draw"){ cards = c.draw.slice(); title = "مجموع السحب (" + c.draw.length + ")"; }
    if (kind === "discard"){ cards = c.discard; title = "المهمل (" + c.discard.length + ")"; }
    if (kind === "exhaust"){ cards = c.exhaust; title = "المستنفد (" + c.exhaust.length + ")"; }
    const body = cards.length
      ? '<div class="deck-grid">' + cards.map(cd => this.cardEl(cd, {})).join("") + '</div>'
      : '<p class="reward-note">لا توجد بطاقات هنا.</p>';
    this.modal(title, body);
  },

  showRelicInfo(id){
    const r = RELICS[id];
    if (!r) return;
    this.modal(r.name, '<div style="text-align:center;font-size:2.4rem">' + r.glyph + '</div>' +
      '<p class="reward-note">' + r.desc + '</p>' +
      '<div class="kv"><span class="k">الندرة</span><span>' + (RARITIES[r.rarity] ? RARITIES[r.rarity].name : "") + '</span></div>');
  }
};

/* =========================================================
   تلميحات أول مرة
   ========================================================= */
Object.assign(UI, {
  HINTS: {
    combat: "اضغط البطاقة ثم العدو. رقم ⚔️ فوق رأس العدو هو ضرره القادم، والرقم الأحمر أعلى الشاشة مجموعه بعد درعك.",
    elite: "النخبة أقوى من عدو عادي وتعطي أثراً في النهاية. إن كانت حياتك منخفضة، الطريق الآخر أرحم.",
    shop: "المتجر يبيع بطاقات وآثاراً وجرعات. الأثر يبقى للرحلة كلها، والبطاقة تُضاف لمجموعتك — اشترِ ما يخدم أسلوبك لا كل شيء.",
    rest: "في المخيم خيار واحد فقط: استرح لتعود بحياة، أو طوّر بطاقة للأبد. التطوير أفضل حين تكون حياتك مرتفعة.",
    pact: "العهد يبقى حتى نهاية الرحلة. بعض العهود بلا ثمن، وبعضها مقايضة — اقرأ السطر كاملاً قبل الاختيار.",
    event: "الأحداث بلا معركة: لكل خيار ثمن أو مكافأة، ولا رجعة فيه.",
    treasure: "الكنز مجاني: ذهب وأثر بلا قتال.",
    reroll: "لم تناسبك البطاقات؟ زر «أعد السحب» يعطيك ثلاثاً جديدة مقابل ذهب، مرة واحدة لكل معركة."
  },

  hint(key){
    if (!G.meta) return "";
    G.meta.hints = G.meta.hints || {};
    if (G.meta.hints[key]) return "";
    const text = this.HINTS[key];
    if (!text) return "";
    G.meta.hints[key] = Date.now();
    G.saveMeta();
    return '<div class="hint-line"><span class="hint-icon">💡</span><span>' + text + '</span></div>';
  }
});

/* =========================================================
   القتال
   ========================================================= */
Object.assign(UI, {

  intentHtml(e){
    const it = e.intent;
    if (!it) return '<div class="intent-wrap"><span class="intent">❔</span></div>';
    const parts = [];
    if (it.dmg){
      const d = G.enemyAtkValue(e, it.dmg);
      const times = it.times || 1;
      const dmgTxt = times > 1 ? '<bdi>' + d + '×' + times + '</bdi>' : String(d);
      parts.push('<span class="intent attack">⚔️ ' + dmgTxt + '</span>');
    }
    if (it.block) parts.push('<span class="intent defend">🛡️ ' + it.block + '</span>');
    if (it.allyBlock) parts.push('<span class="intent defend">🛡️👥 ' + it.allyBlock + '</span>');
    if (it.str) parts.push('<span class="intent buff">💪 ' + it.str + '</span>');
    if (it.dex) parts.push('<span class="intent buff">🌀 ' + it.dex + '</span>');
    if (it.heal) parts.push('<span class="intent buff">❤️ ' + it.heal + '</span>');
    if (it.summon) parts.push('<span class="intent buff">👥</span>');
    if (it.weak) parts.push('<span class="intent debuff">💧 ' + it.weak + '</span>');
    if (it.vuln) parts.push('<span class="intent debuff">🎯 ' + it.vuln + '</span>');
    if (it.poison) parts.push('<span class="intent debuff">☠️ ' + it.poison + '</span>');
    if (it.curse) parts.push('<span class="intent debuff">📜</span>');
    if (!parts.length) parts.push('<span class="intent">❔</span>');
    const label = it.name ? '<div class="intent-name">' + it.name + '</div>' : "";
    return '<div class="intent-wrap" title="' + (it.name || "") + '">' +
      '<div class="intent-row">' + parts.join("") + '</div>' + label + '</div>';
  },

  incomingDamage(){
    const c = G.combat, run = G.run;
    if (!c || !run) return null;
    let total = 0;
    c.enemies.forEach(e => {
      if (!e.alive || !e.intent || !e.intent.dmg) return;
      total += G.enemyAtkValue(e, e.intent.dmg) * (e.intent.times || 1);
    });
    return total;
  },

  statusChips(statuses){
    const out = [];
    STATUS_KEYS.forEach(k => {
      if (k === "block") return; // الدرع له شارة على الإطار، ما يتكررش كنص
      const v = statuses[k] || 0;
      if (v > 0){
        const kw = KEYWORDS[k] || { name: k, icon: "" };
        out.push('<span class="status-chip ' + k + '" title="' + kw.name + '">' + kw.icon + ' ' + v + '</span>');
      }
    });
    return out.join("");
  },

  cardIsLethal(card){
    const c = G.combat;
    if (!c || !c.enemies) return false;
    const def = cardDef(card);
    if (!def || def.type !== "attack" || def.target !== "enemy") return false;
    const txt = (typeof cardText === "function" ? cardText(card, G) : "") || "";
    const m = /ألحق\s*<b>(\d+)<\/b>/.exec(txt);
    if (!m) return false;
    const dmg = parseInt(m[1], 10);
    return c.enemies.some(e => e.alive && dmg >= (e.hp + (e.block || 0)));
  },

  teachActive(){
    const c = G.combat;
    if (!c || !G.meta) return false;
    G.meta.hints = G.meta.hints || {};
    if (G.meta.hints.teachDone) return false;
    return c.turn === 1 && c.phase === "player" && !c.ended && (c.cardsPlayedTotal || 0) === 0;
  },

  teachHtml(){
    return '<span class="teach-step"><b>1</b> اضغط بطاقة</span>' +
      '<span class="teach-arrow">←</span>' +
      '<span class="teach-step"><b>2</b> ثم اضغط العدو</span>';
  },

  clearTeach(){
    if (!G.meta) return;
    G.meta.hints = G.meta.hints || {};
    if (G.meta.hints.teachDone) return;
    G.meta.hints.teachDone = Date.now();
    G.saveMeta();
    const scrEl = this.$("screen-combat");
    if (scrEl) scrEl.classList.remove("is-teach");
  },

  renderCombat(){
    const c = G.combat;
    if (!c || !G.run){ this.show("map"); return; }
    const run = G.run;
    // العنوان
    const actEl = this.$("combat-act");
    if (actEl) actEl.textContent = "الفصل " + run.act + (run.cycle > 1 ? " · دورة " + run.cycle : "");
    const teach = this.teachActive();
    const scrEl = this.$("screen-combat");
    if (scrEl) scrEl.classList.toggle("is-teach", !!teach);
    const hintEl = this.$("combat-hint");
    if (hintEl){
      if (teach){
        hintEl.innerHTML = "";
      } else {
        const first = (c.kind === "elite") ? this.hint("elite") : "";
        hintEl.innerHTML = first || this.hint("combat");
      }
    }
    const floorEl = this.$("combat-floor");
    if (floorEl) floorEl.textContent = (ACT_NAMES[run.act] || "") + " · طابق " + (run.floor + 1);

    // الضرر القادم هذا الدور (بعد الدرع الحالي)
    const incEl = this.$("incoming-dmg");
    if (incEl){
      const total = this.incomingDamage();
      if (!total){
        incEl.textContent = "";
        incEl.className = "incoming-label";
      } else {
        const net = Math.max(0, total - (run.block || 0));
        if (net > 0 && net >= run.hp){
          incEl.textContent = "☠️ خطر";
          incEl.className = "incoming-label is-lethal";
          incEl.title = "هذه الضربة تقتلك: " + net + " ضرر وحياتك " + run.hp;
        } else if (net > 0){
          // الرقم نفسه ظاهر في شارة نية العدو — مش بنكرره فوق
          incEl.textContent = "";
          incEl.className = "incoming-label";
        } else {
          incEl.textContent = "🛡️ محجوب";
          incEl.className = "incoming-label is-safe";
          incEl.title = "درعك يصد الضرر القادم (" + total + ")";
        }
      }
    }

    // الآثار
    const relics = this.$("relic-bar");
    if (relics){
      relics.innerHTML = run.relics.map(id => {
        const r = RELICS[id];
        return r ? '<div class="relic" data-action="relic-info" data-relic="' + id + '" title="' + r.name + '">' + r.glyph + '</div>' : "";
      }).join("");
    }

    // الأعداء
    const row = this.$("enemy-row");
    if (row){
      row.innerHTML = c.enemies.map(e => {
        const hpPct = Math.max(0, Math.round(e.hp / e.maxHp * 100));
        const cls = ["enemy"];
        if (e.tier === "boss") cls.push("is-boss");
        if (!e.alive) cls.push("is-dead");
        if (this.selected >= 0 && c.hand[this.selected] && cardDef(c.hand[this.selected]).target === "enemy" && e.alive) cls.push("is-targetable");
        return '<div class="' + cls.join(" ") + '" data-uid="' + e.uid + '">' +
          (e.alive ? this.intentHtml(e) : '<div class="intent">☠️</div>') +
          '<div class="enemy-frame">' + e.glyph + (e.block > 0 ? '<span class="block-badge">' + e.block + '</span>' : "") + '</div>' +
          '<div class="enemy-name">' + e.name + '</div>' +
          '<div class="hp-bar"><div class="fill" style="width:' + hpPct + '%"></div><div class="hp-text">' + e.hp + '/' + e.maxHp + '</div></div>' +
          '<div class="status-row">' + this.statusChips(e.statuses) + '</div>' +
        '</div>';
      }).join("");
    }

    // اللاعب
    const pRow = this.$("player-row");
    if (pRow){
      const hero = HEROES[run.hero];
      const hpPct = Math.max(0, Math.round(run.hp / run.maxHp * 100));
      const potions = run.potions.map((id, i) => {
        if (!id) return '<div class="potion-slot is-empty" data-idx="' + i + '" title="جرعة فارغة" aria-hidden="true"></div>';
        const p = POTIONS[id];
        return '<div class="potion-slot" data-action="use-potion" data-idx="' + i + '" title="' + p.name + '">' + p.glyph + '</div>';
      }).join("");
      pRow.innerHTML =
        '<div class="potion-row">' + potions + '</div>' +
        '<div class="player-figure">' +
          '<div class="player-frame" style="border-color:' + hero.color + '77">' + hero.glyph +
            (c.player.block > 0 ? '<span class="block-badge">' + c.player.block + '</span>' : "") +
          '</div>' +
        '</div>' +
        '<div class="player-hp' + (hpPct <= 30 ? " is-critical" : "") + '">' +
          '<div class="hp-bar"><div class="fill" style="width:' + hpPct + '%"></div><div class="hp-text">' + run.hp + '/' + run.maxHp + '</div></div>' +
          '<div class="hp-num">🪙 ' + run.gold + '</div>' +
          '<div class="player-status">' + this.statusChips(c.player.statuses) + '</div>' +
        '</div>';
    }

    // اليد
    const hand = this.$("hand");
    if (hand){
      const n = c.hand.length;
      const prevHand = this._prevHand || [];
      hand.innerHTML = c.hand.map((card, i) => {
        const affordable = G.canPlay(card);
        const cls = [];
        if (!affordable) cls.push("is-unaffordable");
        if (this.selected === i) cls.push("is-selected");
        if (prevHand.indexOf(card) < 0) cls.push("is-drawn");
        const deficit = affordable ? 0 : Math.max(0, G.cardCost(card) - c.energy);
        if (this.cardIsLethal(card)) cls.push("is-lethal");
        return this.cardEl(card, { hand: i, extra: cls.join(" "), need: deficit });
      }).join("");
      this._prevHand = c.hand.slice();
      // بلا تراكب: كل بطاقة تبان بعرضها الكامل ونصها كامل،
      // ولو اليد مش داخلة تتسحب أفقيًا بدل ما الكروت تغطي نص بعضها.
      if (n > 0){
        hand.style.setProperty("--ov", "0px");
        const shown = 3;
        const cs = getComputedStyle(hand);
        const padR = parseFloat(cs.paddingRight) || 0;
        const avail = Math.max(180, hand.clientWidth - 40 - padR);
        const gap = 6;
        const cw = Math.max(66, Math.floor((avail - gap * (shown - 1)) / shown));
        // الممر الشمال بيتوسّع بأي فاضل بكسلات، فأول كارت مخفي يختفي تمامًا
        const leftover = Math.max(0, avail - (cw * shown + gap * (shown - 1)));
        const gut = 40 + leftover;
        hand.style.paddingLeft = gut + "px";
        hand.style.setProperty("--gut", gut + "px");
        hand.style.setProperty("--cw", cw + "px");
        hand.style.gap = gap + "px";
        hand.style.justifyContent = n < shown ? "center" : "flex-start";
        hand.scrollLeft = 0;
        const zone = hand.parentElement;
        if (zone){
          let chip = zone.querySelector(".hand-more");
          if (!chip){ chip = document.createElement("div"); chip.className = "hand-more"; zone.appendChild(chip); }
          const upd = () => {
            const scrolled = Math.round(Math.abs(hand.scrollLeft) / cw);
            const hidden = Math.max(0, n - shown - scrolled);
            chip.textContent = hidden > 0 ? "+" + hidden : "";
            chip.classList.toggle("is-on", hidden > 0);
            zone.classList.toggle("is-scrollable", n > shown);
          };
          if (!hand._ovBound){ hand._ovBound = true; hand.addEventListener("scroll", upd, { passive: true }); }
          upd();
          requestAnimationFrame(upd);
        }
      }
    }

    // تلميح أثر «خاتم الغسق»: البطاقة الأولى هذا الدور مجانية
    const rh = this.$("relic-hint");
    if (rh){
      const on = G.relicSum("firstCardFree") > 0 && !c.firstCardUsed;
      rh.textContent = on ? "💍 البطاقة الأولى مجاناً" : "";
      rh.className = "relic-hint" + (on ? " is-on" : "");
    }
    // مؤشر مكافأة الخلط: يظهر فقط في الدور الذي كسب فيه اللاعب الطاقة الإضافية
    const mb = this.$("mix-badge");
    const mixOn = !!(c.mixGained === 1 && c.phase === "player" && !c.ended);
    if (mb){
      mb.textContent = mixOn ? "+1 خلط" : "";
      mb.classList.toggle("is-on", mixOn);
    }
    const orbEl = this.$("energy-orb");
    if (orbEl) orbEl.classList.toggle("is-bonus", mixOn);
    // الطاقات والمجاميع
    const en = this.$("energy-num");
    if (en) en.textContent = c.energy;
    const cap = document.querySelector(".energy-cap");
    if (cap) cap.textContent = "/" + c.maxEnergy;
    const pd = this.$("pile-draw"), pc = this.$("pile-discard"), pe = this.$("pile-exhaust");
    if (pd) pd.innerHTML = "سحب <b>" + c.draw.length + "</b>";
    if (pc) pc.innerHTML = "مهمل <b>" + c.discard.length + "</b>";
    if (pe) pe.innerHTML = "مستنفد <b>" + c.exhaust.length + "</b>";
    // وميض على الكومة التي تحرّكت فعلاً (سحب أو إهمال) ليعرف اللاعب من أين جاءت البطاقة
    const prevPiles = this._prevPiles;
    if (prevPiles && (prevPiles.draw !== c.draw.length || prevPiles.discard !== c.discard.length)){
      const target = (prevPiles.draw !== c.draw.length) ? pd : pc;
      if (target){
        target.classList.remove("is-pulse");
        void target.offsetWidth;
        target.classList.add("is-pulse");
        setTimeout(() => target.classList.remove("is-pulse"), 460);
      }
    }
    this._prevPiles = { draw: c.draw.length, discard: c.discard.length };

    const endBtn = this.$("btn-end-turn");
    if (endBtn){
      const enemyTurn = c.phase !== "player" || c.ended;
      endBtn.classList.toggle("is-enemy", enemyTurn);
      endBtn.textContent = c.ended ? "انتهت المعركة" : (c.phase === "player" ? "إنهاء الدور" : "دور الأعداء…");
      endBtn.disabled = c.phase !== "player" || c.ended || this.busy;
    }
    // مؤشر «لا بطاقة تُلعب الآن»: يلمع زر إنهاء الدور بدل أن يبقى اللاعب يضغط بلا نتيجة
    if (endBtn){
      const anyPlayable = c.hand.some(x => G.canPlay(x));
      const canAct = c.phase === "player" && !c.ended;
      const cueOn = canAct && !anyPlayable;
      endBtn.classList.toggle("is-cue", cueOn);
      let sub = endBtn.querySelector(".btn-sub");
      if (cueOn && !sub){
        sub = document.createElement("span");
        sub.className = "btn-sub";
        sub.textContent = "لا بطاقة تُلعب الآن";
        endBtn.appendChild(sub);
      } else if (!cueOn && sub){
        sub.remove();
      }
      const legacy = document.getElementById("end-cue");
      if (legacy) legacy.remove();
    }
    const hint = this.$("target-hint");
    if (hint){
      const needsTarget = this.selected >= 0 && c.hand[this.selected] && cardDef(c.hand[this.selected]).target === "enemy";
      hint.hidden = !needsTarget;
    }
    const log = this.$("combat-log");
    if (log){
      if (teach){
        log.classList.add("is-teach");
        log.innerHTML = this.teachHtml();
      } else {
        log.classList.remove("is-teach");
        if (c.log.length) log.innerHTML = '<span>' + c.log[c.log.length - 1] + '</span>';
      }
    }
  },

  onCardTap(i){
    if (this.busy || !G.combat || G.combat.phase !== "player" || G.combat.ended) return;
    const card = G.combat.hand[i];
    if (!card) return;
    const def = cardDef(card);
    if (def.unplayable){ this.toast("هذه البطاقة لا تُلعب"); return; }
    if (!G.canPlay(card)){
      this.toast("لا توجد طاقة كافية");
      const el = document.querySelector('.hand .card[data-hand="' + i + '"]');
      if (el){
        el.classList.remove("is-denied");
        void el.offsetWidth;
        el.classList.add("is-denied");
        setTimeout(() => el.classList.remove("is-denied"), 340);
      }
      return;
    }
    if (this.selected === i){
      if (def.target === "enemy"){ this.toast("اختر هدفاً"); return; }
      this.playCardAt(i, null);
      return;
    }
    this.selected = i;
    Sfx.play("card");
    this.renderCombat();
  },

  onEnemyTap(uid){
    if (this.selected < 0 || !G.combat) return;
    const card = G.combat.hand[this.selected];
    if (!card) return;
    if (cardDef(card).target !== "enemy") return;
    this.playCardAt(this.selected, uid);
  },

  playCardAt(i, uid){
    const res = G.playCard(i, uid);
    if (!res.ok){ this.toast(res.msg || "تعذر لعب البطاقة"); return; }
    this.clearTeach();
    this.selected = -1;
    Sfx.play("hit");
    this.vibrate(14);
    this.renderCombat();
    this.flushFx();
    this.afterAction();
  },

  flushFx(){
    const c = G.combat;
    if (!c || !c.fx || !c.fx.length) return;
    const items = c.fx.slice();
    c.fx = [];
    requestAnimationFrame(() => {
      items.forEach((f, i) => {
        let el = null;
        if (f.uid === "player") el = document.querySelector(".player-frame");
        else el = document.querySelector('[data-uid="' + f.uid + '"] .enemy-frame');
        if (!el) return;
        const r = el.getBoundingClientRect();
        const div = document.createElement("div");
        div.className = "dmg-float";
        if (f.type === "block"){ div.classList.add("block"); div.textContent = "🛡 " + f.amount; }
        else if (f.type === "heal"){ div.classList.add("heal"); div.textContent = "+" + f.amount; }
        else if (f.type === "blockgain"){ div.classList.add("block"); div.textContent = "+" + f.amount + " 🛡"; }
        else if (f.type === "status"){ return; }
        else if (f.type === "blockbreak"){ Sfx.play("shieldbreak"); return; }
        else if (f.type === "kill"){ Sfx.play("slay"); return; }
        else { div.textContent = "-" + f.amount; div.setAttribute("dir","ltr"); }
        const live = this.$("fx-root").querySelectorAll(".dmg-float").length;
        const isP = f.uid === "player";
        let fxLeft, fxTop;
        if (f.type === "blockbreak"){
          fxLeft = r.left + 2;
          fxTop = r.bottom - 10;
        } else if (isP){
          fxLeft = r.left + r.width / 2 + (live % 2 === 0 ? 24 : -24);
          fxTop = r.top - 2 + (live % 3) * 18;
        } else if (f.type === "block" || f.type === "blockgain" || f.type === "heal"){
          fxLeft = r.left - 14;
          fxTop = r.top + 34 - (live % 3) * 20;
        } else {
          fxLeft = r.right + 10;
          fxTop = r.top + 46 - (live % 3) * 20;
        }
        div.style.left = fxLeft + "px";
        div.style.top = fxTop + "px";
        div.style.animationDelay = (i * 60) + "ms";
        this.$("fx-root").appendChild(div);
        const shown = this.$("fx-root").querySelectorAll(".dmg-float");
        if (shown.length > 3) Array.prototype.slice.call(shown, 0, shown.length - 3).forEach(x => x.remove());
        setTimeout(() => div.remove(), 900 + i * 60);
        if (f.type === "dmg"){
          el.classList.add("hit-flash");
          setTimeout(() => el.classList.remove("hit-flash"), 260);
          if (f.uid === "player"){
            const scr = this.$("screen-combat");
            if (scr){ scr.classList.add("shake"); setTimeout(() => scr.classList.remove("shake"), 300); }
            this.vibrate(18);
          }
        }
      });
    });
  },

  afterAction(){
    const c = G.combat;
    if (!c) return;
    if (G.run && G.run.over){ setTimeout(() => this.renderEnd(G.lastRunSummary), 550); return; }
    if (c.phase === "won"){ this.handleWin(); return; }
    if (c.phase === "lost"){ setTimeout(() => this.renderEnd(G.lastRunSummary), 700); return; }
  },

  endTurn(){
    if (this.busy || !G.combat || G.combat.phase !== "player" || G.combat.ended) return;
    this.clearTeach();
    this.selected = -1;
    G.endTurn();
    Sfx.play("click");
    this.renderCombat();
    this.flushFx();
    if (!G.combat || G.combat.phase !== "enemy") { this.afterAction(); return; }
    this.runEnemyTurn();
  },

  async runEnemyTurn(){
    this.busy = true;
    this.renderCombat();
    const delay = G.settings && G.settings.fast ? 190 : 540;
    const wait = (ms) => new Promise(r => setTimeout(r, ms));
    await wait(delay);
    let guard = 0;
    while (G.combat && G.combat.phase === "enemy" && guard++ < 20){
      const more = G.enemyStep();
      this.renderCombat();
      this.flushFx();
      if (G.run && G.run.over){ this.busy = false; setTimeout(() => this.renderEnd(G.lastRunSummary), 700); return; }
      await wait(delay);
      if (!more) break;
    }
    this.busy = false;
    if (!G.combat) return;
    if (G.combat.phase === "won"){ this.handleWin(); return; }
    if (G.run && G.run.over){ this.renderEnd(G.lastRunSummary); return; }
    G.finishEnemyTurn();
    this.renderCombat();
    this.flushFx();
    this.afterAction();
  },

  handleWin(){
    const c = G.combat;
    if (!c) return;
    this.busy = true;
    Sfx.play("win");
    this.vibrate(30);
    const kind = c.kind;
    setTimeout(() => {
      this.busy = false;
      this.rewards = G.buildRewards(kind);
      this.rewards.boss = kind === "boss";
      this.rewards.act = G.run.act;
      this.renderReward();
    }, 620);
  },

  /* ---------------- المكافآت ---------------- */
  deckProfile(){
    const deck = (G.run && G.run.deck) || [];
    const p = { n: deck.length, attack: 0, skill: 0, power: 0, curse: 0, block: 0, dmg: 0, poison: 0, str: 0, draw: 0, energy: 0, costSum: 0, costN: 0 };
    deck.forEach(card => {
      const d = cardDef(card);
      if (!d) return;
      if (p[d.type] !== undefined) p[d.type]++;
      if (!d.unplayable){ p.costSum += Math.max(0, d.cost || 0); p.costN = (p.costN || 0) + 1; }
      const src = String(d.play || "");
      if (/\.block\(/.test(src)) p.block++;
      if (/\.atk(All)?\(/.test(src)) p.dmg++;
      if (/poison/.test(src)) p.poison++;
      if (/strength|"str"/.test(src)) p.str++;
      if (/\.draw\(/.test(src)) p.draw++;
      if (/\.energy\(/.test(src)) p.energy++;
    });
    p.avgCost = p.costN ? p.costSum / p.costN : 0;
    return p;
  },

  cardFeatures(id){
    const d = CARDS[id];
    if (!d) return null;
    const src = String(d.play || "");
    return {
      id: id, type: d.type, cost: d.cost || 0,
      block: /\.block\(/.test(src),
      dmg: /\.atk(All)?\(/.test(src),
      heal: /\.heal\(/.test(src),
      poison: /poison/.test(src),
      str: /strength|"str"/.test(src),
      draw: /\.draw\(/.test(src),
      energy: /\.energy\(/.test(src)
    };
  },

  /* يرشّح بطاقة واحدة من مكافأة المعركة بناءً على شكل المجموعة الحالية، ويصمت حين لا تكون النصيحة واضحة */
  advisorFor(cards){
    if (!G.run || !G.settings || G.settings.advisor === false) return null;
    const p = this.deckProfile();
    if (!p.n) return null;
    const blockShare = p.block / p.n, atkShare = p.dmg / p.n;
    const scored = cards.map((id, i) => {
      const f = this.cardFeatures(id);
      if (!f || f.type === "curse") return { i: i, score: -99, why: "" };
      const hits = [];
      if (f.block && p.n >= 6 && blockShare < 0.32) hits.push([3, "بطاقات الدرع عندك " + p.block + " من " + p.n + " فقط، وهذه ترفع العدد"]);
      if (f.dmg && atkShare < 0.4) hits.push([2, "هجومك " + p.dmg + " من " + p.n + " بطاقة، وهذه تزيده"]);
      if (p.n <= 10 && f.cost <= 1 && f.type !== "power") hits.push([1, "مجموعتك " + p.n + " بطاقات فقط، وبطاقة رخيصة تُلعَب كل دور"]);
      if (f.poison && p.poison >= 3) hits.push([4, "بنيت " + p.poison + " بطاقات سم، وهذه تضيف إليها"]);
      if (f.str && p.str >= 2) hits.push([3, "عندك " + p.str + " بطاقات قوة، وهذه تكبّرها"]);
      if (f.energy) hits.push([2, "طاقة إضافية تعني دوراً أطول"]);
      if (f.draw && p.n >= 14) hits.push([1, "تسحب أسرع في مجموعة من " + p.n + " بطاقة"]);
      if (f.type === "power" && p.n >= 12) hits.push([1, "قوة تُدفع مرة وتعمل كل دور"]);
      if (f.cost >= 2 && p.avgCost >= 1.5) hits.push([-1, ""]);
      hits.sort((a, b) => b[0] - a[0]);
      const score = hits.reduce((t, h) => t + h[0], 0);
      return { i: i, score: score, why: hits.length ? hits[0][1] : "" };
    });
    const ranked = scored.slice().sort((a, b) => b.score - a.score);
    const best = ranked[0], second = ranked[1];
    if (best && best.score >= 3 && best.why && !(second && second.score >= best.score)){
      return { idx: best.i, name: CARDS[cards[best.i]].name, why: best.why };
    }
    // لا بطاقة تسدّ نقصاً واضحاً: قد يكون التخطّي أنفع من إضافة بطاقة لا تحتاجها
    if (p.n >= 10){
      const covered = cards.every(id => {
        const f = this.cardFeatures(id);
        if (!f || f.type === "curse") return true;
        if (f.type === "power") return p.power >= 2;
        if (f.type === "attack") return atkShare >= 0.4;
        if (f.type === "skill") return (p.skill / p.n) >= 0.4;
        return true;
      });
      if (covered) return { skip: true, why: "لا شيء هنا يسدّ نقصاً واضحاً (درع " + p.block + " من " + p.n + "، هجوم " + p.dmg + " من " + p.n + ") — والتخطّي يبقي المجموعة مركّزة" };
    }
    return null;
  },

  renderReward(){
    const rw = this.rewards;
    const tr = this.$("toast-root");
    if (tr) tr.innerHTML = "";
    if (!rw || !G.run) return;
    this.show("reward");
    const title = this.$("reward-title");
    if (title) title.textContent = rw.boss ? "غنيمة الزعيم" : (rw.kind === "elite" ? "غنيمة النخبة" : "غنيمة المعركة");
    // تطبيق الذهب والأثر والجرعة فوراً
    if (!rw.applied){
      rw.applied = true;
      if (rw.gold) G.gold(rw.gold);
      if (rw.relic) G.gainRelic(rw.relic);
      if (rw.potion) G.gainPotion(rw.potion);
    }
    const body = this.$("reward-body");
    const rows = [];
    rows.push('<div class="reward-gold">🪙 +' + rw.gold + ' ذهب</div>');
    if (rw.relic){
      const r = RELICS[rw.relic];
      rows.push('<div class="reward-row"><div class="relic-item"><div class="relic-icon">' + r.glyph + '</div>' +
        '<div class="relic-name">' + r.name + '</div><div class="price-tag">أثر</div></div></div>' +
        '<p class="reward-note">' + r.desc + '</p>');
    }
    if (rw.potion){
      const p = POTIONS[rw.potion];
      rows.push('<p class="reward-note">🧪 جرعة: ' + p.name + ' — ' + p.desc + '</p>');
    }
    const lowHp = G.run.maxHp > 0 && G.run.hp * 10 < G.run.maxHp * 3;
    if (lowHp) rows.push('<div class="reward-lowhp">⚠️ حياتك منخفضة: ' + G.run.hp + '/' + G.run.maxHp + ' — فكّر في المخيم قبل المعركة الجاية</div>');
    rows.push('<p class="reward-note">اختر بطاقة تنضم إلى مجموعتك</p>');
    const adv = this.advisorFor(rw.cards);
    const ownCount = (id) => (G.run.deck || []).filter(c => c.id === id).length;
    rows.push('<div class="reward-row' + (adv ? " has-advisor" : "") + '">' + rw.cards.map((id, i) => {
      const own = ownCount(id);
      return '<div class="reward-card-wrap' + (adv && adv.idx === i ? " is-advised" : "") + '" data-action="reward-take" data-idx="' + i + '">' +
        (adv && adv.idx === i ? '<span class="advisor-badge">🧭 مرشَّح</span>' : "") +
        (own ? '<span class="own-badge">لديك ' + own + '</span>' : "") +
        this.cardEl({ id: id, up: 0 }, { big: true }) + '</div>';
    }).join("") + '</div>');
    if (rw.rerollNote) rows.push('<p class="reward-note">' + rw.rerollNote + '</p>');
    rows.push(this.hint("reroll"));
    if (adv && adv.skip) rows.push('<div class="advisor-note">🧭 <b>المستشار:</b> ' + adv.why + '.</div>');
    else if (adv) rows.push('<div class="advisor-note">🧭 <b>المستشار:</b> «' + adv.name + '» — ' + adv.why + '.</div>');
    body.innerHTML = rows.join("");
    const scr = this.$("screen-reward");
    const oldCue = scr ? scr.querySelector(".scroll-cue") : null;
    if (oldCue) oldCue.remove();
    if (scr) requestAnimationFrame(() => {
      body.style.paddingBottom = "";
      body.classList.remove("is-faded");
      if (body.scrollHeight <= body.clientHeight + 6) return;
      body.classList.add("is-faded");
      const cue = document.createElement("div");
      cue.className = "scroll-cue";
      cue.textContent = "▾ مرّر لأسفل";
      const bottomEl = this.$("reward-bottom");
      scr.insertBefore(cue, bottomEl || null);
      const hide = () => {
        const atEnd = body.scrollTop + body.clientHeight >= body.scrollHeight - 8;
        cue.style.opacity = (body.scrollTop > 12 || atEnd) ? "0" : "1";
        body.classList.toggle("is-faded", !atEnd);
      };
      body.addEventListener("scroll", hide, { passive: true });
      hide();
    });
    const bottom = this.$("reward-bottom");
    if (bottom){
      const price = G.rerollPrice(rw.kind);
      const canReroll = !rw.rerolled && G.run.gold >= price;
      const rerollBtn = rw.rerolled
        ? '<button class="btn btn-ghost btn-wide" disabled>🎲 أُعيد السحب</button>'
        : '<button class="btn btn-resume btn-wide" data-action="reward-reroll"' + (canReroll ? "" : " disabled") + '>🎲 أعد السحب — ' + price + ' ذهب</button>';
      bottom.innerHTML = rerollBtn + '<button class="btn btn-ghost btn-wide" data-action="reward-skip">تخطّي البطاقة</button>';
    }
  },

  takeRewardCard(idx){
    const rw = this.rewards;
    if (!rw || !rw.cards[idx]) return;
    G.addCardToDeck(rw.cards[idx]);
    Sfx.play("card");
    this.toast("أُضيفت " + CARDS[rw.cards[idx]].name);
    this.finishReward();
  },

  rerollReward(){
    const rw = this.rewards;
    if (!rw) return;
    if (rw.rerolled){ this.toast("أعدت السحب مرة واحدة في هذه المعركة"); return; }
    const price = G.rerollPrice(rw.kind);
    if (G.run.gold < price){ this.toast("الذهب لا يكفي لإعادة السحب"); return; }
    if (!G.rerollRewards(rw)) return;
    Sfx.play("card");
    rw.rerollNote = "🎲 سحب جديد مقابل " + price + " ذهب — بقي معك " + G.run.gold;
    this.renderReward();
  },

  skipReward(){ this.finishReward(); },

  finishReward(){
    const rw = this.rewards;
    this.rewards = null;
    if (!G.run) { this.renderEnd(G.lastRunSummary); return; }
    if (rw && rw.boss){
      this.pendingBossAct = rw.act;
      this.showPactChoice();
      return;
    }
    G.completeNode();
    this.show("map");
  },

  /* ---------------- الكنز ---------------- */
  openTreasure(){
    const run = G.run;
    const relic = G.pickRelic();
    const gold = G.rng.int(35, 60);
    const potion = G.rng.chance(0.7) ? G.randomPotionId() : null;
    if (relic) G.gainRelic(relic);
    G.gold(gold);
    if (potion) G.gainPotion(potion);
    this.rewards = null;
    this.show("map");
    G.completeNode();
    const r = relic ? RELICS[relic] : null;
    this.modal("كنز", this.hint("treasure") + '<div style="text-align:center;font-size:2.6rem">🎁</div>' +
      '<div class="reward-gold">🪙 +' + gold + ' ذهب</div>' +
      (r ? '<div class="relic-item" style="margin:0 auto"><div class="relic-icon">' + r.glyph + '</div><div class="relic-name">' + r.name + '</div></div><p class="reward-note">' + r.desc + '</p>' : "") +
      (potion ? '<p class="reward-note">🧪 ' + POTIONS[potion].name + '</p>' : ""));
  },

  /* ---------------- المتجر ---------------- */
  renderShop(){
    const shop = G.run && G.run.shop;
    if (!shop) return;
    this.show("shop");
    const gold = this.$("shop-gold");
    if (gold) gold.textContent = "🪙 " + G.run.gold + " ذهب";
    const body = this.$("shop-body");
    if (!body) return;
    const cardHtml = shop.cards.map((item, i) => {
      const cls = ["shop-item"];
      if (item.sold) cls.push("is-sold");
      if (G.run.gold < item.price) cls.push("is-poor");
      const need = (!item.sold && G.run.gold < item.price) ? '<div class="price-need">ينقصك ' + (item.price - G.run.gold) + ' ذهباً</div>' : "";
      return '<div class="' + cls.join(" ") + '" data-action="buy-card" data-idx="' + i + '">' +
        this.cardEl({ id: item.id, up: 0 }, {}) +
        '<div class="price-tag' + (item.sold ? " is-sold" : "") + '">🪙 ' + item.price + '</div>' + need + '</div>';
    }).join("");
    const relicHtml = shop.relics.map((item, i) => {
      const r = RELICS[item.id];
      const cls = ["shop-item", "relic-item"];
      if (item.sold) cls.push("is-sold");
      if (G.run.gold < item.price) cls.push("is-poor");
      const needR = (!item.sold && G.run.gold < item.price) ? '<div class="price-need">ينقصك ' + (item.price - G.run.gold) + ' ذهباً</div>' : "";
      return '<div class="' + cls.join(" ") + '" data-action="buy-relic" data-idx="' + i + '">' +
        '<div class="relic-icon">' + r.glyph + '</div><div class="relic-name">' + r.name + '</div>' +
        '<div class="price-tag' + (item.sold ? " is-sold" : "") + '">🪙 ' + item.price + '</div>' + needR + '</div>';
    }).join("");
    const potionHtml = shop.potions.map((item, i) => {
      const p = POTIONS[item.id];
      const cls = ["shop-item", "potion-item"];
      if (item.sold) cls.push("is-sold");
      if (G.run.gold < item.price) cls.push("is-poor");
      const needP = (!item.sold && G.run.gold < item.price) ? '<div class="price-need">ينقصك ' + (item.price - G.run.gold) + ' ذهباً</div>' : "";
      return '<div class="' + cls.join(" ") + '" data-action="buy-potion" data-idx="' + i + '">' +
        '<div class="relic-icon">' + p.glyph + '</div><div class="relic-name">' + p.name + '</div>' +
        '<div class="price-tag' + (item.sold ? " is-sold" : "") + '">🪙 ' + item.price + '</div>' + needP + '</div>';
    }).join("");
    body.innerHTML = this.hint("shop") +
      '<div><div class="shop-section-title"><span>بطاقات</span><span>' + shop.cards.filter(c => !c.sold).length + ' متاحة</span></div><div class="shop-grid">' + cardHtml + '</div></div>' +
      (relicHtml ? '<div><div class="shop-section-title"><span>آثار</span></div><div class="shop-grid">' + relicHtml + '</div></div>' : "") +
      '<div><div class="shop-section-title"><span>جرعات</span></div><div class="shop-grid">' + potionHtml + '</div></div>' +
      '<div><div class="shop-section-title"><span>خدمات</span></div>' +
        '<button class="choice-btn' + (shop.removalUsed || G.run.gold < shop.removalPrice ? " is-locked" : "") + '" data-action="buy-removal">' +
          '<div class="choice-label">احذف بطاقة من مجموعتك' + (shop.removalUsed ? " (استُخدم)" : "") + '</div>' +
          '<div class="choice-hint">🪙 ' + shop.removalPrice + ' ذهب</div>' +
        '</button></div>';
  },

  buyCard(i){ if (G.buyShopCard(i)) { Sfx.play("coin"); this.renderShop(); } },
  buyRelic(i){ if (G.buyShopRelic(i)) { Sfx.play("coin"); this.renderShop(); } },
  buyPotion(i){ if (G.buyShopPotion(i)) { Sfx.play("coin"); this.renderShop(); } },
  buyRemoval(){
    if (!G.buyRemoval()) return;
    Sfx.play("coin");
    G.removeCardPrompt(() => { this.renderShop(); });
  },
  leaveShop(){
    // تحذير قبل الخروج بذهب متبقٍ يمكن صرفه في المتجر
    const run = G.run;
    const left = run ? run.gold : 0;
    const shop = G.shop || (run && run.shop);
    const anythingLeft = !!(shop && ((shop.cards || []).some(c => !c.sold) || (shop.relics || []).some(r => !r.sold) || (shop.potions || []).some(p => !p.sold)));
    if (left >= 60 && anythingLeft && !this._shopLeaveConfirmed){
      this._shopLeaveConfirmed = false;
      this.modal("تخرج من المتجر؟",
        '<p class="reward-note">معك <b>' + left + '</b> ذهباً، وما زال في المتجر ما يمكن شراؤه.</p>' +
        '<div style="display:flex;gap:8px;margin-top:6px">' +
          '<button class="btn btn-ghost" style="flex:1" data-action="close-modal">ابقَ</button>' +
          '<button class="btn btn-primary" style="flex:1" data-action="leave-shop-now">اخرج</button>' +
        '</div>');
      return;
    }
    this._shopLeaveConfirmed = false;
    G.completeNode();
    this.show("map");
  },

  /* ---------------- المخيم ---------------- */
  renderRest(){
    this.show("rest");
    const body = this.$("rest-body");
    if (!body) return;
    const heal = Math.max(8, Math.round(G.run.maxHp * 0.3));
    const hpPct = Math.max(0, Math.min(100, Math.round(G.run.hp / G.run.maxHp * 100)));
    body.innerHTML =
      '<div class="rest-status">' +
        '<div class="rest-stat"><span class="rest-stat-k">❤️ الحياة</span><b>' + G.run.hp + ' / ' + G.run.maxHp + '</b>' +
          '<span class="rest-hp"><i style="width:' + hpPct + '%"></i></span></div>' +
        '<div class="rest-stat"><span class="rest-stat-k">🪙 الذهب</span><b>' + G.run.gold + '</b></div>' +
        '<div class="rest-stat"><span class="rest-stat-k">🃏 المجموعة</span><b>' + G.run.deck.length + '</b></div>' +
      '</div>' +
      this.hint("rest") +
      '<div class="rest-option" data-action="rest-heal">' +
        '<div class="rest-icon">🔥</div><div><div class="rest-title">استرح واستعد</div>' +
        '<div class="rest-desc">استعد ' + heal + ' نقطة حياة (30% من حياتك القصوى)</div></div></div>' +
      '<div class="rest-option' + (G.upgradableIndexes().length ? "" : " is-disabled") + '" data-action="rest-upgrade">' +
        '<div class="rest-icon">🛠️</div><div><div class="rest-title">طوّر بطاقة</div>' +
        '<div class="rest-desc">اجعل بطاقة أقوى بشكل دائم في هذه الرحلة</div></div></div>';
  },

  openRestUpgrade(){
    G.upgradeCardPrompt(() => this.afterRest());
  },

  afterRest(){
    if (!G.run) return;
    G.completeNode();
    this.show("map");
  },

  /* ---------------- الأحداث ---------------- */
  openRandomEvent(){
    const run = G.run;
    run.seenEvents = run.seenEvents || [];
    const actOk = e => (e.act || 1) <= (run.act || 1);
    let pool = EVENTS.filter(e => run.seenEvents.indexOf(e.id) < 0 && actOk(e));
    if (!pool.length){ pool = EVENTS.filter(actOk); run.seenEvents = []; }
    const ev = G.rng.pick(pool);
    run.seenEvents.push(ev.id);
    this.event = ev;
    G.saveRun();
    this.renderEvent();
  },

  renderEvent(){
    const ev = this.event;
    if (!ev) { this.show("map"); return; }
    this.show("event");
    const body = this.$("event-body");
    if (!body) return;
    const gold = G.run ? G.run.gold : 0;
    const scrEv = this.$("screen-event");
    let hudEl = scrEv ? scrEv.querySelector(".event-hud") : null;
    if (scrEv && !hudEl){
      hudEl = document.createElement("div");
      hudEl.className = "event-hud";
      scrEv.insertBefore(hudEl, body);
    }
    if (hudEl) hudEl.innerHTML = '<span class="eh">❤️ ' + (G.run ? G.run.hp + '/' + G.run.maxHp : "") + '</span>' +
      '<span class="eh gold">🪙 ' + (G.run ? G.run.gold : 0) + '</span>';
    body.innerHTML =
      '<div class="event-art">' + ev.glyph + '</div>' +
      '<div class="event-title">' + ev.title + '</div>' +
      '<div class="event-text">' + ev.text + '</div>' +
      this.hint("event") +
      '<div class="event-choices">' + ev.choices.map((ch, i) => {
        const locked = ch.cost && gold < ch.cost;
        return '<button class="choice-btn' + (locked ? " is-locked" : "") + '" data-action="event-choice" data-idx="' + i + '">' +
          '<div class="choice-label">' + ch.label + (locked ? " — ذهب غير كافٍ" : "") + '</div>' +
          '<div class="choice-hint">' + ch.hint + '</div></button>';
      }).join("") + '</div>';
  },

  runSnapshot(){
    const r = G.run;
    if (!r) return null;
    return {
      hp: r.hp, maxHp: r.maxHp, gold: r.gold,
      deck: (r.deck || []).length, relics: (r.relics || []).length,
      potions: (r.potions || []).filter(Boolean).length
    };
  },

  diffSnapshot(before){
    const after = this.runSnapshot();
    if (!before || !after) return [];
    const parts = [];
    const num = (k, label, invert) => {
      const d = after[k] - before[k];
      if (!d) return;
      const sign = d > 0 ? "+" : "−";
      parts.push("<span dir=\"ltr\">" + sign + Math.abs(d) + "</span> " + label);
    };
    num("hp", "حياة");
    num("maxHp", "حياة قصوى");
    num("gold", "ذهب");
    num("deck", "بطاقة");
    num("relics", "أثر");
    num("potions", "جرعة");
    return parts;
  },

  eventChoice(idx){
    const ev = this.event;
    if (!ev || !ev.choices[idx] || !G.run) return;
    const ch = ev.choices[idx];
    if (ch.cost && !G.spendGold(ch.cost)){ this.toast("ذهب غير كافٍ"); return; }
    Sfx.play("click");
    this.event = null;
    const before = this.runSnapshot();
    try { ch.effect(G.run, G); } catch(e){ console.error("event error", e); }
    const parts = this.diffSnapshot(before);
    this.eventResult = { title: ev.title, parts: parts, choice: ch.label };
    setTimeout(() => {
      if (!this.modalOpen) this.afterEvent();
    }, 60);
  },

  afterEvent(){
    if (!G.run) { this.renderEnd(G.lastRunSummary); return; }
    if (G.combat && !G.combat.ended && G.combat.phase === "player"){
      this.show("combat");
      this.renderCombat();
      return;
    }
    G.completeNode();
    this.show("map");
  },

  /* ---------------- الجرعات ---------------- */
  openPotionPicker(slot){
    const run = G.run;
    if (!run) return;
    const id = run.potions[slot];
    if (!id) return;
    const potion = POTIONS[id];
    if (!G.combat || G.combat.phase !== "player"){ this.toast("استخدم الجرعات في القتال فقط"); return; }
    if (potion.target === "enemy"){
      const body = '<p class="reward-note">اختر هدفاً لـ' + potion.name + '</p>' +
        '<div class="menu-list">' + G.aliveEnemies().map(e =>
          '<button class="menu-item" data-action="potion-target" data-uid="' + e.uid + '" data-idx="' + slot + '">' +
          '<span class="mi-icon">' + e.glyph + '</span> ' + e.name + ' (' + e.hp + ')</button>').join("") + '</div>';
      this.modal(potion.name, body);
      const self = this;
      document.querySelectorAll('[data-action="potion-target"]').forEach(btn => {
        btn.onclick = () => {
          const res = G.usePotion(slot, btn.getAttribute("data-uid"));
          self.closeModal();
          if (res.ok){ Sfx.play("heal"); self.renderCombat(); self.flashPotion(slot); self.flushFx(); self.afterAction(); }
        };
      });
      return;
    }
    const res = G.usePotion(slot, null);
    if (res.ok){
      Sfx.play("heal");
      this.renderCombat();
      this.flashPotion(slot);
      this.flushFx();
      this.afterAction();
    } else if (res.msg) this.toast(res.msg);
  },

  flashPotion(slot){
    const el = document.querySelector('.potion-slot[data-idx="' + slot + '"]');
    if (!el) return;
    el.classList.add("is-flash");
    setTimeout(() => el.classList.remove("is-flash"), 480);
  },

  /* ---------------- النهاية ---------------- */
  showEndlessChoice(){
    this.show("end");
    const body = this.$("end-body");
    if (!body) return;
    const run = G.run;
    body.innerHTML =
      '<div class="end-glyph">👑</div>' +
      '<div class="end-title win">أكملت الفصول الثلاثة</div>' +
      '<div class="end-sub">سيد الرمال سقط. لكن الصحراء لا تنتهي — كل دورة تعيد الأعداء أقوى، وأنت أقوى بما جمعته.</div>' +
      '<div class="end-stats">' +
        '<div class="end-stat"><div class="k">النتيجة</div><div class="v">' + fmt(G.computeScore()) + '</div></div>' +
        '<div class="end-stat"><div class="k">القتلات</div><div class="v">' + run.kills + '</div></div>' +
        '<div class="end-stat"><div class="k">الذهب</div><div class="v">' + run.gold + '</div></div>' +
        '<div class="end-stat"><div class="k">البطاقات</div><div class="v">' + run.deck.length + '</div></div>' +
      '</div>' +
      '<div class="end-actions">' +
        '<button class="btn btn-primary btn-wide" data-action="endless-continue">أكمل في الوضع اللانهائي</button>' +
        '<button class="btn btn-ghost btn-wide" data-action="finish-win">أنهِ الرحلة هنا وأثبت انتصارك</button>' +
      '</div>';
    const btn = document.querySelector('[data-action="finish-win"]');
    if (btn) btn.onclick = () => { const s = G.finishRun(true); this.renderEnd(s); };
    Sfx.play("win");
  },

  continueEndless(){
    if (!G.run) return;
    G.finishAct();
    this.toast("بدأت الدورة " + G.run.cycle + " — الأعداء أقوى");
    this.show("map");
  },

  achievementUnlocked(a){
    this.toast("🏆 إنجاز: " + a.name, "relic");
    Sfx.play("upgrade");
    this.vibrate(25);
  },

  showPactChoice(){
    const run = G.run;
    if (!run) return;
    const taken = run.pacts || [];
    const pool = PACTS.filter(p => taken.indexOf(p.id) < 0);
    const picks = [];
    while (picks.length < 3 && pool.length){
      const i = Math.floor(G.rng.next() * pool.length);
      picks.push(pool.splice(i, 1)[0]);
    }
    const html = this.hint("pact") + '<p class="reward-note">الزعيم سقط. اختر عهداً يبقى معك حتى نهاية الرحلة.</p>' +
      '<div class="pact-list">' + picks.map(p =>
        '<button class="pact-card" data-action="pick-pact" data-pact="' + p.id + '">' +
          '<div class="pact-glyph">' + p.glyph + '</div>' +
          '<div class="pact-body"><div class="pact-name">' + p.name + '</div><div class="pact-desc">' + p.desc + '</div></div>' +
        '</button>').join("") + '</div>';
    this.modal("عهد الزعيم", html);
    Sfx.play("upgrade");
  },

  choosePact(id){
    if (!G.run) return;
    G.applyPact(id);
    this.closeModal();
    const pact = PACTS.filter(p => p.id === id)[0];
    if (pact) this.toast("عهد: " + pact.name, "relic");
    Sfx.play("upgrade");
    const act = this.pendingBossAct || 0;
    this.pendingBossAct = 0;
    if (act >= 3 && !G.run.endless){
      this.showEndlessChoice();
      return;
    }
    G.finishAct();
    this.show("map");
    this.toast("الفصل " + G.run.act + ": " + (ACT_NAMES[G.run.act] || ""), "relic");
  },

  endChase(s){
    const win = !!s.win;
    const floor = (typeof s.floor === "number") ? s.floor : 0;
    const left = Math.max(0, 14 - floor);
    let missed = "";
    if (win){
      missed = "خلّصت الفصول الثلاثة. الدورة الجاية بنفس المجموعة وأعداء أقوى — جرّب تهزم زعيمها.";
    } else if (left <= 0){
      missed = "كنت على باب الزعيم: الفصل " + (s.act || 1) + " كان على بعد ضربة واحدة.";
    } else if (left <= 2){
      missed = "كان فاضل " + left + (left === 1 ? " طابق" : " طابقين") + " على <span class=\"nw\">زعيم الفصل " + (s.act || 1) + ".</span>";
    } else {
      missed = "وقفت في الطابق " + (floor + 1) + " من 15 — يعني فاضل " + left + (left <= 10 ? " طوابق" : " طابقًا") + " على <span class=\"nw\">زعيم الفصل " + (s.act || 1) + ".</span>";
    }
    // أقرب إنجاز
    const st = s.stats || {};
    const cand = [
      { n: "جامع الآثار", have: (s.relics || 0), need: 12, unit: "أثر" },
      { n: "مكتبة متنقلة", have: (s.deck || 0), need: 30, unit: "بطاقة" },
      { n: "صيّاد", have: (s.kills || 0), need: 40, unit: "قتلة" },
      { n: "كاسر النخبة", have: (st.elites || 0), need: 5, unit: "نخبة" }
    ].filter(c => c.have > 0 && c.have < c.need);
    cand.sort((a, b) => (b.have / b.need) - (a.have / a.need));
    const near = cand[0];
    const nearLine = near
      ? '<div class="chase-line"><span class="chase-k">قربت من</span> <b>' + near.n + '</b> — ' + near.have + '/' + near.need + ' ' + near.unit + '</div>'
      : (win ? "" : '<div class="chase-line"><span class="chase-k">أول فوز</span> بيفتح إنجاز <b>بطل</b> ويفتح الشخصيات الجديدة.</div>');
    return '<div class="end-chase">' +
      '<div class="chase-line"><span class="chase-k">' + (win ? "اللي جاي" : "اللي فاتك") + '</span> ' + missed + '</div>' +
      nearLine +
      '</div>';
  },

  renderEnd(summary){
    this.show("end");
    const body = this.$("end-body");
    if (!body) return;
    const s = summary || G.lastRunSummary || {};
    const win = !!s.win;
    const hero = HEROES[s.hero] || HEROES.warrior;
    body.innerHTML =
      '<div class="end-glyph">' + (win ? "🏆" : "💀") + '</div>' +
      '<div class="end-title ' + (win ? "win" : "lose") + '">' + (win ? "انتصار" : "سقطت في الرمال") + '</div>' +
      '<div class="end-sub">' + hero.name + ' · ' + (ACT_NAMES[s.act] || "") + ' · طابق ' + (s.floor + 1) +
        (s.endless ? " · دورة " + s.cycle : "") + (s.daily ? " · تحدي اليوم" : "") +
        (s.difficulty && DIFFICULTIES[s.difficulty] && s.difficulty !== "normal" ? " · " + DIFFICULTIES[s.difficulty].name : "") + '</div>' +
      (!win && s.deathBy ? '<div class="end-cause">☠️ قتلك: <b>' + s.deathBy.name + '</b> بضربة قوتها <b>' + s.deathBy.dmg + '</b></div>' : "") +
      this.endChase(s) +
      '<div class="end-stats">' +
        '<div class="end-stat"><div class="k">النتيجة</div><div class="v">' + fmt(s.score || 0) + '</div></div>' +
        '<div class="end-stat"><div class="k">القتلات</div><div class="v">' + (s.kills || 0) + '</div></div>' +
        '<div class="end-stat"><div class="k">أفضل نتيجة</div><div class="v">' + fmt(G.meta.bestScore || 0) + '</div></div>' +
        '<div class="end-stat"><div class="k">مرات الفوز</div><div class="v">' + (G.meta.wins || 0) + '</div></div>' +
      '</div>' +
      (function(){
        const st = s.stats;
        if (!st) return "";
        const box = (k, v) => '<div class="end-stat"><div class="k">' + k + '</div><div class="v">' + v + '</div></div>';
        return '<div class="stats-section-title">تفاصيل الرحلة</div>' +
          '<div class="end-stats">' +
            box("الضرر المُوقع", fmt(st.damageDealt || 0)) +
            box("الضرر المُتلقّى", fmt(st.damageTaken || 0)) +
            box("أعلى ضربة", fmt(st.biggestHit || 0)) +
            box("البطاقات الملعوبة", st.cardsPlayed || 0) +
            box("الأدوار", st.turns || 0) +
            box("الذهب المكتسب", fmt(st.goldEarned || 0)) +
            box("نخبة", st.elites || 0) +
            box("زعماء", st.bosses || 0) +
          '</div>';
      })() +
      '<div class="end-actions">' +
        '<button class="btn btn-primary btn-wide btn-replay" data-action="retry-hero">رحلة جديدة بنفس البطل</button>' +
        '<button class="btn btn-ghost btn-wide" data-action="retry-seed"' + ((s.seedText || s.seed) ? "" : " disabled") + '>نفس البذرة</button>' +
        '<button class="btn btn-ghost btn-wide" data-action="new-run-after">رحلة جديدة (اختيار بطل)</button>' +
        '<button class="btn btn-resume btn-wide" data-action="share-result">شارك نتيجتك</button>' +
        '<button class="btn btn-ghost btn-wide" data-action="copy-seed">انسخ بذرة الرحلة وشاركها</button>' +
        '<button class="btn btn-ghost btn-wide" data-action="go-home">الرئيسية</button>' +
      '</div>';
    Sfx.play(win ? "win" : "lose");
    this.lastSeed = s.seed || "";
  },

  afterRunAgain(){
    this.heroPick = "warrior";
    this.renderHeroSelect();
    this.show("hero");
  },

  retryRun(sameSeed){
    const s = G.lastRunSummary || (G.meta && G.meta.lastRun) || {};
    const heroId = HEROES[s.hero] ? s.hero : (this.heroPick || "warrior");
    const seed = sameSeed ? (s.seedText || s.seed || "") : null;
    if (sameSeed && !seed) return;
    Sfx.play("click");
    G.newRun(heroId, seed || null, { difficulty: s.difficulty });
    this.show("map");
    this.renderMap();
    this.toast(sameSeed ? "🔁 نفس البذرة — نفس الخريطة" : "🔁 رحلة جديدة بنفس البطل");
  },

  shareResult(){
    const s = G.lastRunSummary || (G.meta && G.meta.lastRun) || {};
    const hero = HEROES[s.hero] || HEROES.warrior;
    const diff = DIFFICULTIES[s.difficulty];
    const lines = [
      "حرب البطاقات 🃏",
      hero.name + " · " + (ACT_NAMES[s.act] || "") + (s.endless ? " · دورة " + s.cycle : ""),
      "النتيجة: " + fmt(s.score || 0) + (diff && diff.id !== "normal" ? " · " + diff.name : ""),
      "القتلات: " + (s.kills || 0) + (s.relics ? " · الآثار: " + s.relics : "") +
        (s.stats && s.stats.damageDealt ? " · الضرر: " + fmt(s.stats.damageDealt) : ""),
      (s.win ? "أنهيت الفصول الثلاثة" : "سقطت في الرمال"),
      "العبها: https://mohamedelsayed16399-bit.github.io/harb-el-cards/"
    ];
    const text = lines.join("\n");
    const done = () => this.toast("نُسخت النتيجة — الصقها حيث تريد");
    if (navigator.share){
      navigator.share({ title: "حرب البطاقات", text: text }).catch(() => {
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done).catch(() => this.toast("تعذّر النسخ"));
      });
      return;
    }
    if (navigator.clipboard && navigator.clipboard.writeText){
      navigator.clipboard.writeText(text).then(done).catch(() => this.toast(text));
    } else {
      this.toast(text);
    }
  },

  copySeed(){
    const seed = this.lastSeed || (G.run && G.run.seed) || "";
    const text = "حرب البطاقات — جرّب بذرتي: " + seed;
    const done = () => this.toast("نُسخت البذرة");
    if (navigator.clipboard && navigator.clipboard.writeText){
      navigator.clipboard.writeText(text).then(done).catch(() => this.toast(text));
    } else {
      this.toast(text);
    }
  },

  /* ---------------- الإحصائيات ---------------- */
  renderStats(){
    const m = G.meta;
    const body = this.$("stats-body");
    if (!body) return;
    const heroRows = Object.keys(HEROES).map(id => {
      const h = HEROES[id];
      const st = (m.heroes && m.heroes[id]) || { runs: 0, wins: 0, best: 0 };
      return '<div class="kv"><span class="k">' + h.glyph + " " + h.name + '</span><span>' +
        st.runs + ' رحلة · ' + st.wins + ' فوز · أفضل ' + fmt(st.best || 0) + '</span></div>';
    }).join("");
    const historyRows = (m.history || []).map(h => {
      const hero = HEROES[h.hero] || HEROES.warrior;
      const d = DIFFICULTIES[h.difficulty];
      return '<div class="kv"><span class="k">' + (h.win ? "🏆 " : "💀 ") + hero.glyph + " " + hero.name +
        (d && d.id !== "normal" ? " · " + d.name : "") + '</span><span>' +
        fmt(h.score || 0) + ' · ' + (ACT_NAMES[h.act] || "") + (h.endless ? " · دورة " + h.cycle : "") +
        (h.daily ? " · يومي" : "") + '</span></div>';
    }).join("") || '<p class="reward-note">لم تُكمل رحلة بعد.</p>';
    const dailyRows = Object.keys(m.daily || {}).sort().slice(-5).reverse().map(k =>
      '<div class="kv"><span class="k">' + k + '</span><span>' + fmt(m.daily[k]) + '</span></div>').join("") ||
      '<p class="reward-note">لم تلعب تحدي اليوم بعد.</p>';
    const winRate = (m.runs || 0) ? Math.round(100 * (m.wins || 0) / m.runs) : 0;
    const hist = m.history || [];
    const avgScore = hist.length ? Math.round(hist.reduce((s2, h) => s2 + (h.score || 0), 0) / hist.length) : 0;
    const bestByDiff = {};
    hist.forEach(h => { const d = h.difficulty || "normal"; if (!bestByDiff[d] || (h.score || 0) > bestByDiff[d]) bestByDiff[d] = h.score || 0; });
    const diffRows = ["easy", "normal", "hard"].map(id => {
      const d = DIFFICULTIES[id];
      if (!d) return "";
      return '<div class="kv"><span class="k">' + d.glyph + " " + d.name + '</span><span>' + (bestByDiff[id] ? fmt(bestByDiff[id]) : "—") + '</span></div>';
    }).join("");
    body.innerHTML =
      '<div class="stats-grid">' +
        '<div class="stat-box"><div class="k">الرحلات</div><div class="v">' + (m.runs || 0) + '</div></div>' +
        '<div class="stat-box"><div class="k">مرات الفوز</div><div class="v">' + (m.wins || 0) + '</div></div>' +
        '<div class="stat-box"><div class="k">نسبة الفوز</div><div class="v">' + winRate + '%</div></div>' +
        '<div class="stat-box"><div class="k">متوسط النتيجة</div><div class="v">' + fmt(avgScore) + '</div></div>' +
        '<div class="stat-box"><div class="k">أفضل نتيجة</div><div class="v">' + fmt(m.bestScore || 0) + '</div></div>' +
        '<div class="stat-box"><div class="k">أبعد طابق</div><div class="v">' + (m.bestFloor || 0) + '</div></div>' +
        '<div class="stat-box"><div class="k">إجمالي القتلات</div><div class="v">' + (m.kills || 0) + '</div></div>' +
        '<div class="stat-box"><div class="k">آخر نتيجة</div><div class="v">' + fmt((m.lastRun && m.lastRun.score) || 0) + '</div></div>' +
        '<div class="stat-box"><div class="k">إجمالي الضرر</div><div class="v">' + fmt(m.totalDamage || 0) + '</div></div>' +
        '<div class="stat-box"><div class="k">إجمالي البطاقات</div><div class="v">' + fmt(m.totalCards || 0) + '</div></div>' +
        '<div class="stat-box"><div class="k">إجمالي الأدوار</div><div class="v">' + fmt(m.totalTurns || 0) + '</div></div>' +
        '<div class="stat-box"><div class="k">أعلى ضربة</div><div class="v">' + fmt(m.bestHit || 0) + '</div></div>' +
      '</div>' +
      '<div class="stats-section-title">الإنجازات (' + Object.keys(m.achievements || {}).length + '/' + ACHIEVEMENTS.length + ')</div>' +
      '<div class="ach-grid">' + ACHIEVEMENTS.map(a => {
        const on = !!(m.achievements && m.achievements[a.id]);
        return '<div class="ach' + (on ? " on" : "") + '">' +
          '<div class="ach-glyph">' + (on ? a.glyph : "🔒") + '</div>' +
          '<div class="ach-body"><div class="ach-name">' + a.name + '</div><div class="ach-desc">' + a.desc + '</div></div>' +
        '</div>';
      }).join("") + '</div>' +
      '<div class="stats-section-title">أفضل نتيجة لكل صعوبة</div>' + diffRows +
      '<div class="stats-section-title">حسب المقاتل</div>' + heroRows +
      '<div class="stats-section-title">آخر الرحلات</div>' + historyRows +
      '<div class="stats-section-title">تحدي اليوم</div>' + dailyRows +
      '<button class="btn btn-ghost btn-wide" data-action="open-library" style="margin-top:10px">📚 الموسوعة (' +
        Object.keys(CARDS).length + ' بطاقة · ' + Object.keys(RELICS).length + ' أثراً)</button>' +
      '<button class="btn btn-ghost btn-wide" data-action="open-bestiary" style="margin-top:10px">📖 أرشيف الأعداء (' +
        G.bestiarySeen().length + '/' + Object.keys(ENEMIES).length + ')</button>' +
      '<button class="btn btn-ghost btn-wide" data-action="reset-meta" style="margin-top:10px">مسح الإحصائيات</button>';
  }
});

/* ---------------- الموسوعة: البطاقات والآثار ---------------- */
Object.assign(UI, {
  lib: { tab: "cards", hero: "all", type: "all" },

  openLibrary(tab){
    if (tab) this.lib.tab = tab;
    this.renderLibrary();
    this.show("library");
  },

  libChip(label, active, attrs){
    return '<button class="lib-chip' + (active ? " is-on" : "") + '" ' + attrs + '>' + label + '</button>';
  },

  renderLibrary(){
    const tabsEl = this.$("lib-tabs");
    const filtEl = this.$("lib-filters");
    const bodyEl = this.$("lib-body");
    const countEl = this.$("lib-count");
    if (!bodyEl) return;
    const tab = this.lib.tab === "relics" ? "relics" : "cards";

    if (tabsEl){
      tabsEl.innerHTML =
        this.libChip("🃏 البطاقات (" + Object.keys(CARDS).length + ")", tab === "cards", 'data-action="lib-tab" data-tab="cards"') +
        this.libChip("🏺 الآثار (" + Object.keys(RELICS).length + ")", tab === "relics", 'data-action="lib-tab" data-tab="relics"');
    }

    if (tab === "cards"){
      const heroIds = ["all"].concat(Object.keys(HEROES));
      const typeIds = ["all"].concat(Object.keys(TYPES));
      if (filtEl){
        filtEl.innerHTML =
          '<div class="lib-filter-row">' + heroIds.map(id => {
            const label = id === "all" ? "كل الأبطال" : (HEROES[id].glyph + " " + HEROES[id].name);
            return this.libChip(label, this.lib.hero === id, 'data-action="lib-filter" data-kind="hero" data-val="' + id + '"');
          }).join("") + '</div>' +
          '<div class="lib-filter-row">' + typeIds.map(id => {
            const label = id === "all" ? "كل الأنواع" : (TYPES[id].glyph + " " + TYPES[id].name);
            return this.libChip(label, this.lib.type === id, 'data-action="lib-filter" data-kind="type" data-val="' + id + '"');
          }).join("") + '</div>';
      }
      const ids = Object.keys(CARDS).filter(id => {
        const d = CARDS[id];
        if (this.lib.type !== "all" && d.type !== this.lib.type) return false;
        if (this.lib.hero === "all") return true;
        return !d.hero || d.hero === "any" || d.hero === this.lib.hero;
      }).sort((a, b) => {
        const A = CARDS[a], B = CARDS[b];
        const rank = { attack: 0, skill: 1, power: 2, curse: 3 };
        return ((rank[A.type] ?? 4) - (rank[B.type] ?? 4)) || (A.cost - B.cost) || a.localeCompare(b);
      });
      if (countEl) countEl.textContent = ids.length + " بطاقة" + (this.lib.hero !== "all" || this.lib.type !== "all" ? " بعد التصفية" : " — كل بطاقات اللعبة، والمطوَّرة تظهر تحتها.");
      bodyEl.innerHTML = ids.map(id => {
        const d = CARDS[id];
        const upText = (() => { try { return d.text(1, null); } catch(e){ return ""; } })();
        const baseText = (() => { try { return d.text(0, null); } catch(e){ return ""; } })();
        const cost = d.costUp !== undefined ? d.cost + "→" + d.costUp : String(d.cost);
        const rar = RARITIES[d.rarity] || { name: "", color: "#b9c3d4" };
        const hero = d.hero && d.hero !== "any" && HEROES[d.hero] ? HEROES[d.hero].glyph : "";
        return '<div class="lib-row type-' + d.type + '">' +
          '<div class="lib-cost">' + (d.unplayable ? "✕" : cost) + '</div>' +
          '<div class="lib-main">' +
            '<div class="lib-name">' + (d.glyph ? d.glyph + " " : "") + d.name + (hero ? ' <span class="lib-hero">' + hero + '</span>' : '') + '</div>' +
            '<div class="lib-text">' + baseText + '</div>' +
            (upText && upText !== baseText ? '<div class="lib-up"><span class="lib-up-tag">مطوّرة</span> ' + upText + '</div>' : '') +
          '</div>' +
          '<div class="lib-side"><span class="lib-rar" style="color:' + rar.color + '">' + rar.name + '</span>' +
            '<span class="lib-type">' + (TYPES[d.type] ? TYPES[d.type].glyph + " " + TYPES[d.type].name : "") + '</span></div>' +
        '</div>';
      }).join("");
      return;
    }

    if (filtEl){
      const rarityIds = ["all"].concat(Object.keys(RARITIES).filter(r => Object.keys(RELICS).some(id => RELICS[id].rarity === r)));
      if (this.lib.rarity !== undefined && rarityIds.indexOf(this.lib.rarity) < 0) this.lib.rarity = "all";
      filtEl.innerHTML = '<div class="lib-filter-row">' + rarityIds.map(id => {
        const label = id === "all" ? "كل الندرات" : RARITIES[id].name;
        return this.libChip(label, (this.lib.rarity || "all") === id, 'data-action="lib-filter" data-kind="rarity" data-val="' + id + '"');
      }).join("") + '</div>';
    }
    const rar = this.lib.rarity || "all";
    const rOrder = { basic: 0, common: 1, uncommon: 2, rare: 3, curse: 4 };
    const rids = Object.keys(RELICS).filter(id => rar === "all" || RELICS[id].rarity === rar)
      .sort((a, b) => ((rOrder[RELICS[a].rarity] ?? 9) - (rOrder[RELICS[b].rarity] ?? 9)) || a.localeCompare(b));
    if (countEl) countEl.textContent = rids.length + " أثراً — تُجمع في الرحلات وتغيّر قواعد المعركة.";
    bodyEl.innerHTML = rids.map(id => {
      const r = RELICS[id];
      const rr = RARITIES[r.rarity] || { name: "", color: "#b9c3d4" };
      return '<div class="lib-row relic-row">' +
        '<div class="lib-glyph">' + r.glyph + '</div>' +
        '<div class="lib-main">' +
          '<div class="lib-name">' + r.name + '</div>' +
          '<div class="lib-text">' + r.desc + '</div>' +
        '</div>' +
        '<div class="lib-side"><span class="lib-rar" style="color:' + rr.color + '">' + rr.name + '</span></div>' +
      '</div>';
    }).join("");
  }
});

/* ---------------- أرشيف الأعداء ---------------- */
Object.assign(UI, {
  TIER_NAMES: { normal: "عادي", elite: "نخبة", boss: "زعيم" },

  moveEffectText(it){
    const p = [];
    if (it.dmg) p.push("⚔️ " + it.dmg + (it.times > 1 ? " ×" + it.times : ""));
    if (it.block) p.push("🛡️ " + it.block);
    if (it.allyBlock) p.push("🛡️👥 " + it.allyBlock);
    if (it.str) p.push("💪 " + it.str);
    if (it.dex) p.push("🌀 " + it.dex);
    if (it.heal) p.push("❤️ " + it.heal);
    if (it.summon) p.push("👥");
    if (it.poison) p.push("☠️ " + it.poison);
    if (it.weak) p.push("💧 " + it.weak);
    if (it.vuln) p.push("🎯 " + it.vuln);
    if (it.curse) p.push("📜");
    return p.join("  ");
  },

  renderBestiary(){
    const body = this.$("bestiary-body");
    const countEl = this.$("bestiary-count");
    if (!body) return;
    const seen = {};
    G.bestiarySeen().forEach(id => { seen[id] = true; });
    const all = Object.keys(ENEMIES);
    if (countEl){
      countEl.textContent = "سُجّل " + G.bestiarySeen().length + " من " + all.length + " عدواً — يُسجَّل كل عدو بعد أول مواجهة له.";
    }
    const acts = [1, 2, 3];
    const tierRank = { normal: 0, elite: 1, boss: 2 };
    body.innerHTML = acts.map(act => {
      const ids = all.filter(id => (ENEMIES[id].act || 1) === act)
        .sort((a, b) => (tierRank[ENEMIES[a].tier] - tierRank[ENEMIES[b].tier]) || (ENEMIES[a].hp[0] - ENEMIES[b].hp[0]));
      if (!ids.length) return "";
      const got = ids.filter(id => seen[id]).length;
      const cards = ids.map(id => {
        const d = ENEMIES[id];
        const known = !!seen[id];
        const tier = this.TIER_NAMES[d.tier] || "";
        const moves = known ? Object.keys(d.moves).map(mid => {
          const mv = d.moves[mid];
          return '<div class="bmove"><span class="bmove-name">' + mv.name + '</span>' +
            '<span class="bmove-fx">' + this.moveEffectText(mv) + '</span></div>';
        }).join("") : '';
        return '<div class="bmon' + (known ? "" : " is-locked") + (d.tier === "boss" ? " is-boss" : d.tier === "elite" ? " is-elite" : "") + '">' +
          '<div class="bmon-top">' +
            '<span class="bmon-glyph">' + (known ? d.glyph : "❔") + '</span>' +
            '<span class="bmon-head">' +
              '<span class="bmon-name">' + (known ? d.name : "عدو لم تُقابله") + '</span>' +
              '<span class="bmon-meta">' + (known ? tier + " · ❤️ <bdi dir=\"ltr\">" + d.hp[0] + " - " + d.hp[1] + '</bdi>' : "؟؟؟") + '</span>' +
            '</span>' +
            (known ? '<span class="bmon-seen" title="عدد المواجهات">×' + (G.meta.bestiary[id] || 1) + '</span>' : '') +
          '</div>' +
          (moves ? '<div class="bmon-moves">' + moves + '</div>' : '') +
        '</div>';
      }).join("");
      return '<div class="stats-section-title">الفصل ' + act + ' — ' + (ACT_NAMES[act] || "") +
        ' <span class="bestiary-act-count">' + got + '/' + ids.length + '</span></div>' +
        '<div class="bestiary-grid">' + cards + '</div>';
    }).join("");
  }
});

/* ---------------- اختيار بطاقة من المجموعة ---------------- */
Object.assign(UI, {
  pickCard(opts){
    if (!G.run) return;
    const indexes = opts.deckIndexes || [];
    const upNote = (card) => {
      if (!opts.previewUp) return "";
      const after = cardText({ id: card.id, up: 1 }, G.combat);
      return after ? '<div class="up-preview"><span>بعد التطوير:</span> ' + after + '</div>' : "";
    };
    const body = indexes.length
      ? '<p class="reward-note">' + (opts.title || "") + '</p><div class="deck-grid' + (opts.previewUp ? " pick-grid" : "") + '">' +
        indexes.map(i => '<div data-pick="' + i + '">' + this.cardEl(G.run.deck[i], {}) + upNote(G.run.deck[i]) + '</div>').join("") + '</div>'
      : '<p class="reward-note">لا توجد بطاقات مناسبة.</p>';
    this.modal(opts.title || "اختر بطاقة", body);
    document.querySelectorAll("[data-pick]").forEach(el => {
      el.onclick = () => {
        const idx = parseInt(el.getAttribute("data-pick"), 10);
        this.closeModal();
        try { opts.onPick(idx); } catch(e){ console.error(e); }
        if (this.screen === "event") this.afterEvent();
      };
    });
  }
});
