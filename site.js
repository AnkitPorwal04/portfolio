'use strict';
const $ = id => document.getElementById(id);
const el = (tag,text) => Object.assign(document.createElement(tag),{textContent:text});
const root = document.documentElement;
const chapters = [...document.querySelectorAll('.chapter')];
const rail = document.querySelector('.rail');
const menu = $('menu');
const caseStudy = $('case');
const menuTriggers=[...document.querySelectorAll('.menu-trigger')];
const sectionNav={
 top:['Home','Start here'],about:['About','Who I am'],services:['Services','What I do'],
 work:['Work','Four projects'],building:['Lab','Hands-on demos'],experience:['Experience','Since 2024'],
 motto:['Motto','A rule I work by'],writing:['Writing','Field notes on AI'],
 questions:['Questions','Ask about my work'],contact:['Contact','Get in touch']
};
const sectionLink = (section,i,inMenu) => {
  const a=el('a', '');
  const label=section.dataset.label;
  a.href='#'+(section.id||'top');
  a.setAttribute('aria-label',label);
  if(inMenu) {
    const [title,detail]=sectionNav[section.id||'top'];
    const cue=el('span',detail+' ↗');cue.className='menu-cue';cue.setAttribute('aria-hidden','true');
    a.setAttribute('aria-label',title);
    a.append(el('small','('+String(i).padStart(2,'0')+')'),el('span',title),cue);
  }
  else a.append(el('span',label));
  return a;
};
const railLinks=chapters.map((s,i)=>sectionLink(s,i,false));
rail.append(...railLinks);
const ticks = chapters.map(()=>document.createElement('i'));
document.querySelector('.mobile-ticks')?.append(...ticks);
const menuLinks=chapters.map((s,i)=>sectionLink(s,i,true));
$('menu-links').append(...menuLinks);
const menuHistoryKey = 'portfolioMenu';
const menuInHistory = () => history.state?.[menuHistoryKey] === true;

function setMenuView(open) {
  if (open === menu.open) return;
  if (open) {
    menu.showModal();
    drawMenuGlobe();
  } else {
    menu.close();
  }
  for (const button of menuTriggers) button.setAttribute('aria-expanded', String(open));
}

function dismissMenu() {
  setMenuView(false);
  if (menuInHistory()) history.back();
}

for (const button of menuTriggers) button.addEventListener('click', () => {
  if (menu.open) return;
  if (!menuInHistory()) {
    try { history.pushState({ ...history.state, [menuHistoryKey]: true }, ''); }
    catch { /* The menu can still open if history is unavailable. */ }
  }
  setMenuView(true);
});
menu.addEventListener('cancel', event => {
  event.preventDefault();
  dismissMenu();
});
menu.querySelector('.menu-dismiss').addEventListener('submit', event => {
  event.preventDefault();
  dismissMenu();
});
const syncMenu = () => setMenuView(menuInHistory());
addEventListener('popstate', syncMenu);
addEventListener('pageshow', syncMenu);

menu.addEventListener('click', event => {
  const link = event.target.closest('a');
  if (!link?.hash || link.origin !== location.origin || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const target = $(link.hash.slice(1));
  if (!target || !menuInHistory()) { setMenuView(false); return; }
  // Replace the temporary overlay entry with the chapter. Back returns to the
  // previous page position, rather than reopening a menu you already used.
  const { [menuHistoryKey]: _, ...pageState } = history.state;
  try { history.replaceState(pageState, '', link.href); }
  catch { setMenuView(false); return; }
  event.preventDefault();
  setMenuView(false);
  target.scrollIntoView({behavior: motionOff.matches ? 'instant' : 'smooth'});
  if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
  target.focus({preventScroll:true});
});
caseStudy.addEventListener('click',e=>{if(e.target!==caseStudy)return;const b=caseStudy.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)caseStudy.close();});
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
const motionOff={get matches(){return reducedMotion.matches||root.classList.contains('still');}};
let current, queued=false, progress=0;

