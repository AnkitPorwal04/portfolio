'use strict';

(() => {
  const canvas = document.getElementById('grain-motion');
  const ctx = canvas.getContext('2d', { alpha: true });
  if (!ctx) return;

  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const hero = document.querySelector('.hero');
  const heroLayout = document.querySelector('.hero-layout');
  const picture = document.querySelector('.portrait img');
  const seal = document.querySelector('.seal');
  const chapters = [...document.querySelectorAll('main > .chapter')];
  const stopped = () => reduced.matches || root.classList.contains('still');

  let w = 0, h = 0, dpr = 1, viewportHero = 1, frame = 0;
  let particles = [], anchors = [], portraitInk = [];
  let mobile = false;
  const cut = (x) => Math.max(0, Math.min(1, x));
  const mix = (a, b, t) => a + (b - a) * t;
  const ease = (a, b, x) => {
    const p = cut((x - a) / (b - a));
    return p * p * (3 - 2 * p);
  };
  const rng = (initial) => {
    let seed = initial;
    return () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  };
  const makeSampler = () => {
    const box = document.createElement('canvas');
    const pen = box.getContext('2d', { willReadFrequently: true });
    return [box, pen];
  };

  function samplePortrait() {
    if (!picture?.naturalWidth) return [];
    const [mask, pen] = makeSampler();
    if (!pen) return [];
    const size = 225;
    mask.width = mask.height = size;
    const polygon = getComputedStyle(picture).clipPath.match(/(-?[\d.]+)%\s+(-?[\d.]+)%/g);
    if (polygon) {
      pen.beginPath();
      polygon.forEach((pair, i) => {
        const [x, y] = pair.match(/-?[\d.]+/g).map(Number);
        (i ? pen.lineTo : pen.moveTo).call(pen, x * size / 100, y * size / 100);
      });
      pen.closePath();
      pen.clip();
    }
    pen.drawImage(picture, 0, 0, size, size);
    const data = pen.getImageData(0, 0, size, size).data;
    const next = rng(41502);
    const points = [];
    for (let y = 1; y < size; y++) {
      for (let x = 1; x < size; x++) {
        const n = (y * size + x) * 4;
        const value = (data[n] * .22 + data[n+1] * .7 + data[n+2] * .08) / 255;
        if (data[n+3] > 150 && next() < .25 + value * .65) points.push([x / size, y / size, value]);
      }
    }
    return points.sort((a,b) => a[0] - b[0]);
  }

  function sampleName() {
    // Sample our own letters; each mark remains independent, rather than fading a text layer.
    const [mask, pen] = makeSampler();
    if (!pen) return [];
    mask.width = Math.ceil(w);
    mask.height = Math.ceil(Math.min(h * .27, w * .24));
    const f = Math.min(w * .165, h * .215);
    pen.font = '750 ' + f + 'px "Helvetica Neue", Arial, sans-serif';
    pen.textBaseline = 'middle';
    pen.textAlign = 'center';
    pen.fillStyle = '#fff';
    const wordmark = 'Ankit Porwal';
    const repeat = pen.measureText(wordmark).width + f * .64;
    for (let i = -1; i <= 1; i++) {
      pen.fillText(wordmark, w * .5 + i * repeat, mask.height * .52);
      pen.fillText('·', w * .5 + (i + .5) * repeat, mask.height * .52);
    }
    const nw = mask.width, nh = mask.height;
    const data = pen.getImageData(0, 0, nw, nh).data;
    const points = [];
    for (let x = 0; x < nw; x++) {
      for (let y = 0; y < nh; y++) {
        if (data[(y * nw + x) * 4 + 3] > 175) points.push([x / w, y - nh * .52]);
      }
    }
    return points;
  }

  function layout() {
    const nw = canvas.clientWidth, nh = canvas.clientHeight;
    if (!nw || !nh) return;
    const geometryChanged = nw !== w || nh !== h || !particles.length;
    w = nw; h = nh;
    mobile = w <= 740;
    viewportHero = heroLayout?.offsetHeight || h;
    anchors = chapters.map(el => ({
      y: el.getBoundingClientRect().top + scrollY,
      light: el.classList.contains('light')
    }));
    if (!geometryChanged) return;
    dpr = Math.min(devicePixelRatio || 1, mobile ? 1.5 : 1.7);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const letters = sampleName();
    const count = mobile ? 3300 : 8300;
    const next = rng(27914);
    particles = Array.from({length: count}, (_, i) => {
      const u = (i + next()) / count;
      return {
        u,
        word: letters[Math.min(letters.length - 1, Math.floor(u * letters.length))],
        spread: (next() + next() + next() - 1.5) / 1.5,
        wind: next() * 2 - 1,
        angle: next() * Math.PI * 2,
        radius: Math.sqrt(next()),
        tone: next(),
        brightness: next(),
        size: (mobile ? .67 : .61) + next() * 1.22
      };
    });
  }

  function activeStyle(y) {
    const index = anchors.findIndex((a, i) => i > 0 && a.y > y);
    return index === -1 ? anchors.at(-1)?.light : anchors[index - 1]?.light;
  }

  function edgeField() {
    const progress = cut(scrollY / Math.max(1, root.scrollHeight - h));
    if (progress < .002) return;
    const edge = w - (mobile ? 4 : 7);
    const rows = Math.ceil(h / 5.1);
    for (let i = 0; i < rows; i++) {
      const pos = (i + .5) / rows;
      const y = pos * h;
      const fromTop = 1 - ease(.035, .13, pos);
      const fromBottom = ease(1 - progress * .86 - .06, 1 - progress * .86 + .012, pos);
      const bright = Math.max(fromTop * .45, fromBottom * .74);
      const noise = (Math.sin(i * 78.233 + Math.floor(scrollY / 18) * .74) * 43758.5453) % 1;
      if (bright < .02 && Math.abs(noise) < .98) continue;
      ctx.fillStyle = activeStyle(y + scrollY) ? '#27242d' : '#f2edf1';
      ctx.globalAlpha = Math.max(.095, bright) * (.42 + .56 * Math.abs(noise));
      ctx.fillRect(edge - (i % 3) * 1.75, y + noise * 4.2, 1.47, 1.47);
      if (bright > .4) ctx.fillRect(edge - 4.5, y, 1.27, 1.27);
    }
  }

  function draw() {
    frame = 0;
    ctx.globalAlpha = 1;
    ctx.clearRect(0, 0, w, h);
    if (stopped() || !w || !h || !particles.length) {
      hero.style.removeProperty('--portrait-solid');
      hero.style.removeProperty('--copy-solid');
      canvas.dataset.phase = 'still';
      return;
    }

    const p = scrollY / viewportHero;
    const fade = ease(.25, .51, p);
    hero.style.setProperty('--portrait-solid', (1 - fade).toFixed(3));
    hero.style.setProperty('--copy-solid', (1 - ease(.37, .71, p)).toFixed(3));
    const fromPortrait = ease(.25, .43, p);
    const intoName = ease(.43, .66, p);
    const dissolve = ease(.71, 1.025, p);
    const arrive = ease(.94, 1.43, p);
    const vanish = ease(1.33, 1.70, p);
    canvas.dataset.phase = p < .25 ? 'hero' : p < .43 ? 'portrait' : p < .62 ? 'assemble' : p < .74 ? 'name' : p < 1.27 ? 'scatter' : p < 1.7 ? 'seal' : 'rail';
    edgeField();
    if (p < .25 || p > 1.70) { ctx.globalAlpha = 1; return; }

    const portrait = picture.getBoundingClientRect();
    const ring = seal?.getBoundingClientRect();
    const ringX = ring ? ring.left + ring.width / 2 : w * .83;
    const ringY = ring ? ring.top + ring.height / 2 : h * .42;
    const r = ring ? Math.min(ring.width, ring.height) * .38 : Math.min(95, w * .12);
    const lineY = h * mix(.705, .455, ease(.27, .65, p));
    const wordY = h * .455 - h * .245 * dissolve;
    const energy = Math.sin(Math.PI * dissolve);
    const show = ease(.25, .38, p) * (1 - vanish);

    for (let i = 0; i < particles.length; i++) {
      const d = particles[i];
      const inkIndex = Math.floor(d.u * portraitInk.length);
      const ink = portraitInk[inkIndex] || [d.u, .56 + d.spread * .2, .67];
      const lineX = w * d.u;
      let x = mix(portrait.left + portrait.width * ink[0], lineX, fromPortrait);
      let y = mix(portrait.top + portrait.height * ink[1], lineY + d.spread * 6, fromPortrait);
      const [wx, wy] = d.word || [d.u, d.spread * h * .12];
      x = mix(x, wx * w, intoName);
      y = mix(y, wordY + wy, intoName);
      x += d.wind * w * .23 * energy;
      y += d.spread * h * .33 * energy + energy * Math.sin(d.angle + p * 5.2) * h * .09;
      const targetX = ringX + Math.cos(d.angle) * r * d.radius;
      const targetY = ringY + Math.sin(d.angle) * r * d.radius;
      x = mix(x, targetX, arrive);
      y = mix(y, targetY, arrive);
      if (x < -2 || y < -2 || x > w + 2 || y > h + 2) continue;
      const shadow = activeStyle(y + scrollY);
      const faceLight = mix(.4 + .6 * ink[2], 1, fromPortrait);
      const tint = d.tone < .10;
      ctx.fillStyle = tint ? (shadow ? '#5649be' : '#9e91fb') : (shadow ? '#282637' : '#f1eeeb');
      ctx.globalAlpha = Math.min(1, show * faceLight * (.37 + d.brightness * .63) * (1 - .3 * energy));
      const size = d.size * (1 + (.24 - d.brightness * .19) * energy);
      ctx.fillRect(x, y, size, size);
    }
    ctx.globalAlpha = 1;
  }

  function schedule() {
    if (!frame) frame = requestAnimationFrame(draw);
  }
  function refresh() { layout(); schedule(); }
  if (picture?.complete) portraitInk = samplePortrait();
  else picture?.addEventListener('load', () => { portraitInk = samplePortrait(); schedule(); }, { once: true });
  addEventListener('scroll', schedule, { passive: true });
  addEventListener('resize', refresh, { passive: true });
  addEventListener('portfolio-motion', refresh);
  reduced.addEventListener('change', refresh);
  if ('ResizeObserver' in window) new ResizeObserver(refresh).observe(document.querySelector('main'));
  refresh();
})();
