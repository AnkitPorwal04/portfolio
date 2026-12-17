'use strict';

(() => {
const root=document.documentElement;
const sys=matchMedia('(prefers-reduced-motion: reduce)');
const motionBox=document.getElementById('motion-setting');
const grainBox=document.getElementById('grain-setting');
const motion=()=>!root.classList.contains('still');
let customOff=false;
function applySettings(){
  root.classList.toggle('still',customOff||sys.matches);
  root.classList.toggle('no-grain',!grainBox.checked);
  motionBox.checked=motion();
  motionBox.disabled=sys.matches;
  dispatchEvent(new Event('portfolio-motion'));
}
motionBox.addEventListener('change',()=>{customOff=!motionBox.checked;applySettings();});
grainBox.addEventListener('change',applySettings);
sys.addEventListener('change',applySettings);
const settings=document.getElementById('display-settings');
const settingsButtons=['display-toggle','footer-settings'].map(id=>document.getElementById(id));
for(const button of settingsButtons) button.addEventListener('click',()=>{
  if(settings.open)return;
  settings.showModal();
  for(const b of settingsButtons)b.setAttribute('aria-expanded','true');
});
const portraitChoice=document.getElementById('portrait-setting');
const portraitImage=document.querySelector('.hero .portrait img');
const menuPortrait=document.querySelector('.menu-image img');
const contactPortrait=document.querySelector('.contact-title img');
const portraitStatus=document.getElementById('portrait-choice-status');
if(portraitChoice&&portraitImage){
  const options={navy:portraitImage.getAttribute('src'),original:portraitImage.dataset.originalSrc};
  const storageKey='portfolio.heroPortrait';
  let selected='navy',request=0;
  async function choosePortrait(next){
    const token=++request;
    portraitStatus.hidden=true;
    if(!Object.hasOwn(options,next))return;
    if(next===selected){
      try{localStorage.setItem(storageKey,next)}catch{}
      return;
    }
    try{
      const candidate=new Image();
      candidate.src=options[next];
      await candidate.decode();
      if(token!==request)return;
      for(const image of [portraitImage,menuPortrait,contactPortrait]){
        if(!image)continue;
        image.classList.toggle('portrait-preview',next==='navy');
        image.src=options[next];
      }
      selected=next;
      try{localStorage.setItem(storageKey,next)}catch{}
    }catch{
      if(token!==request)return;
      portraitChoice.value=selected;
      portraitStatus.textContent='That portrait could not load. The current one is still selected.';
      portraitStatus.hidden=false;
    }
  }
  try{if(localStorage.getItem(storageKey)==='original')portraitChoice.value='original'}catch{}
  if(portraitChoice.value!=='navy')choosePortrait(portraitChoice.value);
  portraitChoice.addEventListener('change',()=>choosePortrait(portraitChoice.value));
}
settings.addEventListener('close',()=>{for(const b of settingsButtons)b.setAttribute('aria-expanded','false');});
settings.addEventListener('click',event=>{
  if(event.target!==settings)return;
  const rect=settings.getBoundingClientRect();
  if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)settings.close();
});
applySettings();

function splitWords(target,wrapper){
  const walker=document.createTreeWalker(target,NodeFilter.SHOW_TEXT);
  const nodes=[];
  for(let n=walker.nextNode();n;n=walker.nextNode()) nodes.push(n);
  let index=0;
  for(const n of nodes){
    const output=new DocumentFragment();
    for(const token of n.textContent.match(/\S+|\s+/g)||[]){
      if(!token.trim()){output.append(token);continue;}
      const word=document.createElement('span');
      word.className=wrapper?'fx-word':'ink-word';
      if(wrapper){
        word.style.setProperty('--word',index);
        word.style.setProperty('--scatter-x',((index%2===0?-1:1)*(10+index%3*13))+'px');
        word.style.setProperty('--scatter-y',((index%3-1)*(14+index%4*6))+'px');
        word.style.setProperty('--scatter-r',((index%3-1)*(5+index%5))+'deg');
        const inner=document.createElement('span');inner.textContent=token;word.append(inner);
      }else word.textContent=token;
      output.append(word);index++;
    }
    n.replaceWith(output);
  }
}
for(const h of document.querySelectorAll('.hero-copy h1, .display, .process h3')){
  h.classList.add('fx-title');splitWords(h,true);
}
for(const p of document.querySelectorAll('.statement')) splitWords(p,false);
const textGroups=[...document.querySelectorAll('.statement')].map(el=>[el,[...el.querySelectorAll('.ink-word')]]);
const wash=[...document.querySelectorAll('.tone-wash')];
const career=[...document.querySelectorAll('.career-list li')];
const year=document.getElementById('career-year');
const caption=document.getElementById('career-caption');
let planned=false, selected=-1;
const clamp=f=>Math.max(0,Math.min(1,f));
function update(){
  planned=false;
  const h=innerHeight;
  for(const [block,words] of textGroups){
    const b=block.getBoundingClientRect();
    const p=motion()?clamp((h*.87-b.top)/(h*.44+b.height*.38)):1;
    for(let i=0;i<words.length;i++){
      words[i].style.setProperty('--lit',clamp((p*(words.length+5)-i)/5).toFixed(2));
    }
  }
  for(const pane of wash){
    const p=clamp((h*.9-pane.getBoundingClientRect().top)/(h*.68));
    pane.style.setProperty('--tone',Math.round(p*100)+'%');
  }
  const board=year.closest('.career').getBoundingClientRect();
  if(board.top<h&&board.bottom>0){
    let closest=0,distance=Infinity;
    for(let i=0;i<career.length;i++){
      const b=career[i].getBoundingClientRect();
      const d=Math.abs(b.top+b.height*.5-h*.5);
      if(d<distance){distance=d;closest=i;}
    }
    if(selected!==closest){
      selected=closest;year.textContent=career[closest].dataset.year;caption.textContent=career[closest].dataset.caption;
      year.classList.remove('year-in');
      if(motion()){void year.offsetWidth;year.classList.add('year-in');}
    }
  }
  drawMarks();
}
function queue(){if(!planned){planned=true;requestAnimationFrame(update);}}
addEventListener('scroll',queue,{passive:true});
addEventListener('resize',()=>{setTimeout(rebuildMarks,100);queue();},{passive:true});
addEventListener('portfolio-motion',queue);

const alpha='·_/+]}0#—';
if('IntersectionObserver' in window){
  const labels=new IntersectionObserver(items=>{
    for(const item of items){
      if(!item.isIntersecting)continue;
      labels.unobserve(item.target);
      if(!motion())continue;
      const title=item.target.querySelector('h2');
      const text=title.textContent, span=document.createElement('span');
      span.setAttribute('aria-hidden','true'); title.replaceChildren(span);
      title.setAttribute('aria-label',text);
      const started=performance.now();
      function next(now){
        const p=motion()?clamp((now-started)/480):1;
        span.textContent=[...text].map((c,i)=>!c.trim()||i<text.length*p?c:alpha[(i*3+Math.floor(p*20))%alpha.length]).join('');
        if(p<1)requestAnimationFrame(next);
        else title.textContent=text;
      }
      requestAnimationFrame(next);
    }
  },{threshold:.45});
  document.querySelectorAll('.section-line').forEach(n=>labels.observe(n));
}
const broke=document.getElementById('break-it');
const motto=broke.closest('.motto');
const mottoTitle=document.getElementById('motto-text');
const toast=document.getElementById('demo-toast');
let toastTimer=0;
function notice(message){
  clearTimeout(toastTimer);toast.textContent=message;toast.hidden=false;
  toastTimer=setTimeout(()=>toast.hidden=true,3100);
}
broke.addEventListener('click',()=>{
  const broken=broke.getAttribute('aria-expanded')==='true';motto.dataset.broken=String(broken);
  notice(broken?'Simulation: tests passed. Independent solve not verified.':'Simulation reset. No site settings changed.');
});
mottoTitle.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'&&motion())motto.classList.add('peek');});
mottoTitle.addEventListener('pointerleave',()=>motto.classList.remove('peek'));
document.getElementById('motto-code').addEventListener('click',()=>{
  const trigger=document.getElementById('code-toggle');
  if(trigger.getAttribute('aria-expanded')!=='true')trigger.click();
  else document.getElementById('close-code').focus();
});

const tabs=[...document.querySelectorAll('.writing-tabs [role=tab]')];
function activate(index,focus){
  tabs.forEach((tab,i)=>{
    const active=i===index;
    tab.setAttribute('aria-selected',String(active));tab.tabIndex=active?0:-1;
    document.getElementById(tab.getAttribute('aria-controls')).hidden=!active;
  });
  if(focus)tabs[index].focus();
}
tabs.forEach((t,i)=>{
  t.addEventListener('click',()=>activate(i,false));
  t.addEventListener('keydown',e=>{
    const dictionary={ArrowLeft:(i-1+tabs.length)%tabs.length,ArrowRight:(i+1)%tabs.length,Home:0,End:tabs.length-1};
    if(Object.hasOwn(dictionary,e.key)){e.preventDefault();activate(dictionary[e.key],true);}
  });
});
document.getElementById('guide-form').addEventListener('submit',e=>{
  e.preventDefault();
  const q=document.getElementById('guide-input').value.trim().toLowerCase();
  const route=/contact|talk|reach|email|hire|recruit|linkedin/.test(q)?'contact':/github|code|repo|source/.test(q)?'code':/agent|test|benchmark|eval|trace/.test(q)?'eval':/work|role|build|project|infra|router|rag/.test(q)?'work':null;
  if(route)document.querySelector('[data-question='+route+']').click();
  else document.getElementById('answer').textContent='I can answer common questions about Ankit’s work, evaluation, code, and how to get in touch. For anything else, use the contact links. Nothing was sent.';
});
const orb=document.querySelector('.contact-orb');
orb.addEventListener('pointermove',e=>{
  if(!motion()||e.pointerType!=='mouse')return;
  const r=orb.getBoundingClientRect();orb.style.setProperty('--orb-x',(e.clientX-r.left-r.width/2)*.13+'px');orb.style.setProperty('--orb-y',(e.clientY-r.top-r.height/2)*.13+'px');
});
orb.addEventListener('pointerleave',()=>{orb.style.removeProperty('--orb-x');orb.style.removeProperty('--orb-y');});

// Sample our own glyphs into stipple clouds, local to the metrics and footer.
const canvases=[];
const sig=document.getElementById('signature-canvas');
canvases.push({cv:sig,label:'Ankit Porwal',sign:true});
for(const stat of document.querySelectorAll('[data-dot-figures] strong')){
  const cv=document.createElement('canvas');cv.className='stat-dot';cv.setAttribute('aria-hidden','true');
  stat.parentElement.append(cv);canvases.push({cv,label:stat.textContent,stat});
}
function rebuildMarks(){
  const buffer=document.createElement('canvas'), bx=buffer.getContext('2d',{willReadFrequently:true});
  if(!bx)return;
  for(const item of canvases){
    const {cv,stat,sign,label}=item;
    if(stat){
      const font=getComputedStyle(stat);
      cv.style.width=stat.parentElement.clientWidth+'px';
      cv.style.height=Math.max(38,Math.ceil(parseFloat(font.fontSize)*1.24))+'px';
      cv.style.left=stat.offsetLeft+'px';cv.style.top=stat.offsetTop+'px';
    }
    const w=cv.clientWidth,h=cv.clientHeight;
    if(w<1||h<1)continue;
    const ratio=Math.min(devicePixelRatio||1,2);
    cv.width=Math.ceil(w*ratio);cv.height=Math.ceil(h*ratio);
    const cx=cv.getContext('2d');if(!cx)continue;cx.setTransform(ratio,0,0,ratio,0,0);
    buffer.width=w;buffer.height=h;
    bx.fillStyle='#fff';bx.textBaseline='alphabetic';
    let font=sign?Math.min(h*.97,w*.176):parseFloat(getComputedStyle(stat).fontSize);
    bx.font='750 '+font+'px "Helvetica Neue",Arial,sans-serif';
    if(sign&&bx.measureText(label).width>w*.98){font*=w*.98/bx.measureText(label).width;bx.font='750 '+font+'px "Helvetica Neue",Arial,sans-serif';}
    bx.textAlign=sign?'center':'left';bx.fillText(label,sign?w/2:0,sign?h*.86:h*.82);
    const image=bx.getImageData(0,0,w,h).data,points=[];
    const step=sign?(w<650?3:4):3;
    for(let y=1;y<h;y+=step)for(let x=0;x<w;x+=step) if(image[(y*w+x)*4+3]>120) points.push([x,y,((x*41+y*23)%101)/101]);
    Object.assign(item,{w,h,cx,points});
  }
}
function drawMarks(){
  for(const item of canvases){
    if(!item.cx)continue;
    const {cv,stat,sign,w,h,cx,points}=item,r=cv.getBoundingClientRect();
    if(r.bottom<0||r.top>innerHeight||!motion()){
      if(stat)stat.style.opacity='';
      if(sign)cv.parentElement.removeAttribute('data-ready');
      continue;
    }
    const p=clamp((innerHeight*(sign?1:.96)-r.top)/(innerHeight*(sign?.21:.32)));
    cx.clearRect(0,0,w,h);
    if(stat)stat.style.opacity=String(clamp((p-.52)*2.08));
    if(sign)cv.parentElement.setAttribute('data-ready','');
    const burst=sign?(1-p)*24:Math.sin(Math.PI*p)*21;
    for(const [x,y,v] of points){
      if(sign&&x/w>p+.12*v)continue;
      cx.globalAlpha=sign?(.37+.57*v):(.24+.67*v)*(1-clamp((p-.58)*2.3))*clamp(p*5);
      cx.fillStyle=v>.83?'#9185fc':'#e2ddd9';
      const sx=x+Math.sin(y*2.2+x*.57)*burst,sy=y+(v-.46)*burst;
      const size=.78+v*1.19;
      cx.fillRect(sx,sy,size,size);
    }
    cx.globalAlpha=1;
  }
}
root.classList.add('motion-ready');
rebuildMarks();queue();
})();