function updateChapter() {
  const readingLine = innerHeight * .42;
  let active = 0;
  for (const [index, section] of chapters.entries()) {
    if (section.getBoundingClientRect().top <= readingLine) active = index;
  }
  return active;
}

function scrollUpdate(){
  queued=false;
  const next=updateChapter();
  if(next!==current){
    chapters[current]?.classList.remove('current');chapters[next].classList.add('current');
    railLinks[current]?.removeAttribute('aria-current');railLinks[next].setAttribute('aria-current','true');
    menuLinks[current]?.removeAttribute('aria-current');menuLinks[next].setAttribute('aria-current','location');
    ticks[current]?.classList.remove('is-here');ticks[next]?.classList.add('is-here');
    document.querySelector('.chapter-tag').textContent=chapters[next].dataset.label;
    current=next;
  }
  root.classList.toggle('scrolled',scrollY>innerHeight*.45);
  progress=Math.min(1,scrollY/Math.max(1,root.scrollHeight-innerHeight));
  root.style.setProperty('--scroll',progress.toFixed(4));
  if(!$('code-panel').hidden){$('progress').textContent=Math.round(progress*100)+'%';$('viewport').textContent=innerWidth+' × '+innerHeight;}
  if(!motionOff.matches) document.querySelector('.portrait').style.setProperty('--dy',Math.min(scrollY,innerHeight)*.12+'px');
}
const queueScroll=()=>{if(!queued){queued=true;requestAnimationFrame(scrollUpdate);}};
addEventListener('scroll',queueScroll,{passive:true});addEventListener('resize',queueScroll,{passive:true});scrollUpdate();
if('IntersectionObserver' in window){
  root.classList.add('js');
  const reveal = new IntersectionObserver((items,observer)=>items.forEach(item=>{
    if(item.isIntersecting){item.target.classList.add('shown');observer.unobserve(item.target);}
  }),{threshold:.12,rootMargin:'0px 0px -10px'});
  document.querySelectorAll('.reveal').forEach(n=>reveal.observe(n));
}
const hero=document.querySelector('.hero');
hero.addEventListener('pointermove',e=>{
  if(!motionOff.matches&&e.pointerType==='mouse') hero.style.setProperty('--dx',((e.clientX/innerWidth-.5)*15).toFixed(2)+'px');
},{passive:true});
hero.addEventListener('pointerleave',()=>hero.style.removeProperty('--dx'));
const clock = new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Kolkata',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
function time(){const n=new Date();for(const t of document.querySelectorAll('.clock')){t.textContent=clock.format(n)+' IST';t.dateTime=n.toISOString();}}
time();setInterval(time,15000);

