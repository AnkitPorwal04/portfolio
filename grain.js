'use strict';

(() => {
  const canvas = document.getElementById('grain-motion');
  const ctx = canvas.getContext('2d', { alpha: true });
  if (!ctx) return;

  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const contrast = matchMedia('(forced-colors: active)');
  const hero = document.querySelector('.hero');
  const heroLayout = document.querySelector('.hero-layout');
  const picture = document.querySelector('.portrait img');
  const about = document.getElementById('about');
  const aboutHeadingRow = about.querySelector('.section-line');
  const seal = document.querySelector('.seal');
  const sealMark = seal?.querySelector('svg');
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
  const stopped = () => reduced.matches || contrast.matches || root.classList.contains('still');

  let w = 0, h = 0, dpr = 1, viewportHero = 1, frame = 0;
  let particles = [], anchors = [], portraitInk = [];
  let mobile = false, over = false;
  const gatherAt = 310, formAt = 890, introDuration = 1830;
  const bootClass = 'hero-grain-boot';
  let intro = root.classList.contains(bootClass) ? {elapsed: 0, last: null} : null;
  let photoFailed = false;
  function advanceIntro(state, timestamp, ready) {
    if (!state || scrollY >= 24 || photoFailed || (!ready && !root.classList.contains(bootClass))) return null;
    if (document.hidden) return {elapsed: state.elapsed, last: null};
    const step = state.last === null ? 0 : Math.min(40, Math.max(0, timestamp - state.last));
    // Keep the storm moving if the image is slow; never form a placeholder face.
    const elapsed = Math.min(state.elapsed + step, ready ? introDuration : formAt);
    return elapsed < introDuration ? {elapsed, last: timestamp} : null;
  }
  let pointer = null, motionY = null, previousFrame = 0;
  let heroTile, footerTile, heroStarted = null, footerStarted = null;
  const handoffEnd = 1.45;
  let aboutStart = 0, aboutOpening = 0;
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

  function sampleName() {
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

  // Cache one stippled wordmark tile, then loop it without painting every dot again.
  function makeNameTile(footer) {
    const [tile, pen] = makeSampler();
    if (!pen) return null;
    const size = Math.min(h * (footer ? .205 : .218), w * (footer ? .157 : .165));
    const font = '750 ' + size + 'px "Helvetica Neue", Arial, sans-serif';
    pen.font = font;
    const label = 'Ankit Porwal';
    const wordWidth = pen.measureText(label).width;
    tile.width = Math.ceil(wordWidth + size * .92);
    tile.height = Math.ceil(size * 1.22);
    pen.font = font;
    pen.textBaseline = 'middle';
    pen.fillStyle = '#fff';
    pen.fillText(label, size * .16, tile.height * .52);
    pen.beginPath();
    pen.arc(wordWidth + size * .52, tile.height * .50, size * .062, 0, Math.PI * 2);
    pen.fill();
    const {width, height} = tile;
    const rgba = pen.getImageData(0, 0, width, height).data;
    pen.clearRect(0, 0, width, height);
    const next = rng(footer ? 10817 : 80251);
    for (let y=1; y<height; y+=2) for (let x=1; x<width; x+=2) {
      if (rgba[(y * width + x) * 4 + 3] < 135 || next() < .14) continue;
      const tone = next();
      pen.globalAlpha = .45 + tone * .55;
      pen.fillStyle = tone > .9 ? '#a294ff' : '#eae6ee';
      const radius = .85 + next() * 1.25;
      pen.fillRect(x + next() - .5, y + next() - .5, radius, radius);
    }
    return {tile, width, height, wordWidth, size};
  }

  function drawNameTile(mark, centerY, offset, alpha) {
    if (!mark || alpha < .01) return;
    const origin = (w - mark.wordWidth) * .5 - mark.size * .16 - offset;
    const start = ((origin % mark.width) + mark.width) % mark.width - mark.width;
    ctx.globalAlpha = alpha;
    for (let x=start; x<w; x+=mark.width) ctx.drawImage(mark.tile, x, centerY - mark.height * .5);
    ctx.globalAlpha = 1;
  }

  const direction = angle => ({ angle, cos: Math.cos(angle), sin: Math.sin(angle) });

  function layout() {
    const nw = canvas.clientWidth, nh = canvas.clientHeight;
    if (!nw || !nh) return;
    const geometryChanged = nw !== w || nh !== h || !particles.length;
    w = nw; h = nh;
    mobile = w <= 740;
    viewportHero = heroLayout?.offsetHeight || h;
    const top = about.getBoundingClientRect().top;
    aboutStart = top + scrollY;
    aboutOpening = Math.max(0, aboutHeadingRow.getBoundingClientRect().top - top);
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
    const letters = sampleName();
    heroTile = makeNameTile(false);
    footerTile = makeNameTile(true);
    const count = mobile ? 5400 : 15400;
    const next = rng(27914);
    particles = Array.from({length: count}, (_, i) => {
      const u = (i + next()) / count;
      return {
        u,
        word: letters[Math.min(letters.length - 1, Math.floor(u * letters.length))],
        spread: (next() + next() + next() - 1.5) / 1.5,
        wind: next() * 2 - 1,
        ...direction(next() * Math.PI * 2),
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

  function aboutTarget(shift) {
    const badge = sealMark?.getBoundingClientRect();
    const centerY = badge ? badge.top + badge.height / 2 + shift : h * .55;
    if (!mobile) {
      return {
        x: badge ? badge.left + badge.width / 2 : w * .83,
        y: centerY,
        radius: badge ? sealMark.clientWidth * .36 : Math.min(95, w * .12)
      };
    }
    // Phones stack the badge under the copy. Give the dots their own lane
    // beside its visible SVG, not the full-width grid cell that contains it.
    const left = Math.max(w * .39, (badge?.right || 0) + 17);
    return {x: left, y: centerY, width: Math.max(1, w - Math.max(22, w * .07) - left)};
  }

  function aboutPoint(target, d) {
    if (!mobile) return [
      target.x + d.cos * d.radius * target.radius,
      target.y + d.sin * d.radius * target.radius, .70
    ];
    const strand = (d.tone >= .5 ? 1 : -1);
    const wave = Math.sin(d.u * Math.PI * 2.4) * Math.sin(Math.PI * d.u);
    const spread = Math.min(22, target.width * .12);
    return [target.x + d.u * target.width,
      target.y + strand * wave * spread + d.spread * 11, .70];
  }

  function drawEntrance(timestamp, elapsed, bounds, shift, ready) {
    const gather = ease(gatherAt, formAt, elapsed);
    const form = ready ? ease(formAt, introDuration, elapsed) : 0;
    const spark = mix(.12, .95, ease(gatherAt * .6, formAt, elapsed));
    const spin = (timestamp * .002) % (2 * Math.PI);
    const cx = bounds.left + bounds.width * .5;
    const cy = bounds.top + shift + bounds.height * .51;
    const span = Math.min(w * .46, bounds.width * .80);
    const rise = Math.min(h * .36, bounds.height * .70);
    for (const d of particles) {
      // Start with scattered grains, then feed the same points into the storm.
      const presence = mix(ease(d.tone - .09, d.tone + .015, spark), 1, form);
      if (presence <= .002) continue;
      const arm = Math.floor(d.tone * 3) * (2 * Math.PI / 3);
      const angle = arm + spin + d.radius * 5.2 + d.spread * 1.9;
      const radius = (.12 + d.radius * .88) * (1 + .19 * Math.sin(angle * 3 + d.angle));
      const freeX = w * (.05 + .90 * d.u) + d.cos * Math.sin(spin + d.angle) * w * .041;
      const freeY = h * (.14 + .70 * d.radius) + d.sin * h * .077;
      const vortexX = cx + Math.cos(angle) * span * radius;
      const vortexY = cy + Math.sin(angle) * rise * radius + d.spread * rise * .43;
      const ink = ready ? portraitInk[Math.floor(d.u * portraitInk.length)] : null;
      const x = mix(mix(freeX, vortexX, gather), ink ? bounds.left + bounds.width * ink[0] : cx, form);
      const y = mix(mix(freeY, vortexY, gather), ink ? bounds.top + shift + bounds.height * ink[1] : cy, form);
      const light = ink ? .055 + Math.pow(ink[2], 1.21) * 1.06 : 1;
      ctx.globalAlpha = cut(presence * (.37 + d.brightness * .63) * mix(.55 + .28 * gather, light, form));
      ctx.fillStyle = d.tone < mix(.14, .055, form) ? '#9e91fb' : '#f1eeeb';
      const size = d.size * mix(.77 + .40 * gather, 1.07, form);
      ctx.fillRect(x, y, size, size);
    }
    ctx.globalAlpha = 1;
    canvas.dataset.heroIntro = elapsed < gatherAt ? 'loose' : elapsed <= formAt || !ready ? 'storm' : 'forming';
    return form;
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
      motionY = null;
      previousFrame = 0;
      heroStarted = footerStarted = null;
      delete canvas.dataset.heroMarquee;
      delete canvas.dataset.footerMarquee;
      delete canvas.dataset.aboutShape;
      delete canvas.dataset.aboutArrival;
      intro = null;
      root.classList.remove(bootClass);
      delete canvas.dataset.heroIntro;
      canvas.dataset.phase = 'still';
      return;
    }

    // Follow native scrolling with a short, frame-rate independent settle.
    // Large jumps (anchors, Home, End) should land immediately.
    const actualY = scrollY;
    const delta = actualY - (motionY ?? actualY);
    const dt = Math.min(48, Math.max(1, timestamp - previousFrame));
    motionY = motionY === null || Math.abs(delta) < .35 || Math.abs(delta) > h * .8
      ? actualY : motionY + delta * (1 - Math.exp(-dt / 45));
    previousFrame = timestamp;
    if (motionY !== actualY) schedule();
    const y = motionY;
    const shift = actualY - y;
    const p = y / viewportHero;
    const fade = ease(.25, .51, p);
    const animatedPortrait = photoOk();
    intro = advanceIntro(intro, timestamp, animatedPortrait);
    if (intro) {
      const form = drawEntrance(timestamp, intro.elapsed, picture.getBoundingClientRect(), shift, animatedPortrait);
      if (animatedPortrait) {
        // Keep the bitmap dark until the grains already read as the portrait.
        hero.style.setProperty('--portrait-solid', ((mobile ? .27 : .17) * ease(.76, 1, form)).toFixed(3));
        root.classList.remove(bootClass);
      }
      canvas.dataset.phase = 'hero';
      if (!document.hidden) schedule();
      return;
    }
    delete canvas.dataset.heroIntro;
    const portraitBase = animatedPortrait ? (mobile ? .27 : .17) : 1;
    hero.style.setProperty('--portrait-solid', ((1 - fade) * portraitBase).toFixed(3));
    root.classList.remove(bootClass);
    hero.style.setProperty('--copy-solid', (1 - ease(.37, .71, p)).toFixed(3));
    const fromPortrait = ease(.25, .43, p);
    const intoName = ease(.43, .68, p);
    const dissolve = ease(.76, 1.04, p);
    const arrive = ease(.77, mobile ? 1.12 : 1.15, p);
    const handoff = ease(1.16, handoffEnd, p);
    canvas.dataset.phase = p < .25 ? 'hero' : p < .43 ? 'portrait' : p < .62 ? 'assemble' : p < .82 ? 'name' : p < 1.12 ? 'scatter' : p < handoffEnd ? (mobile ? 'wave' : 'seal') : 'rail';
    if (p >= handoffEnd) {
      heroStarted = null;
      delete canvas.dataset.heroMarquee;
      drawJourney(y, shift, timestamp);
      return;
    }
    footerStarted = null;
    delete canvas.dataset.footerMarquee;
    if (p >= 1.16) canvas.dataset.journey = 'About';
    else delete canvas.dataset.journey;
    delete canvas.dataset.journeyDots;
    delete canvas.dataset.signatureFlow;
    root.classList.remove('journey-end');
    if (p < .25 && !animatedPortrait) return;

    const portrait = picture.getBoundingClientRect();
    const target = aboutTarget(shift);
    if (p >= .77) {
      canvas.dataset.aboutShape = mobile ? 'wave' : 'sphere';
      canvas.dataset.aboutArrival = arrive.toFixed(3);
    } else {
      delete canvas.dataset.aboutShape;
      delete canvas.dataset.aboutArrival;
    }
    const stride = mobile ? 3 : 4;
    const journeyShade = activeStyle(y + h * .55);
    const lineY = h * mix(.705, .455, ease(.27, .65, p));
    // Pin the band to About's real top padding: it must never cross into
    // the black hero or cover the About heading as the page scrolls.
    const greyTop = aboutStart - actualY;
    const wordY = greyTop + aboutOpening * .52;
    const entering = ease(.12, .34, (h - wordY) / h);
    const nameOpacity = heroTile ? entering * ease(.49, .68, p) * (1 - ease(.78, 1.02, p)) : 0;
    if (nameOpacity > .01) {
      heroStarted ??= timestamp;
      const offset = (timestamp - heroStarted) * (mobile ? .032 : .046) + (p - .49) * w * .8;
      const top = Math.max(0, greyTop);
      const bottom = Math.min(h, greyTop + aboutOpening);
      if (bottom > top) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, top, w, bottom - top);
        ctx.clip();
        drawNameTile(heroTile, wordY, offset, nameOpacity);
        ctx.restore();
      }
      canvas.dataset.heroMarquee = offset.toFixed(1);
      schedule();
    } else {
      heroStarted = null;
      delete canvas.dataset.heroMarquee;
    }
    const energy = Math.sin(Math.PI * dissolve);
    const fall = ease(.73, 1.05, p) * (1 - arrive) * h * .19;
    const show = (animatedPortrait ? 1 : ease(.25, .38, p));
    const photoPhase = (1 - ease(.24, .45, p));
    // Progressively thin the same cloud, leaving enough particles for readable letters.
    const thinning = ease(.28, .48, p);
    const cursor = over && pointer ? pointer : null;
    const tintThreshold = mix(.055, .1, fromPortrait);
    const burstPhase = p * 5.2;

    for (let i = 0; nameOpacity < .997 && i < particles.length; i++) {
      const d = particles[i];
      const carried = i % stride === 0;
      const presence = i % 2 && thinning > 0 ? ease(thinning - .10, thinning + .01, d.tone) : 1;
      if (presence < .015 && (!carried || handoff === 0)) continue;
      const inkIndex = Math.floor(d.u * portraitInk.length);
      const ink = portraitInk[inkIndex] || [d.u, .56 + d.spread * .2, .67];
      const lineX = w * d.u;
      let x = mix(portrait.left + portrait.width * ink[0], lineX, fromPortrait);
      let py = mix(portrait.top + shift + portrait.height * ink[1], lineY + d.spread * 6, fromPortrait);
      if (cursor && p < .35) {
        const dx = x - cursor.x, dy = py - cursor.y;
        const dist = Math.hypot(dx, dy);
        if (dist > .1 && dist < 115) {
          const push = 32 * Math.pow(1 - dist / 115, 1.6) * photoPhase;
          x += dx / dist * push;
          py += dy / dist * push;
        }
      }
      const [wx, wy] = d.word || [d.u, d.spread * h * .12];
      x = mix(x, wx * w, intoName);
      py = mix(py, wordY + wy, intoName);
      if (energy > .001) {
        x += d.wind * w * .23 * energy;
        py += fall * (.65 + d.radius * .7) + d.spread * h * .26 * energy + energy * Math.sin(d.angle + burstPhase) * h * .09;
      }
      if (arrive > 0) {
        const [tx, ty] = aboutPoint(target, d);
        x = mix(x, tx, arrive);
        py = mix(py, ty, arrive);
      }
      if (x < -2 || py < -2 || x > w + 2 || py > h + 2) continue;
      const shadow = activeStyle(py + y);
      const faceLight = fromPortrait === 1 ? 1 : mix(.055 + Math.pow(ink[2], 1.21) * 1.06, 1, fromPortrait);
      const tint = d.tone < tintThreshold;
      const alpha = show * faceLight * (.37 + d.brightness * .63) * (1 - .3 * energy) * presence * (1 - nameOpacity);
      const carryAlpha = carried ? (d.brightness * .67 + .31) * .70 : 0;
      const size = mix(1.19 - photoPhase*.12 + (.24 - d.brightness * .19) * energy, mobile ? .78 : .83, handoff) * d.size;
      // One mark per particle: thin into the journey without superimposing a
      // second cloud or snapping to a differently positioned seal.
      ctx.globalAlpha = cut(alpha * (1 - handoff) + carryAlpha * handoff);
      if (ctx.globalAlpha < .012) continue;
      ctx.fillStyle = handoff > d.brightness
        ? journeyColor(d, journeyShade)
        : tint ? (shadow ? '#5649be' : '#9e91fb') : (shadow ? '#282637' : '#f1eeeb');
      ctx.fillRect(x, py, size, size);
    }
    ctx.globalAlpha = 1;
    if (intro && !document.hidden) schedule();
  }

  function measureRoute() {
    const maxY = Math.max(viewportHero * 1.8, root.scrollHeight - root.clientHeight);
    const first = { label:'About', shape:'about', y:viewportHero * handoffEnd, el:seal };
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
  function journeyColor(d, shade) {
    return d.tone < .23 ? (shade ? '#6656c5' : '#aca0ff') : (shade ? '#45424b' : '#e4dee8');
  }

  function drawJourney(y, shift, timestamp) {
    if (route.length < 2) return;
    let index = 0;
    while (index < route.length - 2 && y >= route[index+1].y) index++;
    const a = route[index], b = route[index+1];
    const segment = cut((y - a.y) / Math.max(1, b.y - a.y));
    const t = ease(.19, .99, segment);
    const bloom = Math.sin(Math.PI * t);
    const isEnding = b.shape === 'letters';
    const signatureRect = isEnding ? signature?.getBoundingClientRect() : null;
    const writingName = Boolean(signatureRect && signatureRect.top < h);
    const nameFlow = writingName ? cut((h - signatureRect.top - shift) / Math.max(1, signatureRect.height)) : 0;
    const footerOpacity = writingName && footerTile ? ease(0, .72, nameFlow) : 0;
    if (writingName && footerTile) {
      footerStarted ??= timestamp;
      const center = Math.min(signatureRect.top + shift + signatureRect.height * .58,
        h - Math.max(mobile ? 104 : 132, signatureRect.height * .53));
      const offset = (timestamp - footerStarted) * (mobile ? .027 : .040) + nameFlow * w * .19;
      drawNameTile(footerTile, center, offset, footerOpacity);
      canvas.dataset.signatureFlow = nameFlow.toFixed(3);
      canvas.dataset.footerMarquee = offset.toFixed(1);
      schedule();
    } else {
      footerStarted = null;
      delete canvas.dataset.footerMarquee;
      delete canvas.dataset.signatureFlow;
    }
    root.classList.toggle('journey-end', Boolean(writingName && footerTile));
    canvas.dataset.journey = (t >= .5 ? b : a).label;
    const width = mobile ? w * .72 : w * .62;
    const depth = mobile ? h * .155 : h * .18;
    const orbitX = w * (mobile ? .52 : .77);
    const orbitY = h * (mobile ? .26 : .39);
    const target = a.shape === 'about' ? aboutTarget(shift) : null;
    if (target) {
      canvas.dataset.aboutShape = mobile ? 'wave' : 'sphere';
      canvas.dataset.aboutArrival = '1.000';
    } else {
      delete canvas.dataset.aboutShape;
      delete canvas.dataset.aboutArrival;
    }
    const spin = y / h;
    const phi = spin * .76;
    const bottom = h * (mobile ? .79 : .75);
    const shade = activeStyle(y + h * .55);
    const seamY = h * .47 + Math.sin(spin * .9) * h * .06;

    function position(stop, d) {
      const x = w * (.06 + d.u * .88);
      const arc = d.angle + phi * .61;
      const v = d.wind;
      if (stop.shape === 'about') return aboutPoint(target, d);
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
      return [x, bottom, .4];
    }

    let painted = 0;
    const stride = mobile ? 3 : 4;
    for (let i = 0; footerOpacity < .997 && i < particles.length; i += stride) {
      const d = particles[i];
      const from = position(a, d);
      let px, py, alpha;
      if (isEnding) {
        px = from[0] - footerOpacity * w * .23;
        py = from[1] + footerOpacity * (signatureRect ? signatureRect.top - from[1] : 0);
        alpha = from[2] * (1 - footerOpacity);
      } else {
        const to = position(b, d);
        px = mix(from[0], to[0], t) + d.wind * bloom * w * .082;
        py = mix(from[1], to[1], t) + Math.sin(d.angle + phi) * bloom * h * .064;
        alpha = mix(from[2], to[2], t);
      }
      if (px < 0 || py < 0 || px > w || py > h || alpha < .015) continue;
      ctx.fillStyle = journeyColor(d, shade);
      ctx.globalAlpha = (d.brightness * .67 + .31) * alpha;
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
  function photoLoaded() {
    try { portraitInk = samplePortrait(); } catch { portraitInk = []; }
    photoFailed = !photoOk();
    schedule();
  }
  if (picture?.complete) photoLoaded();
  else {
    picture?.addEventListener('load', photoLoaded, { once: true });
    picture?.addEventListener('error', photoLoaded, { once: true });
  }
  hero.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse' || stopped()) return;
    pointer = {x:e.clientX,y:e.clientY}; over = true; schedule();
  },{passive:true});
  hero.addEventListener('pointerleave', () => { over = false; schedule(); });
  document.addEventListener('visibilitychange', () => {
    if (!intro) return;
    intro.last = null;
    if (!document.hidden) schedule();
  });
  addEventListener('scroll', schedule, { passive: true });
  addEventListener('resize', refresh, { passive: true });
  addEventListener('portfolio-motion', refresh);
  addEventListener('portfolio-layout', refresh);
  reduced.addEventListener('change', refresh);
  contrast.addEventListener('change', refresh);
  if ('ResizeObserver' in window) new ResizeObserver(refresh).observe(document.querySelector('main'));
  refresh();
})();
