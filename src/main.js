// Adrian Aprofirei, portfolio.
// A port of the design's behaviour (Main.dc.html, class Component: typewriter, live terminal, nav)
// plus the polish from its handoff note. Plain JS, no dependencies. The page works without it.
(() => {
  'use strict';

  const root = document.documentElement;
  const matches = (query) => window.matchMedia(query).matches;
  const reduce = matches('(prefers-reduced-motion: reduce)');
  const saveData = Boolean(navigator.connection && navigator.connection.saveData);
  const finePointer = matches('(hover: hover) and (pointer: fine)');
  const supports = (rule) => Boolean(window.CSS && CSS.supports && CSS.supports(rule));
  const hasIO = 'IntersectionObserver' in window;
  // Edits the text node in place when there is one: cheaper than replacing it on every tick.
  const setText = (el, text) => {
    const node = el.firstChild;
    if (node && node.nodeType === 3 && !node.nextSibling) { if (node.data !== text) node.data = text; }
    else if (el.textContent !== text) el.textContent = text;
  };

  /* ---------- Nav: the mobile menu, and the header hides while scrolling down past 600 px ---------- */
  const header = document.querySelector('.site-header');
  const toggle = header.querySelector('.nav-toggle');
  const menu = document.getElementById('nav-menu');
  let menuOpen = false;
  let navHidden = false;
  let lastY = 0; // read on the first scroll: reading it here would force a layout during load

  const setNavHidden = (hidden) => {
    if (hidden === navHidden) return;
    navHidden = hidden;
    header.classList.toggle('is-hidden', hidden);
  };
  const setMenu = (open) => {
    menuOpen = open;
    menu.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    if (open) setNavHidden(false);
  };

  toggle.addEventListener('click', () => setMenu(!menuOpen));
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && menuOpen) { setMenu(false); toggle.focus(); }
  });
  const desktop = window.matchMedia('(min-width: 981px)');
  if (desktop.addEventListener) desktop.addEventListener('change', (e) => { if (e.matches) setMenu(false); });

  window.addEventListener('scroll', () => {
    const y = window.scrollY || 0;
    const down = y > lastY + 4;
    const up = y < lastY - 4;
    if (y < 600 || up) setNavHidden(false);
    else if (down && !navHidden && !menuOpen) setNavHidden(true);
    if (down || up) lastY = y;
  }, { passive: true });
  // A keyboard user tabbing into the hidden header brings it back.
  header.addEventListener('focusin', () => setNavHidden(false));

  /* ---------- Hero typewriter and live terminal: one 55 ms tick, as in the design ---------- */
  const ROLES = ['AI Engineer', 'Full-Stack Developer', 'Automation Engineer', 'GenAI Builder', 'SaaS Developer'];
  const SC = [
    { path: '~/reel-studio — batch', cmd: 'reels batch --pairs 40 --model veo-3.1', badge: 'production', foot: 'Vertex AI · used daily',
      rows: [['✓', 'queue', '40 pairs · round-robin'], ['→', 'generate', 'Veo 3.1 · Vertex AI'], ['✓', 'transcribe', 'Whisper · word timings'], ['✓', 'captions', 'style: karaoke'], ['✓', 'export', 'batch.zip · ZIP64']] },
    { path: '~/zentrim — clip-engine', cmd: 'zentrim clip podcast_ep42.mp4 --n 8', badge: 'live', foot: 'FastAPI + Redis · 177 tests',
      rows: [['✓', 'transcribe', '58 min · word timings'], ['✓', 'score', 'Claude · 412 moments → top 8'], ['✓', 'reframe', '9:16 · face tracking'], ['→', 'render', 'captions + campaign tags'], ['✓', 'done', '8 clips ready']] },
    { path: '~/n8n — messenger-assistant', cmd: 'assistant handle --page page_fr_041', badge: 'production', foot: '98 pages · 2.2M+ runs',
      rows: [['✓', 'ack', '200 OK · 38 ms'], ['✓', 'batch', '3 msgs · 25 s window'], ['✓', 'memory', 'last 20 msgs · postgres'], ['→', 'agent', 'reply(lang="fr")'], ['✓', 'sent', '1.9 s · follow-up +24 h']] },
    { path: '~/clinic — ai-receptionist', cmd: 'chat "Aș vrea o programare joi"', badge: 'demo', foot: 'FastAPI + SSE · live dashboard',
      rows: [['✓', 'intent', 'booking · ro'], ['→', 'tool', 'find_slots(day="thu")'], ['✓', 'slots', '10:30 · 14:00 · 16:30'], ['→', 'tool', 'book(slot="14:00")'], ['✓', 'live', 'dashboard updated · 50 ms']] }
  ];

  const roleEl = document.getElementById('role');
  const term = document.querySelector('.term');
  // With reduced motion, both stay as the HTML has them: the first role and a finished first run.
  if (roleEl && term && !reduce) {
    const part = (name) => term.querySelector(`[data-term="${name}"]`);
    const tPath = part('path');
    const tCmd = part('cmd');
    const tFoot = part('foot');
    const tBadge = part('badge');
    const tNote = part('note');
    const rows = Array.from(term.querySelectorAll('.term-row'), (row) => ({ row, mark: row.children[0], name: row.children[1], detail: row.children[2] }));

    // The design's state. The first role is already in the HTML (for no-JS and SEO),
    // so the typewriter starts by holding it for as long as the design takes to type it.
    const s = { ri: 0, n: ROLES[0].length, del: false, hold: 20, si: 0, c: 0, k: 0, ph: 'type', t: 0 };
    let shownScenario = 0;

    const render = () => {
      setText(roleEl, ROLES[s.ri].slice(0, s.n));
      const sc = SC[s.si];
      if (shownScenario !== s.si) {
        shownScenario = s.si;
        setText(tPath, sc.path);
        setText(tBadge, sc.badge);
        setText(tNote, sc.foot);
        rows.forEach((r, i) => {
          const [mark, name, detail] = sc.rows[i];
          setText(r.mark, mark);
          r.mark.classList.toggle('is-run', mark === '→');
          setText(r.name, name);
          setText(r.detail, detail);
        });
      }
      setText(tCmd, sc.cmd.slice(0, s.c));
      rows.forEach((r, i) => {
        const op = s.ph === 'type' ? '0' : (i < s.k ? '1' : '0.15');
        if (r.row.style.opacity !== op) r.row.style.opacity = op;
      });
      const footOp = s.ph === 'hold' ? '1' : '0.25';
      if (tFoot.style.opacity !== footOp) tFoot.style.opacity = footOp;
    };

    const tick = () => {
      const role = ROLES[s.ri];
      if (s.hold > 0) s.hold -= 1;
      else if (!s.del) { if (s.n < role.length) s.n += 1; else { s.del = true; s.hold = 36; } }
      else if (s.n > 0) s.n -= 1;
      else { s.del = false; s.ri = (s.ri + 1) % ROLES.length; s.hold = 6; }

      const sc = SC[s.si];
      if (s.ph === 'type') { if (s.c < sc.cmd.length) s.c += 1; else { s.ph = 'run'; s.t = 0; } }
      else if (s.ph === 'run') { if (s.t >= 11) { s.t = 0; if (s.k < sc.rows.length) s.k += 1; else s.ph = 'hold'; } else s.t += 1; }
      else if (s.t >= 46) { s.ph = 'type'; s.si = (s.si + 1) % SC.length; s.c = 0; s.k = 0; s.t = 0; }
      else s.t += 1;
      render();
    };

    render();
    // Tick only while the hero is on screen and the tab is visible.
    let timer = 0;
    let heroOnScreen = true;
    const sync = () => {
      const want = heroOnScreen && !document.hidden;
      if (want && !timer) timer = setInterval(tick, 55);
      else if (!want && timer) { clearInterval(timer); timer = 0; }
    };
    if (hasIO) {
      new IntersectionObserver(([entry]) => { heroOnScreen = entry.isIntersecting; sync(); })
        .observe(document.getElementById('home'));
    }
    document.addEventListener('visibilitychange', sync);
    sync();
  }

  /* ---------- Count-up: hero numbers and stat tiles, from 0 when they enter the viewport ---------- */
  // The final text stays in the HTML; tiles like "15.9→1.1" have no data-count and stay as written.
  const counters = document.querySelectorAll('[data-count]');
  if (counters.length && hasIO && !reduce) {
    const targets = new Map();
    const parse = (text) => {
      const m = /^(\D*?)(\d[\d,]*(?:\.\d+)?)(.*)$/.exec(text);
      if (!m) return null;
      const num = m[2];
      return { text, pre: m[1], suf: m[3], end: parseFloat(num.replace(/,/g, '')), dec: (num.split('.')[1] || '').length, group: num.includes(',') };
    };
    // toFixed plus commas: toLocaleString builds a new Intl.NumberFormat on every call,
    // which made the count-up the most expensive script on the page.
    const format = (p, v) => {
      let s = v.toFixed(p.dec);
      if (p.group) s = s.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
      return p.pre + s + p.suf;
    };
    // Edits the existing text node rather than replacing it: a new node on every frame
    // reads to Chrome as new content and turns the last frame into the page's LCP.
    const count = (node, p) => {
      const t0 = performance.now();
      const step = (now) => {
        const t = Math.min(1, (now - t0) / 1200);
        node.data = t < 1 ? format(p, p.end * (1 - Math.pow(1 - t, 3))) : p.text;
        if (t < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    };
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        io.unobserve(el);
        // The hero tiles rise in after .45 s; start counting as they arrive.
        setTimeout(() => count(el.firstChild, targets.get(el)), el.closest('.hero') ? 500 : 0);
      });
    }, { threshold: 0.6 });
    counters.forEach((el) => {
      const node = el.firstChild;
      if (!node || node.nodeType !== 3 || el.childNodes.length !== 1) return;
      const p = parse(node.data.trim());
      if (!p) return;
      targets.set(el, p);
      node.data = format(p, 0);
      io.observe(el);
    });
  }

  /* ---------- Videos: loaded and played near the viewport, paused off it ---------- */
  // With reduced motion or Save-Data the source is never set, so only the poster shows.
  // They start once the page has loaded and gone idle: the hero poster covers the wait,
  // and the 1 MB hero video no longer competes with the fonts and images that draw the page.
  const videos = document.querySelectorAll('video[data-src]');
  const whenIdle = (fn) => {
    const go = () => (window.requestIdleCallback ? requestIdleCallback(fn, { timeout: 2000 }) : setTimeout(fn, 200));
    if (document.readyState === 'complete') go();
    else window.addEventListener('load', go, { once: true });
  };
  if (videos.length && !reduce && !saveData) whenIdle(() => {
    const play = (v) => {
      if (!v.getAttribute('src')) { v.muted = true; v.src = v.dataset.src; }
      const p = v.play();
      if (p && p.catch) p.catch(() => {});
    };
    if (hasIO) {
      const io = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) play(entry.target);
          else if (!entry.target.paused) entry.target.pause();
        });
      }, { rootMargin: '200px 0px' });
      videos.forEach((v) => io.observe(v));
    } else {
      videos.forEach(play);
    }
  });

  /* ---------- Scroll reveal and progress bar where scroll-driven animations are missing ---------- */
  if (!reduce && hasIO && !supports('animation-timeline: view()')) {
    root.classList.add('rv-js');
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('rv-in');
        io.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -10% 0px' });
    document.querySelectorAll('.rv').forEach((el) => io.observe(el));
  }
  // Reduced motion removes the CSS animation, so the bar is driven from here as well.
  if (reduce || !supports('animation-timeline: scroll()')) {
    const bar = document.querySelector('.progress');
    root.classList.add('progress-js');
    let queued = false;
    const update = () => {
      queued = false;
      const max = root.scrollHeight - window.innerHeight;
      const p = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      bar.style.transform = `scaleX(${p})`;
    };
    const queue = () => { if (!queued) { queued = true; requestAnimationFrame(update); } };
    window.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', queue);
    queue();
  }

  /* ---------- Card spotlight, pointer devices only ---------- */
  if (finePointer) {
    document.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const card = e.target.closest && e.target.closest('.glass');
      if (!card) return;
      const r = card.getBoundingClientRect();
      card.style.setProperty('--x', `${e.clientX - r.left}px`);
      card.style.setProperty('--y', `${e.clientY - r.top}px`);
    }, { passive: true });
  }

  /* ---------- Custom cursor: a dot and a trailing ring that grows over links and buttons ---------- */
  if (finePointer && !reduce) {
    const dot = document.createElement('div');
    const ring = document.createElement('div');
    dot.className = 'cursor-dot';
    ring.className = 'cursor-ring';
    dot.setAttribute('aria-hidden', 'true');
    ring.setAttribute('aria-hidden', 'true');
    document.body.append(dot, ring);

    const HOT = 'a, button, label, summary, [role="button"]';
    const FIELD = 'input, textarea, select';
    let x = 0;
    let y = 0;
    let rx = 0;
    let ry = 0;
    let scale = 1;
    let goal = 1;
    let frame = 0;
    let last = 0;
    let seen = false;

    // Eases 20% of the way per 60 Hz frame, scaled by the real frame time so the ring
    // trails by the same amount on a slow device as on a fast one.
    const follow = (now) => {
      const k = 1 - Math.pow(0.8, (last ? Math.min(100, now - last) : 16.7) / 16.7);
      last = now;
      rx += (x - rx) * k;
      ry += (y - ry) * k;
      scale += (goal - scale) * k;
      ring.style.transform = `translate3d(${rx}px, ${ry}px, 0) scale(${scale})`;
      const moving = Math.abs(x - rx) + Math.abs(y - ry) > 0.1 || Math.abs(goal - scale) > 0.005;
      frame = moving ? requestAnimationFrame(follow) : 0;
      if (!frame) last = 0;
    };
    document.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      x = e.clientX;
      y = e.clientY;
      if (!seen) { seen = true; rx = x; ry = y; root.classList.add('has-cursor'); }
      dot.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      const t = e.target;
      // Text fields keep the native text cursor; the custom one steps aside.
      root.classList.toggle('cursor-off', Boolean(t.closest && t.closest(FIELD)));
      const hot = Boolean(t.closest && t.closest(HOT));
      goal = hot ? 1.7 : 1;
      ring.classList.toggle('is-hover', hot);
      if (!frame) frame = requestAnimationFrame(follow);
    }, { passive: true });
    root.addEventListener('mouseleave', () => root.classList.add('cursor-off'));
  }
})();
