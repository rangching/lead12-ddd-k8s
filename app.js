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

  /* ---------- 時間：影片長度來自 videos.js，練習時間來自 content.js 的 time ---------- */
  const vmin = n => { const m = String((window.VIDEO_LINKS['u' + L.pad(n)] || {}).duration || '').match(/^(\d+):(\d\d)$/); return m ? Math.round(+m[1] + m[2] / 60) : 0; };
  const hm = m => m < 60 ? `${m} 分鐘` : `${Math.floor(m / 60)} 小時${m % 60 ? ` ${m % 60} 分鐘` : ''}`;
  const vrange = () => { const a = C.episodes.map(e => vmin(e.no)).filter(Boolean), x = Math.min(...a), y = Math.max(...a); return a.length ? `約 ${x === y ? x : `${x}～${y}`} 分鐘的` : ''; };
  function timeHTML(e) {
    const t = e.time || {}, parts = [['影片', vmin(e.no)], ['動手與測試', +t.lab || 0], ['用上', +t.task || 0]].filter(x => x[1]);
    const all = Math.round(parts.reduce((s, x) => s + x[1], 0) / 5) * 5;
    return (e.time ? `<p><strong>估計時間：</strong>約 ${hm(all)}（${parts.map(x => `${x[0]} ${x[1]} 分鐘`).join('、')}），不含第一次安裝與下載。</p>` : '') +
      (e.min ? `<p><strong>時間不夠，最少做到：</strong>${fmt(e.min.replace(/。$/, ''))}。</p>` : '');
  }
  const closing = () => C.closing ? `<section aria-labelledby="h-closing"><h2 id="h-closing">${esc(C.closing.title)}</h2><ol class="steps">${C.closing.items.map(x => `<li>${fmt(x)}</li>`).join('')}</ol></section>` : '';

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
      <p class="lead-p">${esc(C.audience)}的 12 段自學路程。每集先看${vrange()}影片，再動手、測試，最後用在營新案例上。</p></div>
      <div class="next">${step}</div></section>
    ${sheet(s)}
    ${n ? '' : closing()}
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
      <p>練習程式放在 ${ext(`${C.repo}/tree/main/lab`, 'lab 資料夾')}，每集一個，用的都是同一份虛構的收案資料。第 1 集會帶你下載。</p>
      <p>同一個計畫的另外兩個自學網站：${ext('https://rangching.github.io/htsp-it-notes/', '深耕資訊自學站')}、${ext('https://rangching.github.io/htsp-team-relay/', '四個人，一根接力棒')}。</p></section>`;
  }
  function pace(s) {
    const all = C.episodes.reduce((m, e) => m + vmin(e.no) + ((e.time || {}).lab || 0) + ((e.time || {}).task || 0), 0), week = Math.max(10, Math.round(all / s.TOTAL * s.target / 10) * 10);
    return `<div class="pace"><p>每週完成 <span class="stepper"><button type="button" data-pace="-1" data-k="pace-" aria-label="每週少一關"${s.target <= 1 ? ' aria-disabled="true"' : ''}>−</button><b class="num" aria-live="polite">${s.target}</b><button type="button" data-pace="1" data-k="pace+" aria-label="每週多一關"${s.target >= 28 ? ' aria-disabled="true"' : ''}>＋</button></span> 關</p>
      <p class="pen pace-e">${s.left ? `照這個步調，${dateFull(s.eta)}完成` : '12 集都完成了'}</p>
      ${s.left ? `<p class="sub">全部約 ${Math.round(all / 60)} 小時（估計）。每週 ${s.target} 關，平均每週約 ${hm(week)}；「動手」和「用上」較久，可以分次做。</p>` : ''}
      <p class="sub">本週已完成 ${s.week} 關，還剩 ${s.left} 關。漏了一週也沒關係，日期會自己重算。</p></div>`;
  }
  function blocks(s) {
    if (!s.blocks.length && !s.again.length) return '<p class="sub">目前沒有。學到一半卡住時，在那一關按「卡住了」並寫一句原因，就會列在這裡。</p>';
    return '<ul class="blocks">' +
      s.blocks.map(b => `<li><a href="#/ep/${b.ep.no}/checks">第 ${b.ep.no} 集・${b.wave.name}</a><span class="pen">${esc(b.why || '卡住了')}</span></li>`).join('') +
      s.again.map(a => `<li><a href="#/ep/${a.ep.no}/quiz">第 ${a.ep.no} 集・檢核題</a><span>${fmt(a.q)}</span></li>`).join('') + '</ul>';
  }

  /* ---------- 單集 ---------- */
  const ytId = u => { const s = String(u || ''), m = s.match(/(?:youtu\.be\/|[?&]v=|embed\/|shorts\/|live\/)([\w-]{11})/); return m ? m[1] : /^[\w-]{11}$/.test(s) ? s : ''; };
  const mmss = t => { t = Math.round(t); const h = Math.floor(t / 3600), m = Math.floor(t % 3600 / 60); return (h ? h + ':' + L.pad(m) : m) + ':' + L.pad(t % 60); };
  const video = e => { const v = window.VIDEO_LINKS['u' + L.pad(e.no)] || {}, id = ytId(v.youtube); return id ? { ...v, id } : null; };
  function videoHTML(e) {
    const v = video(e);
    if (!v) return '<p class="making"><span class="tag">製作中</span>這一集的影片上架後會放在這裡。可以先看下面的案例，再動手做。</p>';
    const url = t => `https://www.youtube.com/watch?v=${v.id}${t ? '&t=' + Math.round(t) + 's' : ''}`;
    const face = `${trace(e.no, { p: 1, qrs: 1, t: 1, u: 1 })}<span class="play"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l13-7.5z"/></svg>播放影片${v.duration ? `<span class="num">${esc(v.duration)}</span>` : ''}</span>`;
    const player = IS_FILE ? `<a class="player" id="player" href="${url(0)}" target="_blank" rel="noopener">${face}</a>` : `<button type="button" class="player" id="player" data-play="0" data-k="play">${face}</button>`;
    const secs = Array.isArray(v.sections) ? v.sections : [];
    const chap = secs.length ? `<ol class="chap">${secs.map((t, i) => {
      const label = `<time>${mmss(t)}</time>${esc((v.titles && v.titles[i]) || '小節 ' + (i + 1))}`;
      return '<li>' + (IS_FILE ? `<a href="${url(t)}" target="_blank" rel="noopener">${label}</a>` : `<button type="button" data-play="${Math.round(t)}">${label}</button>`) + '</li>';
    }).join('')}</ol>` : '';
    return `${player}<div class="vlinks">${ext(url(0), '在 YouTube 開啟')}${window.SERIES_PLAYLIST ? '　' + ext(window.SERIES_PLAYLIST, '整套播放清單') : ''}</div>
      <p class="sub">看不到影片？院內網路可能擋掉 YouTube。可以先看下面的案例和練習，影片改用手機看。</p>
      <p class="vnote">影片有些台詞會請你打開另一個示範專案，<strong>那個專案不用找，也不用下載</strong>，當例子聽就好。這裡的練習已全部改用營新案例，指令和測試數都以這一頁為準。</p>${chap}`;
  }
  function play(e, t) {
    const v = video(e), box = $('#player');
    const f = document.createElement('iframe');
    f.id = 'player'; f.className = 'player'; f.title = `第 ${e.no} 集影片：${e.title}`;
    f.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen';
    f.allowFullscreen = true; f.referrerPolicy = 'strict-origin-when-cross-origin';
    f.src = `https://www.youtube-nocookie.com/embed/${v.id}?autoplay=1&rel=0&start=${t}`;
    box.replaceWith(f); f.scrollIntoView({ block: 'nearest' }); f.focus({ preventScroll: true });
  }
  // name 是「複製」按鈕的完整名稱，報讀軟體列出按鈕時才分得出來
  const codeBox = (text, title, lang, name) => `<figure class="code"><figcaption>${title ? `<span>${esc(title)}</span>` : '<span></span>'}${lang ? `<span class="lang">${esc(lang)}</span>` : ''}<button type="button" data-copy aria-label="複製${esc(name || title || lang || '程式碼')}">複製</button></figcaption><pre tabindex="0"><code>${esc(text)}</code></pre></figure>`;
  const table = t => `<div class="tw" tabindex="0" role="region" aria-label="${esc(t.title)}"><table><caption>${esc(t.title)}</caption><thead><tr>${t.head.map(h => `<th scope="col">${esc(h)}</th>`).join('')}</tr></thead><tbody>${t.rows.map(r => `<tr>${r.map(c => `<td>${fmt(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;

  function checks(e, s, draw) {
    const d = s.done[e.no], st = s.stuck[e.no], n = s.count(e.no);
    const items = C.waves.map(w => {
      const on = !!d[w.id], bad = st[w.id];
      return `<li class="${on ? 'on' : ''}"><button type="button" class="ck" role="checkbox" aria-checked="${on}" data-wave="${w.id}" data-k="w-${w.id}"><span class="ck-b" aria-hidden="true"></span><span><b>${w.wave}　${w.name}</b><span>${fmt(w.cond.replace(/epNN/g, ep2(e.no)))}</span></span></button>` +
        (on ? `<p class="pen ck-d">${dateTW(d[w.id])}完成</p>` : '') +
        (bad ? `<p class="pen ck-d">卡住：${esc(bad.why || '還沒寫原因')}</p><button type="button" class="txt" data-unstuck="${w.id}" data-k="s-${w.id}" aria-label="解決了，${w.name}這一關">解決了</button>`
          : on ? '' : `<button type="button" class="txt" data-stuck="${w.id}" data-k="s-${w.id}" aria-label="${w.name}這一關卡住了">卡住了</button>`) + '</li>';
    }).join('');
    const nx = C.episodes[e.no];
    const fin = n === 4 ? `<div class="fin"><p class="pen">這一段畫好了。你現在能${esc(e.after.replace(/。$/, ''))}。</p>${nx ? `<a class="btn" href="#/ep/${nx.no}">前往第 ${nx.no} 集</a>` : '<a class="btn" href="#/report">看學習報告</a>'}</div>` : '';
    return `<div class="paper">${trace(e.no, d, draw ? 'draw' : '')}</div><p class="ck-n"><b class="num">${n}</b>／4 關</p><ul class="cks">${items}</ul>${fin}`;
  }
  function quizHTML(e, s, open = new Set()) {
    return e.quiz.map((q, i) => {
      const r = s.quiz[e.no][i], o = open.has(i);
      const two = (q.q.match(/[？?]/g) || []).length > 1, nth = `，第 ${i + 1} 題`;
      return `<li><p class="q">${fmt(q.q)}${r === false ? '<span class="pen">要再看</span>' : r ? '<span class="pen">答對了</span>' : ''}</p>` +
        (o ? `<div class="ans"><p tabindex="-1" id="ans-${i}">${fmt(q.a)}</p>${two ? '<p class="sub">兩個問題都答對，才按「我答對了」。</p>' : ''}<button type="button" class="btn2" data-quiz="${i}" data-ok="1" data-k="q${i}ok" aria-label="我答對了${nth}">我答對了</button><button type="button" class="btn2" data-quiz="${i}" data-ok="0" data-k="q${i}no" aria-label="要再看${nth}">要再看</button></div>`
          : `<button type="button" class="btn2" data-open="${i}" data-k="q${i}open" aria-label="看解答${nth}">看解答</button>`) + '</li>';
    }).join('');
  }
  /* 動手與測試：指令、改哪一行、會看到什麼，都來自 content.js 的 lab，由 tools/check_lab.py 實際執行核對 */
  function labHTML(e) {
    const l = e.lab, id = ep2(e.no), d = l.edit, lang = d.file.split('/').pop(), first = e.no === 1;
    const sh = (text, name, os = '終端機') => codeBox(text, '', os, name + (os === '終端機' ? '' : `，${os}`));
    const start = first ? ['cd ~', `git clone ${C.repo}.git`, 'cp -R lead12-ddd-k8s/lab my-lab', 'cd my-lab', 'uv sync'].join('\n') : 'cd ~/my-lab';
    const test = `uv run pytest ${id} -q`, ok = l.pass - d.fails;
    const tools = `<p>先打開終端機，也就是輸入指令的視窗。Mac 和 Linux 用「終端機」，Windows 用「PowerShell」，不要用「命令提示字元」。確認這兩個工具都有版本號：</p>${sh('git --version\nuv --version', '檢查版本的指令')}
          <details><summary>找不到指令？先安裝 Git 和 uv</summary>
            ${sh('xcode-select --install\ncurl -LsSf https://astral.sh/uv/install.sh | sh', '安裝指令', 'macOS')}
            ${sh('winget install --id Git.Git -e --source winget\nwinget install --id astral-sh.uv -e', '安裝指令', 'Windows PowerShell')}
            <p>裝好後關掉終端機，重開一次。Linux 的 Git 用系統的套件工具安裝，uv 和 macOS 同一行。官方說明：${ext(RES.git.url, esc(RES.git.name))}、${ext(RES.uv.url, esc(RES.uv.name))}。公司電腦不讓你安裝時，把這兩個工具的名稱交給資訊單位協助。</p></details>`;
    const fresh = `<details><summary>改亂了？換一份新的</summary>
            <p>先確認終端機在 <code>my-lab</code> 裡。你改過的 <code>${id}</code> 會移到外面保留，再放回原本的版本。</p>
            ${sh(`mv ${id} ../${id}-old-$(date +%m%d-%H%M%S) && cp -R ../lead12-ddd-k8s/lab/${id} ${id}`, '還原指令', 'macOS／Linux')}
            ${sh(`Move-Item ${id} "../${id}-old-$(Get-Date -Format MMdd-HHmmss)"; if ($?) { Copy-Item -Recurse ../lead12-ddd-k8s/lab/${id} ${id} }`, '還原指令', 'Windows PowerShell')}
            <p>「換你做」寫的程式也會一起移走，要留的部分再自己貼回來。</p></details>`;
    return `<section aria-labelledby="h-code"><h2 id="h-code">動手與測試</h2>
          <p>時間不夠可以分次做。能停的地方有兩個：「跑一次」做完，或改回來、測試全部通過。不要停在弄壞的狀態。</p>${l.pause ? `<p>${fmt(l.pause)}</p>` : ''}
          ${first ? tools + '<p>下載練習程式，複製一份來改，原本那份留著對照。這幾行只要做一次，Windows PowerShell 也適用：</p>' : `<p>打開終端機（Windows 用 PowerShell），回到你的練習資料夾。還沒下載的話，先照<a href="#/ep/1">第 1 集</a>做一次：</p>`}${sh(start, first ? '下載練習程式的指令' : '回到練習資料夾的指令')}
          ${first ? '<p><code>uv sync</code> 跑完沒有出現 <code>error</code> 就完成了。看到 <code>No pyproject.toml found</code>，往上找第一個錯誤，通常是下載失敗。</p>' : ''}
          ${l.prep ? '<h3>先把環境打開</h3>' : ''}${l.note ? `<p class="caution"><strong>注意：</strong>${fmt(l.note)}</p>` : ''}${l.prep ? sh(l.prep, '打開環境的指令') : ''}
          <h3>跑一次</h3>${l.before ? `<p>${fmt(l.before)}</p>` : ''}${sh(l.run, '「跑一次」的指令')}<p>會看到：</p>${codeBox(l.see, '', '輸出', '「跑一次」的輸出')}
          ${l.more ? `<h3>再多看一步</h3><p>${fmt(l.more.text)}</p>${l.more.run ? sh(l.more.run, '「再多看一步」的指令') : ''}${l.more.see ? `<p>會看到：</p>${codeBox(l.more.see, '', '輸出', '「再多看一步」的輸出')}` : ''}` : ''}
          <p>打開這些檔案，找出是哪幾行做到的：${l.read.map(f => ext(`${C.repo}/blob/main/lab/${f}`, `<code>${esc(f)}</code>`)).join('、')}。</p>
          <h3>故意弄壞它</h3><p>上面的連結只供閱讀，要改的是你電腦裡的那一份。用 VS Code 開啟 <code>my-lab</code> 資料夾，從左邊點開檔案，按 Ctrl＋F（Mac 是 ⌘F）貼上下面第一行，就能找到位置。</p>
          <p>${fmt(d.why)}。在 <code>${esc(d.file)}</code> 找到這一段${d.to ? '' : '，刪掉它'}：</p>${codeBox(d.from.replace(/^\n|\n$/g, ''), '', lang, '要找的那一段')}
          ${d.to ? `<p>改成：</p>${codeBox(d.to.replace(/\n$/, ''), '', lang, '改成的那一段')}` : ''}${d.then ? `<p>先存檔，再套用修改：</p>${sh(d.then, '套用修改的指令')}` : ''}
          <p>${d.then ? '套用完成後' : '存檔後'}執行測試。這次的紅字是故意的，先看最後一行，出現 <code>${d.fails} failed${ok ? `, ${ok} passed` : ''}</code> 就對了。${fmt(d.red)}</p>${sh(test, '測試指令')}
          <p>最後一行是 <code>error</code>，或失敗的數量不一樣，多半是縮排不對或貼錯位置，先復原再試一次。</p>
          <h3>改回來，再測一次</h3><p>按 Ctrl＋Z（Mac 是 ⌘Z）復原到修改前，存檔${d.then ? '，重新套用一次' : ''}，再執行同一行測試。檔案已經關掉的話，${d.to ? '把「改成」那一段換回原本那一段' : '把刪掉的那一段貼回原位，縮排要一樣'}。</p>
          <p>看到 <code>${l.pass} passed</code>，就可以勾「測試」。${l.prep || e.no === 11 ? '出現 skipped 表示環境還沒打開，測試沒有真的跑。' : ''}</p>
          ${l.clean ? `<p>練習完可以關掉：</p>${sh(l.clean, '關掉環境的指令')}` : ''}
          ${fresh}</section>`;
  }
  let openQ = new Set();
  function episode(e, s) {
    openQ = new Set();
    const c = e.case, id = ep2(e.no), p = C.parts[e.part - 1];
    const refs = e.refs.map(r => RES[r]).map(r => `<li>${ext(r.url, esc(r.name))}<span class="sub">${esc(r.desc)}</span></li>`).join('');
    const prev = C.episodes[e.no - 2], nx = C.episodes[e.no], r = e.task.ref;
    const ref = r ? `<details><summary>${esc(r.title)}</summary><dl>${r.rows.map(x => `<dt>${fmt(x[0])}</dt><dd>${fmt(x[1])}</dd>`).join('')}</dl></details>` : '';
    return `
    <p class="crumb"><a href="#/">導程圖</a><span aria-hidden="true">／</span>${p.name}　${esc(p.title)}</p>
    <h1 class="ep-h"><span class="num">${e.no}</span>${esc(e.title)}</h1><p class="ep-s">${esc(e.subtitle)}</p>
    <nav class="jump" aria-label="快速前往">${[['checks', '四關'], ['h-quiz', '檢核題'], ['h-code', '動手'], ['h-task', '換你做'], ['note', '筆記']].map(x => `<button type="button" data-jump="${x[0]}">${x[1]}</button>`).join('')}</nav>
    <div class="ep">
      <div class="ep-a">
        <section aria-label="影片" id="video">${videoHTML(e)}</section>
        <section aria-labelledby="h-goal"><h2 id="h-goal">這一集要做到什麼</h2><p>${fmt(e.goal)}</p><p><strong>學完你能：</strong>${fmt(e.after)}</p>${timeHTML(e)}<p>影片會講這些觀念，再加上練習裡要動手的部分：</p>
          <ol class="steps">${e.steps.map(x => `<li>${fmt(x)}</li>`).join('')}</ol>
          <p><strong>做完會有：</strong>${fmt(e.output)}。</p><p><strong>還有力氣可以加練：</strong>${fmt(e.extra)}</p></section>
        <section aria-labelledby="h-case" class="case"><h2 id="h-case">營新案例：${esc(c.title)}</h2>
          <p class="sub">對應職責：${esc(c.duty)}。以下是虛構的教學示意。</p><p>${fmt(c.scene)}</p>
          ${table({ title: '觀念和案例對照', head: ['觀念', '在營新案例裡'], rows: c.map })}
          ${c.table ? table(c.table) : ''}${codeBox(c.code.text, c.code.title, c.code.lang)}
          <p class="point">${fmt(c.point)}</p>${c.caution ? `<p class="caution"><strong>注意：</strong>${fmt(c.caution)}</p>` : ''}</section>
      </div>
      <aside class="ep-side" aria-label="這一集的進度"><div class="side-in"><h2 class="sr">這一集的四關</h2><div id="checks">${checks(e, s)}</div></div></aside>
      <div class="ep-b">
        <section aria-labelledby="h-quiz"><h2 id="h-quiz">自我檢核</h2><p>先用自己的話回答，再看解答。</p><ol class="quiz" id="quiz">${quizHTML(e, s)}</ol></section>
        ${labHTML(e)}
        <section aria-labelledby="h-task"><h2 id="h-task">換你做</h2><p>${fmt(e.task.text)}</p><p>做到這些，就可以勾「用上」：</p><ul>${e.task.done.map(x => `<li>${fmt(x)}</li>`).join('')}</ul>${ref}</section>
        ${nx ? '' : closing()}
        <section><h2><label for="note">我的筆記</label></h2><textarea id="note" rows="5" placeholder="卡在哪裡、怎麼解決、想再查什麼。請不要輸入病人資料。">${esc(L.note(e.no))}</textarea><p class="sub" id="note-s" role="status">自動存在這個瀏覽器，會印在學習報告上</p></section>
        <section aria-labelledby="h-refs"><h2 id="h-refs">本集官方文件</h2><p>這些是查詢用的，不用全部讀完。只看一份的話，先看「${esc(RES[e.refs[0]].name)}」。</p><ul class="refs">${refs}</ul><p><a href="#/docs">看全部文件</a></p></section>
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
    <div class="tw" tabindex="0" role="region" aria-label="各集完成日期，可左右捲動"><table class="rt"><caption>各集完成日期與學會的事</caption><thead><tr><th>集</th><th>主題</th>${C.waves.map(w => `<th class="c">${w.name}</th>`).join('')}<th>現在能做到</th></tr></thead><tbody>${rows}</tbody></table></div>
    ${s.blocks.length ? `<section><h2>還卡住的地方</h2><ul>${s.blocks.map(b => `<li>第 ${b.ep.no} 集・${b.wave.name}：${esc(b.why || '還沒寫原因')}</li>`).join('')}</ul></section>` : ''}
    <section class="noprint" aria-labelledby="h-bk"><h2 id="h-bk">備份與還原</h2>
      <p>進度只存在這台裝置的這個瀏覽器。換電腦或清除瀏覽資料前，先存一份備份。兩台裝置都有進度時，匯入後選「合併」，兩邊都會留下。</p>
      <div class="bk"><button type="button" class="btn2" id="bk-save">下載備份檔</button><button type="button" class="btn2" id="bk-copy">複製備份文字</button><input type="file" id="bk-file" accept=".json,application/json" class="sr"><label class="btn2" for="bk-file">從備份檔匯入</label><button type="button" class="btn2" id="bk-reset">清除全部進度</button></div>
      <label class="nl" for="bk-text">或把備份文字貼在這裡</label><textarea id="bk-text" rows="3"></textarea><button type="button" class="btn2" id="bk-paste">匯入貼上的文字</button>
      <p id="bk-msg" class="pen" role="status"></p>
      <dialog id="bk-ask" aria-labelledby="bk-ask-h" aria-describedby="bk-ask-p"><h2 id="bk-ask-h">這裡已經有進度了</h2><p id="bk-ask-p"></p>
        <ul><li><b>合併</b>：兩邊的紀錄都留下，同一集筆記不同時，兩段都保留。</li><li><b>整份取代</b>：刪掉這裡目前的進度與筆記，只留備份的內容。</li></ul>
        <div class="bk"><button type="button" class="btn" data-ans="merge">合併</button><button type="button" class="btn2" data-ans="replace">整份取代</button><button type="button" class="btn2" data-ans="">取消</button></div></dialog></section>`;
  }
  function bindReport() {
    const msg = t => { $('#bk-msg').textContent = t; };
    const ask = what => new Promise(done => {
      const d = $('#bk-ask'), t = `這份備份有 ${what}。要怎麼匯入？`;
      if (!d.showModal) { done(confirm(`這份備份有 ${what}。要和目前的進度合併嗎？`) ? 'merge' : ''); return; } // 舊瀏覽器只提供合併
      $('#bk-ask-p').textContent = t; d.returnValue = '';
      $$('button', d).forEach(b => { b.onclick = () => d.close(b.dataset.ans); });
      d.onclose = () => done(d.returnValue);
      d.showModal(); $('[data-ans="merge"]', d).focus();
    });
    const FULL = '沒有存進這個瀏覽器，重新整理後會回到匯入前的樣子。請先下載備份檔。';
    const restore = async text => {
      let b; try { b = L.readBackup(text); } catch (e) { msg(e.message); return; }
      const what = `${b.events.length} 筆紀錄、${b.noteCount} 集筆記`;
      const how = L.hasData() ? await ask(what) : 'replace';
      if (!how) { msg('已取消，目前的進度沒有變動。'); return; }
      if (how === 'replace') {
        const before = L.hasData() ? L.exportText() : '';
        L.restore(b); msgAfter((L.storageOK ? `已匯入 ${what}。` : FULL) + (before ? '離開這一頁以前，還可以復原。' : ''));
        if (before) {
          $('#bk-msg').insertAdjacentHTML('afterend', '<button type="button" class="btn2" id="bk-undo">復原匯入前的進度</button>');
          $('#bk-undo').onclick = () => { L.restore(L.readBackup(before)); msgAfter('已復原匯入前的進度。'); };
        }
        return;
      }
      const m = L.merge(b, '備份檔' + (b.savedAt ? '，' + dateTW(b.savedAt) : ''));
      if (!L.storageOK) { msgAfter(FULL); return; }
      msgAfter(m.added || m.notes ? `已合併，新增 ${m.added} 筆紀錄、更新 ${m.notes} 集筆記。${m.both ? `其中 ${m.both} 集兩邊不同，兩段都保留了。` : ''}` : '這份備份的內容這裡都有了，沒有需要新增的。');
    };
    const msgAfter = t => { render(false); const m = $('#bk-msg'); m.tabIndex = -1; m.focus(); setTimeout(() => { m.textContent = t; }, 30); };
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
  const jump = id => { const el = $('#' + id); if (!el) return; if (id !== 'note') el.tabIndex = -1; el.focus({ preventScroll: true }); (id === 'note' ? el.closest('section') : el).scrollIntoView(); };
  function route() {
    const h = location.hash.replace(/^#\/?|\/$/g, ''), m = h.match(/^ep\/(\d+)(?:\/(\w+))?$/);
    if (m && C.episodes[m[1] - 1]) return { v: 'ep', ep: C.episodes[m[1] - 1], sec: { checks: 'checks', quiz: 'h-quiz' }[m[2]] };
    if (h && h !== 'docs' && h !== 'report') { history.replaceState(null, '', '#/'); say('找不到這一頁，已回到導程圖'); }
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
    syncWarn();
    if (move) { scrollTo(0, 0); main.focus({ preventScroll: true }); }
    if (r.sec) jump(r.sec);
  }
  const keepFocus = fn => { const k = document.activeElement && document.activeElement.dataset.k; fn(); if (k) { const el = $(`[data-k="${k}"]`); if (el) el.focus({ preventScroll: true }); } };
  // 卡住表單：重畫時保留打到一半的文字；Esc 或「取消」可以關掉
  function openStuck(w, text = '') {
    const b = $(`[data-stuck="${w}"]`); if (!b) return null;
    const li = b.closest('li'); b.hidden = true;
    li.insertAdjacentHTML('beforeend', `<form class="sf" data-w="${w}"><label>卡在哪裡？<input maxlength="200" data-k="sf-${w}" placeholder="例如 docker compose 起不來"></label><button class="btn2">記下來</button><button type="button" class="txt" data-sfx>取消</button></form>`);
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
  const WARN = $('#storage-warn').textContent;
  function syncWarn() {
    const w = $('#storage-warn'), t = L.storageOK ? '先前存的進度讀不出來，原文已另外保留。有備份檔的話，請到「報告與備份」匯入。' : WARN;
    if (w.textContent !== t) w.textContent = t;
    w.hidden = L.storageOK && !L.broken;
  }
  // 筆記一打字就存，所以別的分頁改過時，直接換成最新內容不會蓋掉這一頁的字
  function syncNote() {
    const n = $('#note'), v = n ? L.note(cur.ep.no) : ''; if (!n || n.value === v) return;
    const a = n.selectionStart, b = n.selectionEnd, end = a === n.value.length; n.value = v;
    if (document.activeElement === n) n.setSelectionRange(end ? v.length : a, end ? v.length : b);
    $('#note-s').textContent = '已換成另一個分頁剛寫的內容';
  }
  L.subscribe(what => {
    syncWarn();
    if (own || !cur) return;
    if (what === 'notes') { syncNote(); return; }
    if (cur.v === 'ep') { redrawChecks(false); redrawQuiz(); } else if (cur.v === 'home') keepFocus(() => render(false));
  });

  main.addEventListener('click', ev => {
    const b = ev.target.closest('button'); if (!b || b.getAttribute('aria-disabled') === 'true') return;
    const d = b.dataset, e = cur.ep;
    if (d.pace) { act(() => L.setPref('target', L.state().target + +d.pace)); keepFocus(() => { $('.pace').outerHTML = pace(L.state()); }); const s = L.state(); say(`每週 ${s.target} 關${s.left ? `，${dateFull(s.eta)}完成` : ''}`); }
    else if (d.play !== undefined) play(e, +d.play);
    else if (d.jump) jump(d.jump);
    else if (d.wave) {
      const on = act(() => L.toggle(e.no, d.wave)), w = C.waves.find(x => x.id === d.wave), n = L.state().count(e.no);
      redrawChecks(on); say(`${on ? '完成' : '取消'}「${w.name}」，這一集 ${n}／4 關`);
    } else if (d.stuck) openStuck(d.stuck).focus();
    else if (d.sfx !== undefined) closeStuck(b.closest('.sf')); else if (d.unstuck) { act(() => L.unstuck(e.no, d.unstuck)); redrawChecks(false); say('已從卡住清單移除'); }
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
  main.addEventListener('keydown', ev => {
    if (ev.key !== 'Escape' || ev.isComposing || ev.keyCode === 229) return; // 注音選字中的 Esc 只取消選字
    const f = ev.target.closest('.sf'); if (f) closeStuck(f);
  });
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
  // 點連結到新的一頁從頂端開始；按「上一頁」回到離開時的位置
  const pos = {}; let fresh = false;
  document.addEventListener('click', ev => {
    const a = ev.target.closest('a[href^="#/"]');
    if (a && !ev.metaKey && !ev.ctrlKey && !ev.shiftKey && a.hash !== location.hash) { pos[location.hash] = scrollY; fresh = true; }
  }, true);
  addEventListener('hashchange', () => { render(); if (!fresh && pos[location.hash]) scrollTo(0, pos[location.hash]); fresh = false; });
  render(false);
})();
