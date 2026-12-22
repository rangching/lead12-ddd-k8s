/* 十二導程｜進度引擎
   只存「發生過的事」，完成度、節律、步調都用 fold(events) 算出來，和第 5 集同一個想法。
   資料只留在這個瀏覽器（localStorage，鍵名 lead12:v1:*），可以匯出備份。 */
(function () {
  const C = window.COURSE;
  const K = { events: 'lead12:v1:events', notes: 'lead12:v1:notes', prefs: 'lead12:v1:prefs' };
  const WAVES = C.waves.map(w => w.id);
  const TOTAL = C.episodes.length * WAVES.length;
  const DAY = 86400000;

  const mem = { events: [], notes: {}, prefs: {} };
  let storageOK = true;
  try { localStorage.setItem('lead12:v1:probe', '1'); localStorage.removeItem('lead12:v1:probe'); } catch (e) { storageOK = false; }

  const isObj = v => v && typeof v === 'object' && !Array.isArray(v);
  function load(name) {
    if (!storageOK) return mem[name];
    try {
      const v = JSON.parse(localStorage.getItem(K[name]) || 'null');
      if (name === 'events' ? Array.isArray(v) : isObj(v)) mem[name] = v;
      else if (v === null) mem[name] = name === 'events' ? [] : {};
      if (name === 'events') mem.events = mem.events.map(clean).filter(Boolean); // 壞掉的紀錄略過，畫面才開得起來
    } catch (e) { /* 內容壞掉就沿用記憶體裡的 */ }
    return mem[name];
  }
  function save(name) {
    if (!storageOK) return;
    try { localStorage.setItem(K[name], JSON.stringify(mem[name])); } catch (e) { storageOK = false; }
  }

  const subs = [];
  const emit = () => subs.forEach(f => f());
  const pad = n => String(n).padStart(2, '0');
  const dayKey = d => { const x = new Date(d); return x.getFullYear() + '-' + pad(x.getMonth() + 1) + '-' + pad(x.getDate()); };

  // 只收認得的事件：匯入的檔案可能被改過
  function clean(ev) {
    if (!isObj(ev) || isNaN(Date.parse(ev.at))) return null;
    const ep = Number(ev.ep);
    if (!C.episodes.some(e => e.no === ep)) return null;
    const out = { t: ev.t, ep, at: new Date(ev.at).toISOString() };
    if (ev.t === 'quiz') {
      const i = Number(ev.i);
      if (!Number.isInteger(i) || i < 0 || i >= C.episodes[ep - 1].quiz.length) return null;
      return { ...out, i, ok: !!ev.ok };
    }
    if (!['done', 'undone', 'stuck', 'unstuck'].includes(ev.t) || !WAVES.includes(ev.w)) return null;
    out.w = ev.w;
    if (ev.t === 'stuck') out.why = String(ev.why || '').slice(0, 200);
    return out;
  }

  function fold(events, prefs, now) {
    const done = {}, stuck = {}, quiz = {};
    C.episodes.forEach(e => { done[e.no] = {}; stuck[e.no] = {}; quiz[e.no] = {}; });
    for (const ev of events) {
      if (!done[ev.ep]) continue;
      if (ev.t === 'done') { done[ev.ep][ev.w] = ev.at; delete stuck[ev.ep][ev.w]; }
      else if (ev.t === 'undone') delete done[ev.ep][ev.w];
      else if (ev.t === 'stuck') stuck[ev.ep][ev.w] = { why: ev.why, at: ev.at };
      else if (ev.t === 'unstuck') delete stuck[ev.ep][ev.w];
      else if (ev.t === 'quiz') quiz[ev.ep][ev.i] = ev.ok;
    }
    const count = n => Object.keys(done[n]).length;
    const total = C.episodes.reduce((s, e) => s + count(e.no), 0);
    const full = C.episodes.filter(e => count(e.no) === WAVES.length).map(e => e.no);

    // 下一步：先把開了頭的那一集做完，再往下一集
    const nextEp = C.episodes.find(e => count(e.no) > 0 && count(e.no) < WAVES.length) || C.episodes.find(e => count(e.no) === 0) || null;
    const nextWave = nextEp ? C.waves.find(w => !done[nextEp.no][w.id]) : null;

    // 最近 14 天：每天完成幾關（以目前仍算完成的關卡計）
    const perDay = {};
    C.episodes.forEach(e => Object.values(done[e.no]).forEach(at => { const k = dayKey(at); perDay[k] = (perDay[k] || 0) + 1; }));
    const days = [];
    const base = new Date(now); base.setHours(12, 0, 0, 0);
    for (let i = 13; i >= 0; i--) { const d = new Date(base.getTime() - i * DAY); days.push({ key: dayKey(d), date: d, n: perDay[dayKey(d)] || 0 }); }

    const target = Math.min(28, Math.max(1, Number(prefs.target) || 4));
    const left = TOTAL - total;
    const eta = left ? new Date(base.getTime() + Math.ceil(left / target * 7) * DAY) : null;
    // 本週：從星期一算起
    const mon = new Date(base); mon.setDate(mon.getDate() - (mon.getDay() + 6) % 7); mon.setHours(0, 0, 0, 0);
    let week = 0;
    C.episodes.forEach(e => Object.values(done[e.no]).forEach(at => { if (Date.parse(at) >= mon.getTime()) week++; }));

    const firstAt = events.length ? events.reduce((m, e) => (e.at < m ? e.at : m), events[0].at) : null;
    const blocks = [], again = [];
    C.episodes.forEach(e => {
      C.waves.forEach(w => { if (stuck[e.no][w.id]) blocks.push({ ep: e, wave: w, why: stuck[e.no][w.id].why }); });
      e.quiz.forEach((q, i) => { if (quiz[e.no][i] === false) again.push({ ep: e, i, q: q.q }); });
    });
    return { done, stuck, quiz, count, total, TOTAL, full, nextEp, nextWave, days, activeDays: days.filter(d => d.n).length, target, left, eta, week, firstAt, blocks, again };
  }

  function add(ev) { load('events'); mem.events.push({ ...ev, at: new Date().toISOString() }); save('events'); emit(); }

  window.Lead = {
    get storageOK() { return storageOK; },
    TOTAL, pad, dayKey,
    state: () => fold(load('events'), load('prefs'), Date.now()),
    toggle(ep, w) { const has = !!fold(load('events'), {}, Date.now()).done[ep][w]; add({ t: has ? 'undone' : 'done', ep, w }); return !has; },
    stuck(ep, w, why) { add({ t: 'stuck', ep, w, why: String(why).slice(0, 200) }); },
    unstuck(ep, w) { add({ t: 'unstuck', ep, w }); },
    quiz(ep, i, ok) { add({ t: 'quiz', ep, i, ok }); },
    note: ep => { const v = load('notes')[ep]; return typeof v === 'string' ? v : ''; },
    setNote(ep, text) { load('notes'); mem.notes[ep] = text; save('notes'); },
    pref: k => load('prefs')[k],
    setPref(k, v) { load('prefs'); mem.prefs[k] = v; save('prefs'); emit(); },
    exportText() {
      return JSON.stringify({ app: 'lead12', v: 1, exportedAt: new Date().toISOString(), events: load('events'), notes: load('notes'), prefs: load('prefs') }, null, 1);
    },
    // 有任何紀錄或筆記，還原前就要先問
    hasData: () => load('events').length > 0 || Object.values(load('notes')).some(v => String(v).trim()),
    readBackup(text) {
      let d; try { d = JSON.parse(text); } catch (e) { throw new Error('讀不懂這份內容，請確認貼上的是完整的備份。'); }
      if (!isObj(d) || d.app !== 'lead12' || !Array.isArray(d.events)) throw new Error('這不是「十二導程」的進度備份。');
      const ev = d.events.map(clean).filter(Boolean).sort((a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : 0));
      const notes = {};
      C.episodes.forEach(e => { if (isObj(d.notes) && typeof d.notes[e.no] === 'string') notes[e.no] = d.notes[e.no]; });
      const n = Object.values(notes).filter(v => v.trim()).length;
      if (!ev.length && !n) throw new Error('這份備份沒有可以還原的紀錄或筆記，目前的進度沒有變動。');
      return { events: ev, notes, prefs: isObj(d.prefs) && d.prefs.target ? { target: Number(d.prefs.target) || 4 } : {}, noteCount: n };
    },
    restore(b) { mem.events = b.events; mem.notes = b.notes; mem.prefs = b.prefs; save('events'); save('notes'); save('prefs'); emit(); },
    reset() { mem.events = []; mem.notes = {}; mem.prefs = {}; save('events'); save('notes'); save('prefs'); emit(); },
    subscribe(f) { subs.push(f); },
  };
  // 另一個分頁改了進度，這一頁跟著更新
  window.addEventListener('storage', e => { if (e.key && e.key.startsWith('lead12:v1:') && e.key !== K.notes) emit(); });
})();
