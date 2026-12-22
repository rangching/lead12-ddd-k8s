/* 十二導程｜畫面：#/ 導程圖、#/ep/N 單集、#/docs 文件庫、#/report 報告與備份 */
(function () {
  const C = window.COURSE, L = window.Lead, main = document.getElementById('main');
  const RES = Object.fromEntries(window.RESOURCES.map(r => [r.id, r]));
  const usedIn = {};
  C.episodes.forEach(e => e.refs.forEach(id => (usedIn[id] = usedIn[id] || []).push(e.no)));
  const IS_FILE = location.protocol === 'file:';
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = s => esc(s).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  const ep2 = n => 'ep' + L.pad(n);
  const say = t => { const l = $('#live'); l.textContent = ''; setTimeout(() => { l.textContent = t; }, 30); };
  const dateTW = d => { const x = new Date(d); return `${x.getMonth() + 1} 月 ${x.getDate()} 日`; };
  const dateFull = d => { const x = new Date(d); return `${x.getFullYear()} 年 ${dateTW(x)}`; };
  const ext = (url, label, cls = '') => `<a href="${esc(url)}" target="_blank" rel="noopener"${cls ? ` class="${cls}"` : ''}>${label}</a>`;

  /* ---------- 波形：每一關畫出一個波，沒完成就是平線 ---------- */
  const B = 56, W = 280, H = 84;
  // 每一集的振幅略有不同，像真的導程；只影響外觀
  const amp = n => ({ p: .9 + (n * 7 % 5) * .08, r: .78 + (n * 5 % 7) * .045, s: .6 + (n * 3 % 5) * .2, t: .8 + (n * 11 % 6) * .09 });
  function trace(n, done, cls = '', todo = '') {
    const a = amp(n), y = v => (B - v).toFixed(1);
    const parts = {
      p: [30, 62, `C38 ${B} 40 ${y(9 * a.p)} 46 ${y(9 * a.p)}S54 ${B} 62 ${B}`],
      qrs: [92, 122, `L97 ${y(-5)}L107 ${y(44 * a.r)}L117 ${y(-12 * a.s)}L122 ${B}`],
      t: [148, 200, `C162 ${B} 166 ${y(16 * a.t)} 177 ${y(16 * a.t)}S189 ${B} 200 ${B}`],
      u: [212, 242, `C219 ${B} 221 ${y(7)} 227 ${y(7)}S235 ${B} 242 ${B}`],
    };
    let on = '', off = '', next = '', x = 0;
    const started = C.waves.some(w => done[w.id]);
    C.waves.forEach(w => {
      const [x0, x1, d] = parts[w.id], gap = `M${x} ${B}L${x0} ${B}`;
      if (started) on += gap; else off += gap;
      if (done[w.id]) on += `M${x0} ${B}${d}`; else off += `M${x0} ${B}L${x1} ${B}`;
      if (w.id === todo) next = `<path class="todo" d="M${x0} ${B}${d}"/>`;
      x = x1;
    });
    const tail = `M${x} ${B}L${W} ${B}`;
    if (started) on += tail; else off += tail;
    return `<svg class="trace ${cls}" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><path class="off" d="${off}"/><path class="on" d="${on}"/>${next}</svg>`;
  }
  function rhythm(days) {
    const w = 80, b = 46; let d = `M0 ${b}`;
    days.forEach((x, i) => {
      const o = i * w;
      if (x.n) {
        const k = Math.min(1, .55 + x.n * .12);
        d += `L${o + 14} ${b}Q${o + 20} ${b - 9 * k} ${o + 26} ${b}L${o + 34} ${b}L${o + 37} ${b + 4}L${o + 42} ${b - 38 * k}L${o + 47} ${b + 10 * k}L${o + 50} ${b}L${o + 57} ${b}Q${o + 65} ${b - 15 * k} ${o + 73} ${b}`;
      }
      d += `L${o + w} ${b}`;
    });
    return `<svg class="trace rhythm" viewBox="0 0 ${14 * w} 62" preserveAspectRatio="none" aria-hidden="true"><path class="on" d="${d}"/></svg>`;
  }
  const RING = '<svg class="ring" viewBox="0 0 300 120" preserveAspectRatio="none" aria-hidden="true"><path d="M30 6C120-1 226 0 274 6c25 4 24 32 22 58-2 36-8 48-54 52-78 5-160 4-208-1C4 111 1 90 1 58 1 26 0 8 58 1"/></svg>';

  function sheet(s, linked = true) {
    const cells = C.episodes.map(e => {
      const n = s.count(e.no), next = linked && s.nextEp && s.nextEp.no === e.no;
      const label = `第 ${e.no} 集，${e.title}，完成 ${n} 關，共 4 關${next ? '，下一步在這裡' : ''}`;
      const inner = `<span class="lead-t"><b>${e.no}</b>${esc(e.title)}</span><span class="lead-s">${esc(e.subtitle)}</span>${trace(e.no, s.done[e.no], '', next ? s.nextWave.id : '')}` +
        (next ? RING + `<span class="pen lead-pen">${s.total ? '接著：' + s.nextWave.name : '從這裡開始'}</span>` : '');
      return linked ? `<li><a class="lead${next ? ' is-next' : ''}" href="#/ep/${e.no}" aria-label="${esc(label)}">${inner}</a></li>`
        : `<li><div class="lead" role="img" aria-label="${esc(label)}">${inner}</div></li>`;
    }).join('');
    const d0 = s.days[0].date;
    return `<section class="sheet" aria-label="導程圖">
      <div class="sheet-h"><span>${esc(C.audience)}</span><span>${s.firstAt ? '開始於 ' + dateFull(s.firstAt) : '還沒開始'}</span><span class="num"><b>${s.total}</b>／${s.TOTAL} 關</span></div>
      <ol class="leads">${cells}</ol>
      <div class="strip"><p><b>節律</b>${s.activeDays ? `最近 14 天，有 ${s.activeDays} 天留下進度` : '有進度的日子，這裡會多一次心跳'}</p>${rhythm(s.days)}
      <p class="strip-d"><span>${d0.getMonth() + 1}/${d0.getDate()}</span><span>今天</span></p></div>
    </section>`;
  }

  /* ---------- 首頁 ---------- */
  function home(s) {
    const n = s.nextEp;
    const step = n
      ? `<p class="pen next-l">下一步</p><p class="next-t">第 ${n.no} 集・${s.nextWave.name}<span>${esc(s.nextWave.short)}</span></p><a class="btn" href="#/ep/${n.no}">${s.total ? '繼續' : '開始'}第 ${n.no} 集</a>`
      : '<p class="pen next-l">全部完成</p><p class="next-t">12 段都畫出來了<span>印一份學習報告，留下這段紀錄</span></p><a class="btn" href="#/report">看學習報告</a>';
    const waves = C.waves.map(w => `<li>${trace(3, { [w.id]: 1 }, 'demo')}<h3>${w.wave} 波：${w.name}</h3><p>${fmt(w.cond)}。</p></li>`).join('');
    const rows = C.parts.map(p => `<tbody><tr><th colspan="3" scope="rowgroup">${p.name}　${esc(p.title)}</th></tr>` + p.eps.map(i => {
      const e = C.episodes[i - 1];
      return `<tr><td class="num">${e.no}</td><td><a href="#/ep/${e.no}">${esc(e.case.title)}</a><span class="sub">${esc(e.subtitle)}</span></td><td>${esc(e.case.duty)}</td></tr>`;
    }).join('') + '</tbody>').join('');
    const setup = C.setup.map(x => `<li><h3>第 ${x.from} 集起</h3><p>${x.tools.map(t => ext(RES[t].url, esc(RES[t].name))).join('、')}</p><p>${esc(x.text)}</p></li>`).join('');
    return `
    <section class="hero"><div><h1>從 DDD 到 K8S，<br>每學會一段，就多一次心跳</h1>
      <p class="lead-p">${esc(C.audience)}的 12 段自學路程。每集先看約 15 分鐘的影片，再動手、測試，最後用在營新案例上。</p></div>
      <div class="next">${step}</div></section>
    ${sheet(s)}
    <div class="two">
      <section aria-labelledby="h-pace"><h2 id="h-pace">步調</h2>${pace(s)}</section>
      <section aria-labelledby="h-stuck"><h2 id="h-stuck">卡住與要再看</h2>${blocks(s)}</section>
    </div>
    <section aria-labelledby="h-read"><h2 id="h-read">每集四關，畫出四個波</h2><ol class="waves">${waves}</ol>
      <p class="note">在真的心電圖上，U 波常常看不到。學技術也一樣，「用上」是最容易被略過的一關。</p></section>
    <section aria-labelledby="h-case"><h2 id="h-case">一張收案卡，走完 12 集</h2>
      <p>C-017 是一張虛構的社區三高收案卡。每一集都用它回答一個工作上會遇到的問題，並標出對應的職責。</p>
      <table class="cases"><thead><tr><th>集</th><th>營新案例</th><th>對應職責</th></tr></thead>${rows}</table></section>
    <section aria-labelledby="h-setup"><h2 id="h-setup">開始之前</h2><ol class="setup">${setup}</ol>
      <p>動手做的程式是線上訂餐系統 ${ext(C.repo, 'FoodGo')}，每集都有起點與終點。逐步說明收在 ${ext(C.materials.url, `教材包（${C.materials.size}）`)}的 steps 資料夾。</p>
      <p>同一個計畫的另外兩個自學網站：${ext('https://rangching.github.io/htsp-it-notes/', '深耕資訊自學站')}、${ext('https://rangching.github.io/htsp-team-relay/', '四個人，一根接力棒')}。</p></section>`;
  }
  function pace(s) {
    return `<div class="pace"><p>每週完成 <span class="stepper"><button type="button" data-pace="-1" data-k="pace-" aria-label="每週少一關"${s.target <= 1 ? ' aria-disabled="true"' : ''}>−</button><b class="num" aria-live="polite">${s.target}</b><button type="button" data-pace="1" data-k="pace+" aria-label="每週多一關"${s.target >= 28 ? ' aria-disabled="true"' : ''}>＋</button></span> 關</p>
      <p class="pen pace-e">${s.left ? `照這個步調，${dateFull(s.eta)}完成` : '12 集都完成了'}</p>
      <p class="sub">本週已完成 ${s.week} 關，還剩 ${s.left} 關。漏了一週也沒關係，日期會自己重算。</p></div>`;
  }
  function blocks(s) {
    if (!s.blocks.length && !s.again.length) return '<p class="sub">目前沒有。學到一半卡住時，在那一關按「卡住了」並寫一句原因，就會列在這裡。</p>';
    return '<ul class="blocks">' +
      s.blocks.map(b => `<li><a href="#/ep/${b.ep.no}">第 ${b.ep.no} 集・${b.wave.name}</a><span class="pen">${esc(b.why || '卡住了')}</span></li>`).join('') +
      s.again.map(a => `<li><a href="#/ep/${a.ep.no}">第 ${a.ep.no} 集・檢核題</a><span>${fmt(a.q)}</span></li>`).join('') + '</ul>';
  }

  /* ---------- 單集 ---------- */
  const ytId = u => { const s = String(u || ''), m = s.match(/(?:youtu\.be\/|[?&]v=|embed\/|shorts\/|live\/)([\w-]{11})/); return m ? m[1] : /^[\w-]{11}$/.test(s) ? s : ''; };
  const mmss = t => { t = Math.round(t); const h = Math.floor(t / 3600), m = Math.floor(t % 3600 / 60); return (h ? h + ':' + L.pad(m) : m) + ':' + L.pad(t % 60); };
  let vsrc = null; // 目前選的影片版本
  function videos(e) {
    const own = window.VIDEO_LINKS['u' + L.pad(e.no)] || {}, food = window.FOODGO_VIDEOS[ep2(e.no)];
    const list = [];
    if (ytId(own.youtube)) list.push({ k: 'own', name: '營新案例版', ...own, id: ytId(own.youtube) });
    if (food) list.push({ k: 'food', name: 'FoodGo 通用版', ...food, id: ytId(food.youtube) });
    return list;
  }
  function videoHTML(e) {
    const list = videos(e), hasOwn = list.some(v => v.k === 'own'), v = list.find(x => x.k === vsrc) || list[0];
    const tabs = hasOwn && list.length > 1 ? `<div class="tabs" role="group" aria-label="選擇影片版本">${list.map(x => `<button type="button" data-vsrc="${x.k}" aria-pressed="${x === v}">${x.name}</button>`).join('')}</div>` : '';
    const wait = hasOwn ? '' : `<p class="making"><span class="tag">製作中</span>營新案例版的影片上架後會放在這裡。現在先看 FoodGo 通用版，觀念和步驟相同。</p>`;
    if (!v) return wait;
    const url = t => `https://www.youtube.com/watch?v=${v.id}${t ? '&t=' + Math.round(t) + 's' : ''}`;
    const face = `${trace(e.no, { p: 1, qrs: 1, t: 1, u: 1 })}<span class="play"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l13-7.5z"/></svg>播放${/^\w/.test(v.name) ? ' ' : ''}${v.name}${v.duration ? `<span class="num">${esc(v.duration)}</span>` : ''}</span>`;
    const player = IS_FILE ? `<a class="player" id="player" href="${url(0)}" target="_blank" rel="noopener">${face}</a>` : `<button type="button" class="player" id="player" data-play="0" data-k="play">${face}</button>`;
    const secs = Array.isArray(v.sections) ? v.sections : [];
    const chap = secs.length ? `<ol class="chap">${secs.map((t, i) => {
      const label = `<time>${mmss(t)}</time>${esc((v.titles && v.titles[i]) || '小節 ' + (i + 1))}`;
      return '<li>' + (IS_FILE ? `<a href="${url(t)}" target="_blank" rel="noopener">${label}</a>` : `<button type="button" data-play="${Math.round(t)}">${label}</button>`) + '</li>';
    }).join('')}</ol>` : '';
    return `${wait}${tabs}${player}<div class="vlinks">${ext(url(0), '在 YouTube 開啟')}${v.k === 'own' && window.SERIES_PLAYLIST ? '　' + ext(window.SERIES_PLAYLIST, '整套播放清單') : ''}</div>${chap}`;
  }
  function play(e, t) {
    const list = videos(e), v = list.find(x => x.k === vsrc) || list[0], box = $('#player');
    const f = document.createElement('iframe');
    f.id = 'player'; f.className = 'player'; f.title = `第 ${e.no} 集影片：${e.title}`;
    f.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen';
    f.allowFullscreen = true; f.referrerPolicy = 'strict-origin-when-cross-origin';
    f.src = `https://www.youtube-nocookie.com/embed/${v.id}?autoplay=1&rel=0&start=${t}`;
    box.replaceWith(f); f.scrollIntoView({ block: 'nearest' }); f.focus({ preventScroll: true });
  }
  const codeBox = (text, title, lang) => `<figure class="code"><figcaption>${title ? `<span>${esc(title)}</span>` : '<span></span>'}${lang ? `<span class="lang">${esc(lang)}</span>` : ''}<button type="button" data-copy>複製</button></figcaption><pre tabindex="0"><code>${esc(text)}</code></pre></figure>`;
  const table = t => `<div class="tw"><table><caption>${esc(t.title)}</caption><thead><tr>${t.head.map(h => `<th scope="col">${esc(h)}</th>`).join('')}</tr></thead><tbody>${t.rows.map(r => `<tr>${r.map(c => `<td>${fmt(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;

  function checks(e, s, draw) {
    const d = s.done[e.no], st = s.stuck[e.no], n = s.count(e.no);
    const items = C.waves.map(w => {
      const on = !!d[w.id], bad = st[w.id];
      return `<li class="${on ? 'on' : ''}"><button type="button" class="ck" role="checkbox" aria-checked="${on}" data-wave="${w.id}" data-k="w-${w.id}"><span class="ck-b" aria-hidden="true"></span><span><b>${w.wave}　${w.name}</b><span>${fmt(w.cond.replace(/epNN/g, ep2(e.no)))}</span></span></button>` +
        (on ? `<p class="pen ck-d">${dateTW(d[w.id])}完成</p>`
          : bad ? `<p class="pen ck-d">卡住：${esc(bad.why || '還沒寫原因')}</p><button type="button" class="txt" data-unstuck="${w.id}" data-k="s-${w.id}">解決了</button>`
            : `<button type="button" class="txt" data-stuck="${w.id}" data-k="s-${w.id}" aria-label="${w.name}這一關卡住了">卡住了</button>`) + '</li>';
    }).join('');
    const nx = C.episodes[e.no];
    const fin = n === 4 ? `<div class="fin"><p class="pen">這一段畫好了。你現在能${esc(e.after.replace(/。$/, ''))}。</p>${nx ? `<a class="btn" href="#/ep/${nx.no}">前往第 ${nx.no} 集</a>` : '<a class="btn" href="#/report">看學習報告</a>'}</div>` : '';
    return `<div class="paper">${trace(e.no, d, draw ? 'draw' : '')}</div><p class="ck-n"><b class="num">${n}</b>／4 關</p><ul class="cks">${items}</ul>${fin}`;
  }
  function quizHTML(e, s, open = new Set()) {
    return e.quiz.map((q, i) => {
      const r = s.quiz[e.no][i], o = open.has(i);
      return `<li><p class="q">${fmt(q.q)}${r === false ? '<span class="pen">要再看</span>' : r ? '<span class="pen">答對了</span>' : ''}</p>` +
        (o ? `<div class="ans"><p tabindex="-1" id="ans-${i}">${fmt(q.a)}</p><button type="button" class="btn2" data-quiz="${i}" data-ok="1" data-k="q${i}ok">我答對了</button><button type="button" class="btn2" data-quiz="${i}" data-ok="0" data-k="q${i}no">要再看</button></div>`
          : `<button type="button" class="btn2" data-open="${i}" data-k="q${i}open">看解答</button>`) + '</li>';
    }).join('');
  }
  let openQ = new Set();
  function episode(e, s) {
    openQ = new Set(); vsrc = null;
    const c = e.case, id = ep2(e.no), p = C.parts[e.part - 1];
    const cmds = (e.no === 1 ? [`git clone ${C.repo}.git`, 'cd foodgo', 'git checkout ep01-start'] : ['cd foodgo', 'git stash -u', `git checkout ${id}-start`, 'uv sync']).join('\n');
    const refs = e.refs.map(r => RES[r]).map(r => `<li>${ext(r.url, esc(r.name))}<span class="sub">${esc(r.desc)}</span></li>`).join('');
    const prev = C.episodes[e.no - 2], nx = C.episodes[e.no];
    return `
    <p class="crumb"><a href="#/">導程圖</a><span aria-hidden="true">／</span>${p.name}　${esc(p.title)}</p>
    <h1 class="ep-h"><span class="num">${e.no}</span>${esc(e.title)}</h1><p class="ep-s">${esc(e.subtitle)}</p>
    <div class="ep">
      <div class="ep-a">
        <section aria-label="影片" id="video">${videoHTML(e)}</section>
        <section aria-labelledby="h-goal"><h2 id="h-goal">這一集要做到什麼</h2><p>${fmt(e.goal)}</p>
          <ol class="steps">${e.steps.map(x => `<li>${fmt(x)}</li>`).join('')}</ol>
          <p><strong>做完會有：</strong>${fmt(e.output)}。</p><p><strong>還有力氣可以加練：</strong>${fmt(e.extra)}</p></section>
        <section aria-labelledby="h-case" class="case"><h2 id="h-case">營新案例：${esc(c.title)}</h2>
          <p class="sub">對應職責：${esc(c.duty)}。以下是虛構的教學示意。</p><p>${fmt(c.scene)}</p>
          ${table({ title: '課程和案例對照', head: ['FoodGo 裡', '營新案例裡'], rows: c.map })}
          ${c.table ? table(c.table) : ''}${codeBox(c.code.text, c.code.title, c.code.lang)}
          <p class="point">${fmt(c.point)}</p>${c.caution ? `<p class="caution"><strong>注意：</strong>${fmt(c.caution)}</p>` : ''}
          <h3>換你做</h3><p>${fmt(e.task.text)}</p><p>做到這些，就可以勾「用上」：</p><ul>${e.task.done.map(x => `<li>${fmt(x)}</li>`).join('')}</ul></section>
      </div>
      <aside class="ep-side" aria-label="這一集的進度"><div class="side-in"><div id="checks">${checks(e, s)}</div></div></aside>
      <div class="ep-b">
        <section aria-labelledby="h-quiz"><h2 id="h-quiz">自我檢核</h2><p>先用自己的話回答，再看解答。</p><ol class="quiz" id="quiz">${quizHTML(e, s)}</ol></section>
        <section><h2><label for="note">我的筆記</label></h2><textarea id="note" rows="5" placeholder="卡在哪裡、怎麼解決、想再查什麼。請不要輸入病人資料。">${esc(L.note(e.no))}</textarea><p class="sub" id="note-s" role="status">自動存在這個瀏覽器，會印在學習報告上</p></section>
        <section aria-labelledby="h-code"><h2 id="h-code">範例程式</h2><p>切到這一集的起點，再跟著影片做${e.no === 1 ? '' : '。<code>git stash -u</code> 會先收起上一集的修改；沒有修改時會顯示 No local changes to save，可以忽略'}：</p>${codeBox(cmds, '', '終端機')}
          <p>${e.no === 1 ? '做完後' : '起點的測試會失敗，這是正常的。做完後'}執行 <code>uv run pytest tests/${id} -q</code>，全部通過就完成了。${e.no < 4 ? '' : '出現 skipped 表示整合測試沒跑，請先開 Docker 並啟動本集的服務，再測一次。'}</p>
          <p>卡住時，先用 <code>git stash -u</code> 收起你的修改（<code>-u</code> 會連新增的檔案一起收），再用 <code>git checkout ${id}-end</code> 對照完成版。要接著做，就執行 <code>git checkout ${id}-start</code>，再執行 <code>git stash pop</code>。如果剛才顯示 No local changes to save，就不用執行 <code>git stash pop</code>。</p>
          <ul class="links"><li>${ext(`${C.repo}/tree/${id}-start`, '起點程式')}</li><li>${ext(`${C.repo}/tree/${id}-end`, '完成版程式')}</li><li>${ext(`${C.repo}/compare/${id}-start...${id}-end`, '這一集改了什麼')}</li><li>${ext(C.materials.url, `逐步說明（教材包裡的 ${id}.md）`)}</li></ul></section>
        <section aria-labelledby="h-refs"><h2 id="h-refs">本集官方文件</h2><ul class="refs">${refs}</ul><p><a href="#/docs">看全部文件</a></p></section>
        <nav class="pn" aria-label="上一集與下一集">${prev ? `<a href="#/ep/${prev.no}">上一集：${esc(prev.title)}</a>` : '<span></span>'}${nx ? `<a href="#/ep/${nx.no}">下一集：${esc(nx.title)}</a>` : ''}</nav>
      </div>
    </div>`;
  }

  /* ---------- 文件庫 ---------- */
  const F = { q: '', cat: '', ep: '', open: false };
  function docs() {
    return `<h1 class="ep-h">文件庫</h1><p class="ep-s">課程用到的開源軟體、官方文件，以及醫療資料與法規，共 ${window.RESOURCES.length} 筆。</p>
    <form class="filter" role="search"><label>搜尋<input type="search" id="f-q" value="${esc(F.q)}" placeholder="例如 Kafka、outbox、FHIR"></label>
      <label>類別<select id="f-cat"><option value="">全部</option>${window.RESOURCE_CATS.map(c => `<option value="${c.id}"${F.cat === c.id ? ' selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label>
      <label>集數<select id="f-ep"><option value="">全部</option>${C.episodes.map(e => `<option value="${e.no}"${+F.ep === e.no ? ' selected' : ''}>第 ${e.no} 集　${esc(e.title)}</option>`).join('')}</select></label>
      <label class="cb"><input type="checkbox" id="f-open"${F.open ? ' checked' : ''}>只看開源軟體</label></form>
    <p class="sub" id="f-n" role="status"></p><div id="f-list"></div>
    <p class="note">授權資訊於 2026 年 12 月 23 日查核。要在院內使用非開源軟體前，請再看一次官方條款。</p>`;
  }
  function docsList() {
    const t = F.q.trim().toLowerCase();
    const rows = window.RESOURCES.filter(r => (!F.cat || r.cat === F.cat) && (!F.ep || (usedIn[r.id] || []).includes(+F.ep)) && (!F.open || r.oss === 'open') &&
      (!t || t.split(/\s+/).every(w => (r.name + ' ' + r.desc + ' ' + r.kind + ' ' + r.id + ' ' + r.lic).toLowerCase().includes(w))));
    $('#f-n').textContent = `符合 ${rows.length} 筆`;
    const OSS = { open: '開源', mixed: '部分開源', closed: '非開源' };
    $('#f-list').innerHTML = rows.length ? window.RESOURCE_CATS.map(c => {
      const g = rows.filter(r => r.cat === c.id);
      return g.length ? `<section><h2>${esc(c.name)}</h2><ul class="res">${g.map(r => `<li><div><p class="res-n">${ext(r.url, esc(r.name))}<span class="sub">${esc(r.kind)}${r.lang === '英文' ? '' : '・' + esc(r.lang)}</span></p><p>${esc(r.desc)}</p></div>
        <div class="res-m">${r.oss ? `<p><span class="tag ${r.oss}">${OSS[r.oss]}</span>${r.licUrl ? ext(r.licUrl, esc(r.lic)) : esc(r.lic)}</p>` : ''}${r.repo ? `<p>${ext(r.repo, '原始碼')}</p>` : ''}<p>${usedIn[r.id] ? '用在第 ' + usedIn[r.id].map(n => `<a href="#/ep/${n}">${n}</a>`).join('、') + ' 集' : '延伸閱讀'}</p></div></li>`).join('')}</ul></section>` : '';
    }).join('') : `<p class="empty">找不到符合的文件。換個關鍵字，或把類別和集數改回「全部」。</p>`;
  }

  /* ---------- 報告與備份 ---------- */
  function report(s) {
    const rows = C.episodes.map(e => {
      const d = s.done[e.no], n = s.count(e.no), note = L.note(e.no).trim();
      return `<tr><td class="num">${e.no}</td><td><b>${esc(e.title)}</b><span class="sub">${esc(e.subtitle)}</span></td>` +
        C.waves.map(w => `<td class="num c">${d[w.id] ? (x => `${x.getMonth() + 1}/${x.getDate()}`)(new Date(d[w.id])) : '<span aria-label="未完成">–</span>'}</td>`).join('') +
        `<td>${n === 4 ? esc(e.after) : '<span class="sub">完成四關後顯示</span>'}${note ? `<span class="pen rnote">${esc(note)}</span>` : ''}</td></tr>`;
    }).join('');
    return `<div class="rh"><div><h1 class="ep-h">學習報告</h1><p class="ep-s">${esc(C.courseTitle)}</p></div><button type="button" class="btn noprint" id="print">列印或存成 PDF</button></div>
    <p class="rmeta"><label class="noprint">姓名（可不填，只印在紙上，不會儲存）<input id="r-name" autocomplete="off"></label><span id="r-name-p" class="onlyprint"></span>
      <span>列印日期：${dateFull(Date.now())}</span><span>完成 ${s.total}／${s.TOTAL} 關，${s.full.length}／12 集</span></p>
    ${sheet(s, false)}
    <div class="tw"><table class="rt"><caption>各集完成日期與學會的事</caption><thead><tr><th>集</th><th>主題</th>${C.waves.map(w => `<th class="c">${w.name}</th>`).join('')}<th>現在能做到</th></tr></thead><tbody>${rows}</tbody></table></div>
    ${s.blocks.length ? `<section><h2>還卡住的地方</h2><ul>${s.blocks.map(b => `<li>第 ${b.ep.no} 集・${b.wave.name}：${esc(b.why || '還沒寫原因')}</li>`).join('')}</ul></section>` : ''}
    <section class="noprint" aria-labelledby="h-bk"><h2 id="h-bk">備份與還原</h2>
      <p>進度只存在這台裝置的這個瀏覽器。換電腦或清除瀏覽資料前，先存一份備份。</p>
      <div class="bk"><button type="button" class="btn2" id="bk-save">下載備份檔</button><button type="button" class="btn2" id="bk-copy">複製備份文字</button><input type="file" id="bk-file" accept=".json,application/json" class="sr"><label class="btn2" for="bk-file">從備份檔還原</label><button type="button" class="btn2" id="bk-reset">清除全部進度</button></div>
      <label class="nl" for="bk-text">或把備份文字貼在這裡</label><textarea id="bk-text" rows="3"></textarea><button type="button" class="btn2" id="bk-paste">用貼上的文字還原</button>
      <p id="bk-msg" class="pen" role="status"></p></section>`;
  }
  function bindReport() {
    const msg = t => { $('#bk-msg').textContent = t; };
    const restore = text => {
      let b; try { b = L.readBackup(text); } catch (e) { msg(e.message); return; }
      const what = `${b.events.length} 筆紀錄、${b.noteCount} 集筆記`;
      if (L.hasData() && !confirm(`這份備份有 ${what}。還原後，會取代這個瀏覽器目前的進度與筆記。要繼續嗎？`)) return;
      L.restore(b); msgAfter(`已還原 ${what}。`);
    };
    const msgAfter = t => { render(false); $('#bk-msg').textContent = t; };
    $('#print').onclick = () => print();
    $('#r-name').oninput = e => { $('#r-name-p').textContent = e.target.value.trim() ? '姓名：' + e.target.value.trim() : ''; };
    $('#bk-save').onclick = () => {
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([L.exportText()], { type: 'application/json' }));
      a.download = `十二導程_備份_${L.dayKey(Date.now())}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); msg('已下載備份檔。');
    };
    $('#bk-copy').onclick = async () => {
      const t = L.exportText(); try { await navigator.clipboard.writeText(t); msg('已複製，貼到記事本存起來。'); }
      catch (e) { const b = $('#bk-text'); b.value = t; b.select(); msg('請按 ⌘C 或 Ctrl+C 複製上面選取的文字。'); }
    };
    $('#bk-file').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (f) restore(await f.text()); };
    $('#bk-paste').onclick = () => { const t = $('#bk-text').value.trim(); t ? restore(t) : msg('請先貼上備份文字。'); };
    $('#bk-reset').onclick = () => { if (confirm('要清除全部進度與筆記嗎？清除後無法復原，建議先下載備份檔。')) { L.reset(); msgAfter('已清除全部進度。'); } };
  }

  /* ---------- 路由與互動 ---------- */
  function route() {
    const h = location.hash.replace(/^#\/?/, ''), m = h.match(/^ep\/(\d+)$/);
    if (m && C.episodes[m[1] - 1]) return { v: 'ep', ep: C.episodes[m[1] - 1] };
    return { v: h === 'docs' || h === 'report' ? h : 'home' };
  }
  let cur = null;
  function render(move = true) {
    const r = cur = route(), s = L.state();
    main.className = 'v-' + r.v;
    main.innerHTML = r.v === 'ep' ? episode(r.ep, s) : r.v === 'docs' ? docs() : r.v === 'report' ? report(s) : home(s);
    if (r.v === 'docs') docsList();
    if (r.v === 'report') bindReport();
    document.title = (r.v === 'ep' ? `第 ${r.ep.no} 集 ${r.ep.title}｜` : r.v === 'docs' ? '文件庫｜' : r.v === 'report' ? '學習報告｜' : '') + '十二導程' + (r.v === 'home' ? '｜從 DDD 到 K8S 自學網' : '');
    $$('[data-nav]').forEach(a => { a.dataset.nav === (r.v === 'ep' ? 'home' : r.v) ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); });
    $('#storage-warn').hidden = L.storageOK;
    if (move) { scrollTo(0, 0); main.focus({ preventScroll: true }); }
  }
  const keepFocus = fn => { const k = document.activeElement && document.activeElement.dataset.k; fn(); if (k) { const el = $(`[data-k="${k}"]`); if (el) el.focus({ preventScroll: true }); } };
  // 卡住表單：重畫時保留打到一半的文字；Esc 或「取消」可以關掉
  function openStuck(w, text = '') {
    const b = $(`[data-stuck="${w}"]`); if (!b) return null;
    const li = b.closest('li'); b.hidden = true;
    li.insertAdjacentHTML('beforeend', `<form class="sf" data-w="${w}"><label>卡在哪裡？<input maxlength="200" data-k="sf" placeholder="例如 docker compose 起不來"></label><button class="btn2">記下來</button><button type="button" class="txt" data-sfx>取消</button></form>`);
    const i = $('input', li); i.value = text; return i;
  }
  function closeStuck(f) { const b = $(`[data-stuck="${f.dataset.w}"]`); f.remove(); if (b) { b.hidden = false; b.focus({ preventScroll: true }); } }
  const redrawChecks = draw => keepFocus(() => {
    const open = $$('.sf').map(f => [f.dataset.w, $('input', f).value]);
    $('#checks').innerHTML = checks(cur.ep, L.state(), draw); open.forEach(x => openStuck(...x));
  });
  const redrawQuiz = () => keepFocus(() => { $('#quiz').innerHTML = quizHTML(cur.ep, L.state(), openQ); });

  let own = false; // 自己觸發的更新由各動作重畫，這裡只處理其他分頁的變更
  const act = fn => { own = true; try { return fn(); } finally { own = false; } };
  const syncWarn = () => { $('#storage-warn').hidden = L.storageOK; };
  L.subscribe(() => {
    syncWarn();
    if (own || !cur) return;
    if (cur.v === 'ep') { redrawChecks(false); redrawQuiz(); } else if (cur.v === 'home') keepFocus(() => render(false));
  });

  main.addEventListener('click', ev => {
    const b = ev.target.closest('button'); if (!b || b.getAttribute('aria-disabled') === 'true') return;
    const d = b.dataset, e = cur.ep;
    if (d.pace) { act(() => L.setPref('target', L.state().target + +d.pace)); keepFocus(() => { $('.pace').outerHTML = pace(L.state()); }); }
    else if (d.play !== undefined) play(e, +d.play);
    else if (d.vsrc) { vsrc = d.vsrc; $('#video').innerHTML = videoHTML(e); $(`[data-vsrc="${vsrc}"]`).focus(); }
    else if (d.wave) {
      const on = act(() => L.toggle(e.no, d.wave)), w = C.waves.find(x => x.id === d.wave), n = L.state().count(e.no);
      redrawChecks(on); say(`${on ? '完成' : '取消'}「${w.name}」，這一集 ${n}／4 關`);
    } else if (d.stuck) {
      const f = $('.sf'); if (f) closeStuck(f);
      openStuck(d.stuck).focus();
    } else if (d.sfx !== undefined) closeStuck(b.closest('.sf')); else if (d.unstuck) { act(() => L.unstuck(e.no, d.unstuck)); redrawChecks(false); say('已從卡住清單移除'); }
    else if (d.open) { openQ.add(+d.open); redrawQuiz(); $('#ans-' + d.open).focus({ preventScroll: true }); }
    else if (d.quiz) { act(() => L.quiz(e.no, +d.quiz, d.ok === '1')); redrawQuiz(); say(d.ok === '1' ? '已記為答對' : '已加入要再看的清單'); }
    else if (d.copy !== undefined) {
      const t = $('code', b.closest('.code')).textContent, done = m => { b.textContent = m; setTimeout(() => { b.textContent = '複製'; }, 1600); };
      (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => { done('已複製'); say('已複製'); }, () => {
        const r = document.createRange(); r.selectNodeContents($('code', b.closest('.code'))); const g = getSelection(); g.removeAllRanges(); g.addRange(r); done('已選取，請按複製鍵');
      });
    }
  });
  main.addEventListener('submit', ev => {
    ev.preventDefault();
    const f = ev.target.closest('.sf'); if (!f) return;
    const why = $('input', f).value.trim(); f.remove();
    act(() => L.stuck(cur.ep.no, f.dataset.w, why)); redrawChecks(false);
    const el = $(`[data-k="s-${f.dataset.w}"]`); if (el) el.focus({ preventScroll: true }); say('已加入卡住清單');
  });
  main.addEventListener('keydown', ev => { const f = ev.key === 'Escape' && ev.target.closest('.sf'); if (f) closeStuck(f); });
  let nt;
  main.addEventListener('input', ev => {
    const t = ev.target;
    if (t.id === 'note') { L.setNote(cur.ep.no, t.value); syncWarn(); clearTimeout(nt); nt = setTimeout(() => { const n = $('#note-s'); if (n) n.textContent = L.storageOK ? '已儲存' : '沒有存起來，請先複製備份'; }, 400); }
    else if (t.id === 'f-q') { F.q = t.value; docsList(); }
    else if (t.id === 'f-cat') { F.cat = t.value; docsList(); }
    else if (t.id === 'f-ep') { F.ep = t.value; docsList(); }
    else if (t.id === 'f-open') { F.open = t.checked; docsList(); }
  });
  $('.skip').addEventListener('click', ev => { ev.preventDefault(); main.focus(); });
  addEventListener('hashchange', () => render());
  render(false);
})();
