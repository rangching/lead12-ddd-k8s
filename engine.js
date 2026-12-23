/* 十二導程｜進度引擎
   只存「發生過的事」，完成度、節律、步調都用 fold(events) 算出來，和第 5 集同一個想法。
   資料只留在這個瀏覽器（localStorage，鍵名 lead12:v1:*），可以匯出備份。 */
(function () {
  const C = window.COURSE;
  const K = { events: 'lead12:v1:events', notes: 'lead12:v1:notes', prefs: 'lead12:v1:prefs' };
  const WAVES = C.waves.map(w => w.id);
  const TOTAL = C.episodes.length * WAVES.length;
  const DAY = 86400000;

  const mem = { events: [], notes: {}, prefs: {} }, read = {};
  let storageOK = true, broken = false;
  try { localStorage.setItem('lead12:v1:probe', '1'); localStorage.removeItem('lead12:v1:probe'); } catch (e) { storageOK = false; }

  const isObj = v => v && typeof v === 'object' && !Array.isArray(v);
  function load(name) {
    if (!storageOK && read[name]) return mem[name];
    read[name] = true; // 空間滿了只是不能寫，第一次仍要把舊進度讀出來
    try {
      const v = JSON.parse(localStorage.getItem(K[name]) || 'null');
      if (name === 'events' ? Array.isArray(v) : isObj(v)) mem[name] = v;
      else if (v === null) mem[name] = name === 'events' ? [] : {};
      else throw new Error('格式不對');
      if (name === 'events') mem.events = mem.events.map(clean).filter(Boolean); // 壞掉的紀錄略過，畫面才開得起來
    } catch (e) { // 內容壞掉就沿用記憶體裡的；原文另存一份，免得下次存檔時蓋掉
      try {
        const raw = localStorage.getItem(K[name]);
        if (raw) { broken = true; if (!localStorage.getItem(K[name] + ':broken')) localStorage.setItem(K[name] + ':broken', raw); }
      } catch (e2) { /* 連讀都讀不到 */ }
    }
    return mem[name];
  }
  function save(name) {
    read[name] = true;
    if (!storageOK) return;
    try { localStorage.setItem(K[name], JSON.stringify(mem[name])); } catch (e) { storageOK = false; }
  }

  // 匯入時三份一起換：有一份寫不進去，就把原本的放回去，不留下一半新、一半舊
  function saveAll() {
    const names = Object.keys(K);
    names.forEach(n => { read[n] = true; });
    if (!storageOK) return;
    let old = null;
    try {
      old = names.map(n => localStorage.getItem(K[n]));
      names.forEach(n => localStorage.setItem(K[n], JSON.stringify(mem[n])));
    } catch (e) {
      storageOK = false;
      if (!old) return;
      try { names.forEach(n => localStorage.removeItem(K[n])); names.forEach((n, i) => { if (old[i] !== null) localStorage.setItem(K[n], old[i]); }); } catch (e2) { /* 放不回去時，記憶體裡還有一份可以下載 */ }
    }
  }

  const subs = [];
  const emit = what => subs.forEach(f => f(what));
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

  // 誤觸取消後 10 分鐘內勾回來，沿用原本的完成日
  const soon = (a, b) => Date.parse(b) - Date.parse(a) < 600000;

  /* 合併兩份紀錄：同一筆只留一次。
     「取消完成」「解決了」只對那台裝置自己知道的紀錄有效，不會消掉另一台才有的完成日或卡住紀錄。 */
  const keyOf = e => [e.t, e.ep, e.w || e.i, e.at].join('|');
  function mergeEvents(a, b) {
    const inA = new Set(a.map(keyOf)), inB = new Set(b.map(keyOf)), seen = new Set(), drop = new Set(), open = {}, last = {};
    const all = a.concat(b).filter(e => !seen.has(keyOf(e)) && seen.add(keyOf(e))).sort((x, y) => (x.at < y.at ? -1 : x.at > y.at ? 1 : 0));
    for (const ev of all) {
      const undo = ev.t === 'undone' || ev.t === 'unstuck', k = [ev.ep, ev.w, undo ? ev.t.slice(2) : ev.t].join('|');
      if (!undo) {
        const l = last[k], back = ev.t === 'done' && l && soon(l.at, ev.at) ? l.hit : [];
        back.forEach(x => drop.delete(x)); last[k] = null;
        open[k] = (open[k] || []).concat(back, ev);
        continue;
      }
      const mine = [inA, inB].filter(s => s.has(keyOf(ev))), knows = x => mine.some(s => s.has(keyOf(x)));
      const hit = (open[k] || []).filter(knows), rest = (open[k] || []).filter(x => !knows(x));
      if (rest.length) hit.concat(ev).forEach(x => drop.add(x));
      open[k] = rest; last[k] = { at: ev.at, hit };
    }
    return all.filter(e => !drop.has(e));
  }
  // 併到不再變動為止：同一份備份之後再匯入幾次，結果都一樣
  function mergeUntilStable(a, b) {
    const same = (x, y) => x.length === y.length && x.every((e, i) => keyOf(e) === keyOf(y[i]));
    let m = mergeEvents(a, b);
    for (let i = 0; i < 10; i++) { const n = mergeEvents(m, b); if (same(m, n)) break; m = n; }
    return m;
  }
  // 筆記不同時兩段都留，並標明來源；已經整段包含在另一邊的，不重複貼
  function mergeNote(c, v, from) {
    const has = (x, y) => ('\n' + x + '\n').includes('\n' + y + '\n');
    c = c.trim(); v = v.trim();
    if (!v || has(c, v) || c.startsWith(v)) return c;
    if (!c || has(v, c) || v.startsWith(c)) return v; // 接著同一行往下寫，也算包含
    const mine = new Set(c.split('\n').map(x => x.trim())); // 只補上這裡沒有的行
    const add = v.split('\n').filter(x => x.trim() && !mine.has(x.trim()) && !/^【(原有筆記|備份檔[^】]*)】$/.test(x.trim()));
    if (!add.length) return c;
    return (c.startsWith('【原有筆記】') ? c : '【原有筆記】\n' + c) + `\n\n【${from}】\n` + add.join('\n');
  }

  function fold(events, prefs, now) {
    const done = {}, stuck = {}, quiz = {}, off = {}, hid = {}; // hid：被「完成」蓋掉的卡住原因，取消完成時放回來
    const join = (a, b) => { const list = [...new Set([...(a ? a.list : []), ...b.list])]; return { list, why: list.join('；'), at: b.at }; };
    C.episodes.forEach(e => { done[e.no] = {}; stuck[e.no] = {}; quiz[e.no] = {}; });
    for (const ev of events) {
      if (!done[ev.ep]) continue;
      const k = ev.ep + '|' + ev.w, was = done[ev.ep][ev.w];
      if (ev.t === 'done') { if (!was) done[ev.ep][ev.w] = off[k] && soon(off[k].at, ev.at) ? off[k].was : ev.at; if (stuck[ev.ep][ev.w]) hid[k] = join(hid[k], stuck[ev.ep][ev.w]); delete stuck[ev.ep][ev.w]; }
      else if (ev.t === 'undone') { if (was) off[k] = { at: ev.at, was }; delete done[ev.ep][ev.w]; if (hid[k]) stuck[ev.ep][ev.w] = join(hid[k], stuck[ev.ep][ev.w] || { list: [], at: hid[k].at }); delete hid[k]; }
      else if (ev.t === 'stuck') { // 合併後，同一關可能有兩台裝置各記的原因
        const list = (stuck[ev.ep][ev.w] || { list: [] }).list.filter(x => x && x !== ev.why).concat(ev.why || []);
        stuck[ev.ep][ev.w] = { list, why: list.join('；'), at: ev.at };
      }
      else if (ev.t === 'unstuck') { delete stuck[ev.ep][ev.w]; delete hid[k]; }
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
    get broken() { return broken; },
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
      return { events: ev, notes, savedAt: /^\d{4}-\d\d-\d\dT/.test(d.exportedAt) && !isNaN(Date.parse(d.exportedAt)) ? d.exportedAt : null, prefs: isObj(d.prefs) && d.prefs.target ? { target: Number(d.prefs.target) || 4 } : {}, noteCount: n };
    },
    restore(b) { mem.events = b.events; mem.notes = b.notes; mem.prefs = b.prefs; broken = false; saveAll(); emit(); },
    // 和目前的進度合併；from 是筆記來源的說明。回傳新增幾筆紀錄、更新幾集筆記、其中幾集兩段都保留
    merge(b, from) {
      load('events'); load('notes'); load('prefs');
      const had = new Set(mem.events.map(keyOf));
      let notes = 0, both = 0;
      mem.events = mergeUntilStable(mem.events, b.events);
      const added = mem.events.filter(e => !had.has(keyOf(e))).length;
      Object.entries(b.notes).forEach(([n, v]) => {
        const c = typeof mem.notes[n] === 'string' ? mem.notes[n] : '', m = mergeNote(c, v, from);
        if (m.trim() !== c.trim()) { mem.notes[n] = m; notes++; if (m.trim() !== v.trim()) both++; }
      });
      if (!mem.prefs.target) mem.prefs = { ...mem.prefs, ...b.prefs };
      broken = false; saveAll(); emit();
      return { added, notes, both };
    },
    // 用刪除而不是寫入空白：儲存空間滿了也清得掉
    reset() {
      mem.events = []; mem.notes = {}; mem.prefs = {}; broken = false;
      try { Object.values(K).forEach(k => { localStorage.removeItem(k); localStorage.removeItem(k + ':broken'); }); storageOK = true; } catch (e) { storageOK = false; }
      emit();
    },
    subscribe(f) { subs.push(f); },
  };
  // 另一個分頁改了進度，這一頁跟著更新
  window.addEventListener('storage', e => { if (e.key && Object.values(K).includes(e.key)) emit(e.key === K.notes ? 'notes' : ''); });
})();