// Simplified original continent outlines; sampled onto an orthographic sphere.
const land=[
 [[-168,66],[-142,70],[-122,73],[-105,69],[-89,77],[-63,72],[-57,53],[-76,45],[-75,36],[-82,24],[-98,19],[-82,10],[-79,8],[-98,15],[-120,33],[-128,49],[-156,59]],
 [[-81,11],[-69,12],[-48,1],[-33,-7],[-44,-24],[-58,-39],[-66,-56],[-73,-53],[-73,-32],[-80,-7]],
 [[-57,59],[-44,59],[-25,72],[-19,80],[-48,83],[-68,76]],
 [[-17,35],[-5,37],[12,33],[31,31],[43,12],[53,11],[43,0],[39,-17],[27,-35],[15,-30],[11,-12],[0,5],[-14,10]],
 [[-10,36],[-10,44],[5,51],[18,59],[20,71],[42,68],[62,70],[72,75],[95,78],[122,74],[143,72],[168,67],[180,65],[163,56],[145,51],[142,43],[130,38],[121,24],[110,10],[104,0],[99,10],[96,19],[88,21],[79,7],[71,20],[64,24],[54,27],[44,38],[32,40],[23,36],[10,45],[0,43]],
 [[112,-11],[136,-12],[143,-16],[152,-25],[153,-35],[138,-39],[116,-34],[113,-24]],
 [[47,-13],[50,-18],[47,-25],[44,-21]],[[130,32],[134,34],[140,42],[144,44],[142,36],[136,32]]
];
function inside(x,y,poly){
  let result=false;for(let a=0,b=poly.length-1;a<poly.length;b=a++){const [ax,ay]=poly[a],[bx,by]=poly[b];if((ay>y)!==(by>y)&&x<(bx-ax)*(y-ay)/(by-ay)+ax) result=!result;}return result;
}
const canvas=$('earth'), ctx=canvas.getContext('2d');
const rad=Math.PI/180, earth=[];
for(let lat=-75;lat<=81;lat+=3.2)for(let lon=-180;lon<180;lon+=3.2/Math.max(.29,Math.cos(lat*rad)))earth.push([lat*rad,lon*rad,land.some(poly=>inside(lon,lat,poly))]);
function globe(angle, pen = ctx){
 if(!pen)return;
 const cx=48,cy=48,r=44,tilt=.32;
 pen.clearRect(0,0,96,96);
 pen.beginPath();pen.arc(cx,cy,r,0,2*Math.PI);pen.strokeStyle='#8a878a85';pen.lineWidth=.6;pen.stroke();
 const project=(lat,lon)=>{
  const phi=lon-angle,y=Math.sin(lat),z=Math.cos(lat)*Math.cos(phi),x=Math.cos(lat)*Math.sin(phi);
  return [cx+x*r,cy-(y*Math.cos(tilt)-z*Math.sin(tilt))*r,z*Math.cos(tilt)+y*Math.sin(tilt)];
 };
 for(const [lat,lon,isLand] of earth){const [x,y,z]=project(lat,lon);if(z<0)continue;pen.fillStyle=isLand?(z>.4?'#b8b7b4':'#858482'):'#3a393c';const size=isLand?1.1:.49;pen.fillRect(x,y,size,size);}
 const [x,y,z]=project(28.46*rad,77.03*rad);
 if(z>0){pen.strokeStyle='#8b82fa';pen.beginPath();pen.arc(x,y,4.5,0,Math.PI*2);pen.stroke();pen.fillStyle='#a69eff';pen.beginPath();pen.arc(x,y,1.6,0,Math.PI*2);pen.fill();}
}
globe(68*rad);
function drawMenuGlobe(){ globe(68*rad,$('menu-earth').getContext('2d')); }
setInterval(()=>{if(!motionOff.matches&&current===0&&!document.hidden)globe(68*rad+Math.sin(performance.now()/6500)*.37);},125);
const examples={
 quick:['Hi!','System 1 · fast model','The greeting fixture is classified as a simple request.'],
 deep:['Write a Python implementation of merge sort and explain its complexity.','System 2 · advanced model','The coding fixture is classified as complex.'],
 fail:['Hi!','System 1 classification · System 2 generation','A simulated fast-model error sends generation to the advanced model. The original classification stays System 1.']
};
for(const b of document.querySelectorAll('[data-run]')) b.addEventListener('click',()=>{
  for(const [index,id] of ['lab-prompt','lab-route','lab-why'].entries()) $(id).textContent=examples[b.dataset.run][index];
  b.parentElement.querySelectorAll('button').forEach(a=>a.setAttribute('aria-pressed',String(a===b)));
});
const answers={
 work:'I build benchmark infrastructure for coding agents at Ethara AI. My personal projects explore model routing, retrieval, image generation and computer vision.',
 eval:'I start with a reproducible environment and behavior-focused tests. Then I compare the results with the trace to check what the model actually did.',
 code:'The selected work section has project notes and repository links. You can find more projects from the GitHub link in the footer.',
 contact:'Reach me by email or LinkedIn. Include a little about what you’re working on and what you’d like to discuss.'
};
for(const b of document.querySelectorAll('[data-question]'))b.addEventListener('click',()=>{
 $('answer').textContent=answers[b.dataset.question];
 b.parentElement.querySelectorAll('button').forEach(a=>a.setAttribute('aria-pressed',String(a===b)));
});
$('break-it').addEventListener('click',e=>{const b=e.currentTarget,open=$('motto-detail').hidden;$('motto-detail').hidden=!open;b.setAttribute('aria-expanded',String(open));b.textContent=open?'Reset':'Break it';});

