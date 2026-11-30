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
  const signature = document.querySelector('.signature');
  let route = [];
  const stops = [
    ['Metrics', '.figures', 'seam', .05],
    ['Services', '#services', 'orbit', .05],
    ['Process', '#process', 'lattice', .10],
    ['Work', '#work', 'orbit', .075],
    ['Lab', '#building', 'arches', .24],
    ['Experience', '#experience', 'helix', .23],
    ['Motto', '#motto', 'split', .44],
    ['Writing', '#writing', 'orbit', .35],
    ['Questions', '#questions', 'lattice', .40],
    ['Contact', '#contact', 'arches', .22],
    ['Signature', '.signature', 'letters', .45]
  ];
  const chapters = [...document.querySelectorAll('main > .chapter')];
  const stopped = () => reduced.matches || root.classList.contains('still');

  let w = 0, h = 0, dpr = 1, viewportHero = 1, frame = 0;
  let particles = [], anchors = [], portraitInk = [];
  let mobile = false, introAt = 0, over = false;
  let pointer = null;
  const photoOk = () => portraitInk.length > 500;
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
    const size = 320;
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
        if (data[n+3] > 150 && next() < .21 + Math.pow(value, .9) * .68) points.push([x / size, y / size, value]);
      }
    }
    return points.sort((a,b) => a[0] - b[0]);
  }

  function sampleName(footer = false) {
    // Sample our own letters; each mark remains independent, rather than fading a text layer.
    const [mask, pen] = makeSampler();
    if (!pen) return [];
    mask.width = Math.ceil(w);
    mask.height = Math.ceil(Math.min(h * .27, w * .24));
    let f = Math.min(w * .165, h * .215);
    pen.font = '750 ' + f + 'px "Helvetica Neue", Arial, sans-serif';
    pen.textBaseline = 'middle';
    pen.textAlign = 'center';
    pen.fillStyle = '#fff';
    const wordmark = 'Ankit Porwal';
    if (footer) {
      const edge = Math.max(16,Math.min(w * .05,64));
      f *= Math.min(1, (w - 2 * edge) / pen.measureText(wordmark).width);
      pen.font = '750 ' + f + 'px "Helvetica Neue", Arial, sans-serif';
      pen.fillText(wordmark, w * .5, mask.height * .52);
    } else {
      const repeat = pen.measureText(wordmark).width + f * .64;
      for (let i = -1; i <= 1; i++) {
        pen.fillText(wordmark, w * .5 + i * repeat, mask.height * .52);
        pen.fillText('·', w * .5 + (i + .5) * repeat, mask.height * .52);
      }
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
      light: el.classList.contains('light') && !(root.classList.contains('cinema-ready') && (el.id==='services'||el.id==='work'))
    }));
    route = measureRoute();
    if (!geometryChanged) return;
    dpr = Math.min(devicePixelRatio || 1, mobile ? 1.5 : 1.7);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const letters = sampleName(), footerInk = sampleName(true);
    const count = mobile ? 5400 : 15400;
    const next = rng(27914);
    particles = Array.from({length: count}, (_, i) => {
      const u = (i + next()) / count;
      return {
        u,
        word: letters[Math.min(letters.length - 1, Math.floor(u * letters.length))],
        footer: footerInk[Math.min(footerInk.length - 1, Math.floor(u * footerInk.length))],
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

  function draw(timestamp) {
    frame = 0;
    ctx.globalAlpha = 1;
    ctx.clearRect(0, 0, w, h);
    if (stopped() || !w || !h || !particles.length) {
      hero.style.removeProperty('--portrait-solid');
      hero.style.removeProperty('--copy-solid');
      delete canvas.dataset.journey;
      delete canvas.dataset.journeyDots;
      delete canvas.dataset.signatureFlow;
      root.classList.remove('journey-end');
      canvas.dataset.phase = 'still';
      return;
    }

    const p = scrollY / viewportHero;
    const fade = ease(.25, .51, p);
    const animatedPortrait = photoOk();
    const blend = animatedPortrait && introAt ? ease(0, 950, timestamp - introAt) : 1;
    const portraitBase = animatedPortrait ? (mobile ? .31 : .23) * blend : 1;
    hero.style.setProperty('--portrait-solid', ((1 - fade) * portraitBase).toFixed(3));
    hero.style.setProperty('--copy-solid', (1 - ease(.37, .71, p)).toFixed(3));
    const fromPortrait = ease(.25, .43, p);
    const intoName = ease(.43, .66, p);
    const dissolve = ease(.71, 1.025, p);
    const arrive = ease(.94, 1.43, p);
    const vanish = ease(1.33, 1.70, p);
    canvas.dataset.phase = p < .25 ? 'hero' : p < .43 ? 'portrait' : p < .62 ? 'assemble' : p < .74 ? 'name' : p < 1.27 ? 'scatter' : p < 1.7 ? 'seal' : 'rail';
    if (p >= 1.36) drawJourney(p);
    else {
      delete canvas.dataset.journey;
      delete canvas.dataset.signatureFlow;
      root.classList.remove('journey-end');
    }
    if (p > 1.70 || (p < .25 && !animatedPortrait)) { ctx.globalAlpha = 1; return; }

    const portrait = picture.getBoundingClientRect();
    const ring = seal?.getBoundingClientRect();
    const ringX = ring ? ring.left + ring.width / 2 : w * .83;
    const ringY = ring ? ring.top + ring.height / 2 : h * .42;
    const r = ring ? Math.min(ring.width, ring.height) * .38 : Math.min(95, w * .12);
    const lineY = h * mix(.705, .455, ease(.27, .65, p));
    const wordY = h * .455 - h * .245 * dissolve;
    const energy = Math.sin(Math.PI * dissolve);
    const show = (animatedPortrait ? Math.max(.30 + .70 * blend, fade) : ease(.25, .38, p)) * (1 - vanish);
    const photoPhase = (1 - ease(.24, .45, p));
    // Progressively thin the same cloud, leaving enough particles for readable letters.
    const thinning = ease(.28, .48, p);
    const cursor = over && pointer ? pointer : null;

    for (let i = 0; i < particles.length; i++) {
      const d = particles[i];
      if (i % 2 && d.tone < thinning) continue;
      const inkIndex = Math.floor(d.u * portraitInk.length);
      const ink = portraitInk[inkIndex] || [d.u, .56 + d.spread * .2, .67];
      const lineX = w * d.u;
      let x = mix(portrait.left + portrait.width * ink[0], lineX, fromPortrait);
      let y = mix(portrait.top + portrait.height * ink[1], lineY + d.spread * 6, fromPortrait);
      const scatter = (1 - blend) * (1 - fromPortrait);
      x += Math.cos(d.angle) * w * (.11 + d.radius * .44) * scatter;
      y += Math.sin(d.angle) * h * (.11 + d.radius * .60) * scatter;
      if (cursor && p < .35) {
        const dx = x - cursor.x, dy = y - cursor.y;
        const dist = Math.hypot(dx, dy);
        if (dist > .1 && dist < 115) {
          const push = 32 * Math.pow(1 - dist / 115, 1.6) * photoPhase;
          x += dx / dist * push;
          y += dy / dist * push;
        }
      }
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
      // Match the portrait mask so neither the photo nor its dots end in a hard edge.
      const edge = 1 - ease(mobile ? .63 : .76, mobile ? .90 : .95, ink[1]);
      const faceLight = mix((.055 + Math.pow(ink[2], 1.21) * 1.06) * edge, 1, fromPortrait);
      const tint = d.tone < mix(.055,.1,fromPortrait);
      ctx.fillStyle = tint ? (shadow ? '#5649be' : '#9e91fb') : (shadow ? '#282637' : '#f1eeeb');
      ctx.globalAlpha = Math.min(1, show * faceLight * (.37 + d.brightness * .63) * (1 - .3 * energy));
      const size = d.size * (1.19 - photoPhase*.12 + (.24 - d.brightness * .19) * energy);
      ctx.fillRect(x, y, size, size);
    }
    ctx.globalAlpha = 1;
    if (blend < 1 && p < .3) schedule();
  }

  function measureRoute() {
    const maxY = Math.max(viewportHero * 1.8, root.scrollHeight - root.clientHeight);
    const first = { label:'About', shape:'seal', y:viewportHero * 1.37, el:seal };
    const path = [first];
    for (const [label, selector, shape, fraction] of stops) {
      const el = document.querySelector(selector);
      if (!el || !el.getClientRects().length) continue;
      const r = el.getBoundingClientRect();
      const absoluteTop = r.top + scrollY;
      const bound = absoluteTop + Math.min(h, r.height) * fraction - h * .25;
      const y = shape === 'letters' ? maxY : Math.min(maxY - h * .20, Math.max(path.at(-1).y + h * .27, bound));
      if (y > path.at(-1).y) path.push({label,shape,y,el});
    }
    return path;
  }

  // Each chapter reshapes the same seeded points. The neighboring forms blend
  // continuously, so reverse scroll retraces the path instead of replaying a clip.
  function drawJourney(heroProgress) {
    if (route.length < 2) return;
    const y = scrollY;
    let index = 0;
    while (index < route.length - 2 && y >= route[index+1].y) index++;
    const a = route[index], b = route[index+1];
    const segment = cut((y - a.y) / Math.max(1, b.y - a.y));
    const t = ease(.19, .99, segment);
    const bloom = Math.sin(Math.PI * t);
    const shown = ease(1.36, 1.62, heroProgress);
    const isEnding = b.shape === 'letters';
    const signatureRect = isEnding ? signature?.getBoundingClientRect() : null;
    const writingName = Boolean(signatureRect && signatureRect.top < h);
    const nameFlow = writingName ? cut((h - signatureRect.top) / Math.max(1, signatureRect.height)) : 0;
    if(writingName) canvas.dataset.signatureFlow = nameFlow.toFixed(3);
    else delete canvas.dataset.signatureFlow;
    root.classList.toggle('journey-end', writingName);
    canvas.dataset.journey = (t >= .5 ? b : a).label;
    const width = mobile ? w * .72 : w * .62;
    const depth = mobile ? h * .155 : h * .18;
    const orbitX = w * (mobile ? .52 : .77);
    const orbitY = h * (mobile ? .26 : .39);
    const ring = seal?.getBoundingClientRect();
    const spin = y / h;
    const phi = spin * .76;
    const bottom = h * (mobile ? .79 : .75);
    const shade = activeStyle(y + h * .55);
    const isHero = heroProgress < 1.72;
    const seamY = h * .47 + Math.sin(spin * .9) * h * .06;

    function position(stop, d) {
      const x = w * (.06 + d.u * .88);
      const arc = d.angle + phi * .61;
      const v = d.wind;
      if (stop.shape === 'seal') {
        const rr = ring ? Math.min(ring.width, ring.height) * .38 : width * .18;
        const cy = ring ? Math.max(h * .12, Math.min(h * .82, ring.top + ring.height / 2)) : seamY;
        const cx = ring ? ring.left + ring.width / 2 : orbitX;
        return [cx + Math.cos(d.angle) * rr * d.radius, cy + Math.sin(d.angle) * rr * d.radius, .70];
      }
      if (stop.shape === 'seam')
        return [x, seamY + d.spread * h * .07 + h * .045 * Math.sin(d.u * 8 + spin), .35];
      if (stop.shape === 'orbit') {
        const sway = 1 + .15 * Math.sin(arc * 3 + v * 1.2);
        const r = (.49 + .51 * d.radius) * sway;
        return [orbitX + Math.cos(arc) * width * .35 * r, orbitY + Math.sin(arc) * depth * r + d.spread * 30, .47];
      }
      if (stop.shape === 'lattice') {
        const lane = Math.floor(d.tone * 6);
        const bend = Math.sin(d.u * 6.3 + phi + lane * .32);
        return [x, h * .26 + h * .25 * d.u + bend * depth * .35 + (lane - 2.5) * (mobile ? 6 : 9) + d.spread * 14, .35];
      }
      if (stop.shape === 'arches') {
        const dx = (d.u - .54) * width;
        return [w * .56 + dx, h * .63 - Math.sin(d.u * Math.PI) * depth * (.5 + d.radius) + d.spread * 21, .43];
      }
      if (stop.shape === 'helix') {
        const gy = h * (.14 + .67 * d.u);
        const mid = w * (mobile ? .76 : .49);
        return [mid + width * .16 * Math.sin(d.u * 11 - phi + (d.tone > .5 ? Math.PI : 0)) + v * 13, gy, .38];
      }
      if (stop.shape === 'split') {
        const split = Math.sin(phi * .7) * depth * .18;
        return [x, bottom - Math.sin(d.u * Math.PI) * depth * .6 + (d.tone > .53 ? split : -split) + d.spread * 34, .43];
      }
      const [nx, ny] = d.footer || d.word || [d.u,d.spread * h * .08];
      const sy = signatureRect
        ? Math.min(signatureRect.top + signatureRect.height * .58, h - Math.max(mobile ? 104 : 96, signatureRect.height * .42))
        : bottom;
      const scale = signatureRect ? Math.min(1, signatureRect.height / (h * .21)) : 1;
      return [nx * w, sy + ny * scale, .94];
    }

    let painted = 0;
    const stride = writingName ? 1 : mobile ? 3 : 4;
    for (let i = 0; i < particles.length; i += stride) {
      const d = particles[i];
      if (writingName && i % 3 && d.brightness > nameFlow + .06) continue;
      const from = position(a, d), to = position(b, d);
      const drift = isHero ? .5 : 1;
      let px, py, alpha;
      if (b.shape === 'letters') {
        // Each column gets a later arrival. Particles sweep in from its left,
        // then settle on the glyph as the wave travels towards the last letter.
        const targetX = to[0] / w;
        const gate = targetX * .77;
        const landing = ease(gate - .055, gate + .15, nameFlow);
        const approach = Math.sin(Math.PI * landing);
        const head = w * cut(nameFlow / .83);
        const sx = Math.min(to[0] - 4, Math.min(head,from[0]) - w * (.06 + .23 * (1 - d.radius)));
        px = mix(sx, to[0], landing) - approach * w * .035;
        const lane = to[1] + d.spread * (mobile ? 26 : 42);
        const intoLane = ease(0,.22,nameFlow);
        py = mix(mix(from[1],lane,intoLane), to[1], landing) + approach * (d.spread * 17 + 6);
        const presence = ease(gate - .15, gate + .065, nameFlow);
        const halo = approach * .25;
        alpha = mix(.38, .96, landing) * presence + halo;
        // Retain the approaching cloud before the name itself enters the screen.
        if (!writingName) {
          px = from[0]; py = from[1]; alpha = from[2];
        }
      } else {
        px = mix(from[0], to[0], t) + d.wind * bloom * w * .082 * drift;
        py = mix(from[1], to[1], t) + Math.sin(d.angle + phi) * bloom * h * .064 * drift;
        alpha = mix(from[2], to[2], t);
      }
      if (px < 0 || py < 0 || px > w || py > h || alpha < .015) continue;
      const isViolet = d.tone < .23;
      ctx.fillStyle = isViolet ? (shade ? '#6656c5' : '#aca0ff') : (shade ? '#45424b' : '#e4dee8');
      ctx.globalAlpha = shown * (d.brightness * .67 + .31) * alpha;
      const size = (mobile ? .78 : .83) * d.size;
      ctx.fillRect(px, py, size, size);
      painted++;
    }
    ctx.globalAlpha = 1;
    canvas.dataset.journeyDots = String(painted);
  }

  function schedule() {
    if (!frame) frame = requestAnimationFrame(draw);
  }
  function refresh() { layout(); schedule(); }
  function photoLoaded(){
    portraitInk = samplePortrait();
    if (photoOk() && scrollY < 20 && !stopped()) introAt = performance.now();
    schedule();
  }
  if (picture?.complete) photoLoaded();
  else picture?.addEventListener('load', photoLoaded, { once: true });
  hero.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse' || stopped()) return;
    pointer = {x:e.clientX,y:e.clientY}; over = true; schedule();
  },{passive:true});
  hero.addEventListener('pointerleave', () => { over = false; schedule(); });
  addEventListener('scroll', schedule, { passive: true });
  addEventListener('resize', refresh, { passive: true });
  addEventListener('portfolio-motion', refresh);
  addEventListener('portfolio-layout', refresh);
  reduced.addEventListener('change', refresh);
  if ('ResizeObserver' in window) new ResizeObserver(refresh).observe(document.querySelector('main'));
  refresh();
})();
