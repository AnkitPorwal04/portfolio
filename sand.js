'use strict';

// The grains fly in a separate narrow surface, not in the full-screen portrait canvas.
(() => {
  const root = document.documentElement;
  const surface = document.getElementById('sand-rail');
  const meter = document.getElementById('reading-meter');
  const pen = surface.getContext('2d');
  if (!pen) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const sections = [...document.querySelectorAll('main > .chapter')];
  const clamp = x => Math.max(0, Math.min(1, x));
  const noise = i => { const n = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return n - Math.floor(n); };
  const still = () => reduced.matches || root.classList.contains('still');
  const cols = 4;
  let w = 0, h = 0, cap = 0, displayed = 0, target = 0, raf = 0;
  let flights = [], seq = 0, lastEmission = -Infinity, range = 1, started = false, themeStops = [];
  const cell = 4.1;
  function toneAt(y) {
    const yOnPage = scrollY + y;
    for (let i = themeStops.length - 1; i >= 0; i--) {
      if (yOnPage >= themeStops[i][0]) return themeStops[i][1] ? '#262433' : '#e9e5ea';
    }
    return '#e9e5ea';
  }
  function drawGrain(x, y, r, alpha, accent) {
    if (y < 0 || y >= h) return;
    pen.fillStyle = accent ? '#8174f7' : toneAt(y);
    pen.globalAlpha = alpha;
    pen.beginPath();
    pen.arc(x, y, r, 0, Math.PI * 2);
    pen.fill();
  }
  function spawn(down, time, mass) {
    const id = ++seq;
    const t = noise(id), u = noise(id + 921);
    flights.push({
      start: time, time: 400 + t * 390, x: w * (.23 + u * .55),
      drift: (noise(id + 34) - .5) * 5.5, size: .68 + .56 * t, down, mass, accent: id % 8 === 0
    });
  }
  function draw(time) {
    raf = 0;
    if (!w || !h) return;
    // Deposits happen on impact. Outstanding grains reserve a share of the new height.
    if (still()) {
      displayed = target;
      flights = [];
    } else {
      let remaining = target - displayed;
      const downward = remaining > 0;
      flights = flights.filter(f => f.down === downward && Math.abs(remaining) > .1);
      let reserved = 0;
      flights = flights.filter(f => {
        if (time - f.start < f.time) { reserved += f.mass; return true; }
        const amount = Math.min(f.mass, Math.abs(target - displayed));
        displayed += f.down ? amount : -amount;
        return false;
      });
      remaining = target - displayed;
      const spare = Math.abs(remaining) - reserved;
      if (spare > .22 && time - lastEmission > 32 && flights.length < 29) {
        lastEmission = time;
        const burst = Math.min(7, 29 - flights.length, Math.max(1, Math.ceil(spare / 10)));
        const transfer = Math.min(spare, Math.max(3.25, spare * .57));
        for(let i=0; i<burst; i++) spawn(remaining > 0, time - i * 20, transfer/burst);
      }
      if (!flights.length && Math.abs(remaining) <= .22) displayed = target;
    }

    pen.globalAlpha = 1;
    pen.clearRect(0, 0, w, h);
    const fill = Math.min(cap, Math.round(displayed));
    const xStep = (w - 2.5) / cols;
    for (let i = 0; i < fill; i++) {
      const row = Math.floor(i / cols), col = i % cols;
      const x = 1.1 + xStep * (col + .5) + (noise(i + 60) - .5) * .8;
      const y = h - 2 - row * cell + (noise(i + 30) - .5) * 1.5;
      const lip = i >= fill - 5;
      drawGrain(x, y, .66 + .42 * noise(i + 700), .50 + .42 * noise(i + 31), lip || i % 43 === 0);
    }

    const surfaceY = Math.max(1, h - (displayed / cols) * cell - 4);
    for (const f of flights) {
      const phase = clamp((time - f.start) / f.time);
      const y = f.down ? surfaceY * phase * phase : surfaceY * (1 - phase);
      const x = f.x + f.drift * Math.sin(phase * Math.PI);
      drawGrain(x, y, f.size, .91 * Math.min(1, (1 - phase) * 10), f.accent);
    }
    pen.globalAlpha = 1;
    surface.dataset.settled = String(fill);
    surface.dataset.capacity = String(cap);
    surface.dataset.airborne = String(flights.length);
    if (!still() && (Math.abs(target - displayed) > .22 || flights.length)) request();
  }
  function request() { if (!raf) raf = requestAnimationFrame(draw); }
  function refresh() {
    w = surface.clientWidth;
    h = surface.clientHeight;
    if (!h || !w) return;
    const previousCap = cap;
    cap = Math.ceil(h / cell) * cols;
    if (previousCap && previousCap !== cap) displayed *= cap / previousCap;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const pxW = Math.round(w * dpr), pxH = Math.round(h * dpr);
    if (surface.width !== pxW || surface.height !== pxH) {
      surface.width = pxW;
      surface.height = pxH;
      pen.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    range = Math.max(1, root.scrollHeight - root.clientHeight);
    themeStops = sections.map(e => [e.getBoundingClientRect().top + scrollY, e.classList.contains('light') && !(root.classList.contains('cinema-ready') && matchMedia('(min-width: 850px) and (min-height: 620px)').matches && (e.id==='services'||e.id==='work'))]);
    target = cap * clamp(scrollY / range);
    if (!started) { started = true; displayed = target; root.classList.add('sand-ready'); }
    update();
  }
  function update() {
    const progress = clamp(scrollY / range);
    target = cap * progress;
    meter.setAttribute('aria-valuenow', String(Math.round(progress * 100)));
    request();
  }
  addEventListener('resize', refresh, { passive:true });
  addEventListener('scroll', update, { passive:true });
  addEventListener('portfolio-motion', refresh);
  addEventListener('pageshow', refresh);
  reduced.addEventListener('change', refresh);
  if ('ResizeObserver' in window) new ResizeObserver(refresh).observe(document.querySelector('main'));
  refresh();
})();