const fine=matchMedia('(hover: hover) and (pointer: fine)');
const theme={router:['#25235e','#7e7aff'],rag:['#132d41','#5fd6fa'],image:['#3f2149','#f488cd'],vision:['#1a392d','#65e6ae']};
const svgns='http://www.w3.org/2000/svg';
function addSvg(parent,tag,attrs={}){
 const node=document.createElementNS(svgns,tag);
 for(const [key,val] of Object.entries(attrs))node.setAttribute(key,val);
 parent.append(node);return node;
}
function previewGraphic(key){
  const [bg,accent]=theme[key], svg=addSvg($('preview-art'),'svg',{viewBox:'0 0 400 250','aria-hidden':'true'});
  addSvg(svg,'rect',{width:400,height:250,fill:bg});
  for(let i=0;i<19;i++)addSvg(svg,'path',{d:'M0 '+i*14+' H400 M'+i*23+' 0 V250',stroke:accent,'stroke-opacity':.14,'stroke-width':.8});
  const shape=(d,w=2,opacity=.85)=>addSvg(svg,'path',{d,fill:'none',stroke:accent,'stroke-width':w,'stroke-opacity':opacity});
  if(key==='router'){
    for(let i=0;i<7;i++)shape(`M 0 ${65+i*20} C 105 ${20+i*35} 143 ${221-i*35} 195 125 S 296 ${25+i*23} 400 ${45+i*26}`,2,.52);
    for(const y of [51,125,198])addSvg(svg,'circle',{cx:352,cy:y,r:7,fill:accent});
  }else if(key==='rag'){
    for(let i=0;i<5;i++){addSvg(svg,'rect',{x:42+i*8,y:39+i*9,width:116,height:112,rx:7,fill:bg,stroke:accent,'stroke-opacity':.65});}
    for(let i=0;i<7;i++)shape(`M278 ${54+i*21} H${338+(i%3)*16}`,3,.7);
    shape('M185 126h61m-11-10 11 10-11 10');
  }else if(key==='image'){
    for(let i=0;i<10;i++)shape(`M0 ${80+i*15} Q52 ${6+i*20} 110 ${64+i*15} T228 ${72+i*14} T400 ${38+i*16}`,2,.62);
    addSvg(svg,'circle',{cx:310,cy:76,r:48,fill:'none',stroke:accent,'stroke-width':1.5});
  }else{
    shape('M57 74v-27h36m215 0h36v27m0 100v28h-36m-215 0H57v-28',3);
    shape('M88 146h44l14-27 18 46 25-84 22 61 15-13h80',2.5);addSvg(svg,'rect',{x:95,y:64,width:210,height:118,rx:12,fill:'none',stroke:accent,'stroke-opacity':.3});
  }
}
function hidePreview(){root.classList.remove('previewing');}
function movePreview(e){
  const half=Math.min(innerWidth*.28,400)/2, offset=e.clientX>innerWidth*.7?-75:105;
  $('preview').style.setProperty('--x',Math.max(half+12,Math.min(innerWidth-half-12,e.clientX+offset))+'px');
  $('preview').style.setProperty('--y',Math.max(126,Math.min(innerHeight-126,e.clientY))+'px');
}
for(const b of document.querySelectorAll('[data-project]')){
 const key=b.dataset.project, p=projects[key];
 b.addEventListener('pointerenter',e=>{
  if(!fine.matches||motionOff.matches||e.pointerType!=='mouse')return;
  $('preview-art').replaceChildren();previewGraphic(key);$('preview-key').textContent=p.type;movePreview(e);root.classList.add('previewing');
 });
 b.addEventListener('pointermove',movePreview,{passive:true});
 b.addEventListener('pointerleave',hidePreview);
 b.addEventListener('click',()=>{
  hidePreview();
  for(const [id,value] of Object.entries({'case-title':p.title,'case-type':p.type,'case-lead':p.lead,'case-body':p.body,'case-note-label':p.label,'case-note':p.note,'case-stack':p.stack})) $(id).textContent=value;
  $('pipeline').replaceChildren(...p.flow.map(t=>el('span',t)));
  $('case-repo').href='https://github.com/AnkitPorwal04/'+p.repo;
  $('case-repo').hidden=key==='image';
  $('case-video').hidden=key!=='router';
  caseStudy.showModal();
 });
}
addEventListener('scroll',hidePreview,{passive:true});
let lcp, cls, shifts=[];
if('PerformanceObserver' in window){
 try{new PerformanceObserver(list=>{for(const n of list.getEntries())lcp=n.startTime;}).observe({type:'largest-contentful-paint',buffered:true});}catch{}
 try{new PerformanceObserver(list=>{
   for(const n of list.getEntries())if(!n.hadRecentInput)shifts.push(n);
   let windowStart=-Infinity,last=-Infinity,windowScore=0;cls=0;
   for(const n of shifts){if(n.startTime-last>1000||n.startTime-windowStart>5000){windowStart=n.startTime;windowScore=0;}last=n.startTime;windowScore+=n.value;cls=Math.max(cls,windowScore);}
 }).observe({type:'layout-shift',buffered:true});}catch{}
}
const code=$('code-panel'),toggle=$('code-toggle');
const sourceButtons=[...document.querySelectorAll('[data-code-source]')];
const sourceMeta={
 grain:['particle renderer','A single field of dots moves from the portrait through each chapter and carries the name into right-to-left particle carousels in About and the footer.'],
 sand:['reading progress','Falling grains settle into a pile whose height tracks how far you’ve scrolled.']
};
let activeSource='grain', requestNo=0;
const sourceCache=new Map();
function loadCode(key){
 activeSource=key;
 const id=++requestNo;
 const [label,description]=sourceMeta[key];
 const viewer=$('live-code');
 viewer.textContent='Loading the renderer…';
 $('code-file').textContent=key+'.js / '+label;
 $('code-description').textContent=description;
 $('code-source-link').href='https://github.com/AnkitPorwal04/portfolio/blob/main/'+key+'.js';
 sourceButtons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.codeSource===key)));
 if(!sourceCache.has(key))sourceCache.set(key,fetch(key+'.js?v='+ (key==='grain'?'about-shapes':'flow')).then(r=>{
   if(!r.ok)throw new Error('Source unavailable');
   return r.text();
 }));
 sourceCache.get(key).then(source=>{
   if(id!==requestNo)return;
   const start=source.indexOf(key==='grain'?'  function draw(timestamp)':'  function draw(time)');
   const stop=source.indexOf(key==='grain'?'  function schedule()':'  function request()',start);
   viewer.textContent=(start>=0&&stop>start?source.slice(start,stop):source).trim();
 }).catch(()=>{
   sourceCache.delete(key);
   if(id===requestNo)viewer.textContent='Source could not be loaded. Use View full source.';
 });
}
sourceButtons.forEach(b=>b.addEventListener('click',()=>loadCode(b.dataset.codeSource)));
function setCode(open){
 code.hidden=!open;toggle.setAttribute('aria-expanded',String(open));root.classList.toggle('code-active',open);
 if(!open){toggle.focus();return;}
 loadCode(activeSource);
 $('lcp').textContent=Number.isFinite(lcp)?(lcp/1000).toFixed(2)+' s':'—';
 $('cls').textContent=Number.isFinite(cls)?cls.toFixed(3):'—';
 const bytes=performance.getEntriesByType('navigation').concat(performance.getEntriesByType('resource')).reduce((n,e)=>n+(e.transferSize||0),0);
 $('weight').textContent=bytes?Math.ceil(bytes/1024)+' KB':'—';
 $('elements').textContent=document.querySelectorAll('*').length.toLocaleString('en-IN');
 scrollUpdate();$('close-code').focus({preventScroll:true});
}
toggle.addEventListener('click',()=>setCode(code.hidden));
$('close-code').addEventListener('click',()=>setCode(false));
addEventListener('keydown',e=>{if(e.key==='Escape'&&!e.defaultPrevented&&!code.hidden&&!menu.open&&!caseStudy.open&&!$('display-settings').open)setCode(false);});
