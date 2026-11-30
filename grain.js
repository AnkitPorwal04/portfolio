'use strict';

(() => {
  const canvas = document.getElementById('grain-motion');
  const ctx = canvas.getContext('2d', {alpha: true});
  if (!ctx) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const stopped = () => reduced.matches || document.documentElement.classList.contains('still');
  const chapters = [...document.querySelectorAll('main > .chapter')];
  const hero = chapters[0];
  let width = 0, height = 0, ratio = 1, frame = 0, heroHeight = 1;
  let anchors = [];

  // Stable seeds: the same scroll position always produces the same shape.
  const random = (() => {
    let state = 19337;
    return () => ((state = (Math.imul(state,1664525) + 1013904223) >>> 0) / 4294967296);
  })();
  const seeds = Array.from({length: 440}, (_, i) => ({
    x: (i + random()) / 440,
    y: (random() + random() - 1),
    phase: random() * Math.PI * 2,
    brightness: .18 + .82 * random(),
    size: .48 + 1.28 * random(),
    violet: random() < .20
  }));
  const clamp = n => Math.max(0, Math.min(1,n));
  const ease = (a,b,n) => {
    const s = clamp((n-a)/(b-a));
    return s*s*(3-2*s);
  };
  function layout() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    if (!width || !height) return;
    ratio = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    ctx.setTransform(ratio,0,0,ratio,0,0);
    heroHeight = hero.offsetHeight || height;
    anchors = chapters.map(chapter => ({
      top: chapter.getBoundingClientRect().top + scrollY,
      light: chapter.classList.contains('light')
    }));
  }

  function toneAt(y) {
    const abs = scrollY + y;
    for (let i = anchors.length - 1; i >= 0; i--) {
      if (abs >= anchors[i].top) return anchors[i].light;
    }
    return false;
  }

  function draw() {
    frame = 0;
    ctx.clearRect(0,0,width,height);
    if (stopped() || !height || !width) return;
    const mobile = width <= 740;
    const passage = scrollY / heroHeight;
    const split = ease(.49,1.1,passage);
    const wave = ease(.025,.16,passage);
    const edge = width - (mobile ? 4 : 8);
    const guide = height * (.72 - .11*ease(.11,.66,passage));
    let nearest = null;
    for (const a of anchors.slice(1)) {
      const ypos = a.top - scrollY;
      if (ypos < 0 || ypos > height) continue;
      if (!nearest || Math.abs(ypos-height*.5) < Math.abs(nearest.y-height*.5)) nearest = {y:ypos};
    }
    const drift = scrollY/height;
    const scrollFraction = clamp(scrollY / Math.max(1, document.documentElement.scrollHeight - height));
    for (let i=0; i<seeds.length; i++) {
      const dot = seeds[i];
      if (mobile && i % 3 !== 0) continue;
      // First a horizontal band, then disperse it into a narrow stream on the right.
      const spread = 10 + 27*Math.sin(Math.PI * ease(.02,.65,passage));
      const startX = dot.x*width;
      const startY = guide + dot.y*spread + Math.sin(dot.x*10 + drift*6 + dot.phase*.42)*7;
      const edgeY = ((dot.x + drift*.085) % 1)*height;
      const edgeX = edge + (dot.y*13 + Math.sin(dot.phase + edgeY*.014 - drift*2.2)*3);
      const x = startX + (edgeX-startX)*split;
      const y = startY + (edgeY-startY)*split;
      if (x<0 || x>width || y<0 || y>height) continue;

      const joins = nearest ? Math.exp(-Math.pow((edgeY-nearest.y)/65,2)) : 0;
      const leading = Math.exp(-Math.pow((edgeY-height*(.12+.78*scrollFraction))/95,2));
      const pulse = .55 + .45*Math.sin(edgeY*.032 + drift*9 + dot.phase*.18);
      // The band's ends are feathered, so it never looks like a hard divider.
      const feather = Math.pow(Math.sin(dot.x*Math.PI),.52);
      const band = wave*feather*(.20 + .57*dot.brightness);
      const trail = (.062 + .44*leading + .45*joins)*pulse*dot.brightness;
      const alpha = (band*(1-split) + trail*split) * (mobile ? .72 : 1);
      if (alpha < .024) continue;

      const light = toneAt(y);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = dot.violet ? (light ? '#5145ab' : '#a99dff') : (light ? '#3d3c48' : '#f0efed');
      ctx.beginPath();
      ctx.arc(x,y,dot.size*(mobile?.78:1),0,Math.PI*2);
      ctx.fill();
    }
    ctx.globalAlpha=1;
  }

  function schedule(){
    if (!frame && !stopped()) frame = requestAnimationFrame(draw);
  }
  function refresh(){ layout(); schedule(); }
  addEventListener('scroll',schedule,{passive:true});
  addEventListener('resize',refresh,{passive:true});
  reduced.addEventListener('change',() => {
    if (stopped()) {
      if (frame) cancelAnimationFrame(frame);
      frame=0;
      ctx.clearRect(0,0,width,height);
    } else refresh();
  });
  addEventListener('portfolio-motion', refresh);
  if ('ResizeObserver' in window) new ResizeObserver(refresh).observe(document.querySelector('main'));
  refresh();
})();
