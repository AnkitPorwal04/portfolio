'use strict';

(() => {
  const root = document.documentElement;
  const cinematic = matchMedia('(min-height: 620px)');
  const still = () => root.classList.contains('still') || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const decks = [];
  const clamp = v => Math.min(1, Math.max(0, v));
  const make = (tag, cls, value) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (value !== undefined) node.textContent = value;
    return node;
  };
  const svgNS = 'http://www.w3.org/2000/svg';
  function ink(parent, name, attrs) {
    const e = document.createElementNS(svgNS,name);
    for (const [k,v] of Object.entries(attrs)) e.setAttribute(k,v);
    parent.append(e);
    return e;
  }
  function art(host, count, isWork, flow) {
    const color = ['#9b91fe','#73ddbd','#7eaaff','#e099e4','#a09afa','#f0ba9a'][count % 6];
    const svg = ink(host,'svg',{viewBox:'0 0 500 320','aria-hidden':'true'});
    for (let i=0;i<24;i++) {
      ink(svg,'path',{d:'M0 '+i*16+' H500 M'+i*24+' 0 V320',stroke:color,'stroke-opacity':'.085',fill:'none'});
    }
    const group=ink(svg,'g',{class:'scene-ink'});
    const n=isWork?4:6;
    const pattern=count%n;
    for(let i=0;i<7;i++){
      const y=58+i*34;
      let d;
      if(pattern===0) d='M10 '+y+' C170 '+(y-55)+' 166 160 250 160 S380 '+(y+48)+' 490 '+y;
      else if(pattern===1) d='M'+(42+i*19)+' 55 h'+(282-i*20)+' v'+(190-i*23)+' H'+(42+i*19)+' Z';
      else if(pattern===2) d='M12 '+y+' Q130 '+(y-51)+' 250 '+(y+5)+' T487 '+(y-22);
      else if(pattern===3) d='M0 '+y+' h'+(100+i*38)+' l20 -25 28 52 35 -83 31 55 H500';
      else if(pattern===4) d='M18 '+y+' C175 '+(295-y)+' 342 '+y+' 482 '+(295-y);
      else d='M250 160 m'+(-36-i*15)+' 0 a'+(36+i*15)+' '+(36+i*15)+' 0 1 0 '+(72+i*30)+' 0 a'+(36+i*15)+' '+(36+i*15)+' 0 1 0 '+(-72-i*30)+' 0';
      ink(group,'path',{d,fill:'none',stroke:color,'stroke-width': i===3 ? 2.1 : 1.1,'stroke-opacity':.25+(i%4)*.17});
    }
    for(let i=0;i<30;i++){
      const x=(i*107+71)%476+12, y=(i*53+47)%280+20;
      ink(group,'circle',{cx:x,cy:y,r:i%5===0?2.8:1.15,fill:color,opacity:.25+(i%6)*.11});
    }
    if(flow?.length){
      const labels=ink(svg,'g',{class:'scene-schematic'});
      for(const [i,text] of flow.entries()){
        const x=250+(i%2===0?-1:1)*113,y=88+Math.floor(i/2)*125;
        const rect={x:x-84,y:y-19,width:168,height:38,rx:8};
        ink(labels,'rect',{...rect,fill:'#161524','fill-opacity':'.94',stroke:color,'stroke-opacity':'.55'});
        const tag=ink(labels,'text',{x,y:y+4,'text-anchor':'middle',fill:'#f2eef9'});
        tag.textContent=text;
      }
    }
  }
  function createDeck(list, entries, type) {
    if (!list || !entries.length) return;
    const isWork = type === 'project', isProcess = type === 'process';
    const host = make('div', 'scroll-scene ' + type + '-scene');
    const stage = make('div','scene-stage');
    const frame = make('div','scene-frame'), copy = make('div','scene-copy'), image=make('div','scene-visual');
    stage.setAttribute('aria-label', isWork?'Project gallery':isProcess?'How I review a run':'What I do, chapter by chapter');
    const tag=make('p','scene-kicker',isWork?'Projects I’ve built':isProcess?'How I review a run':'From a real issue to a reliable score.');
    const number=make('span','scene-number');
    number.setAttribute('aria-hidden','true');
    const headline=make('h3','scene-title');
    const detail=make('p','scene-description');
    const meta=make('p','scene-meta');
    const open=make('button','scene-open outline','Open project');
    open.type='button';open.hidden=!isWork;
    copy.append(headline,meta,detail,open);
    image.setAttribute('aria-hidden','true');
    const label=make('div','scene-image-label','System sketch');
    image.append(label);
    frame.append(copy,image);
    const bar=make('div','scene-steps');
    bar.setAttribute('role','group');
    bar.setAttribute('aria-label',isWork?'Jump between projects':isProcess?'Jump between review steps':'Jump between capabilities');
    const skip=make('a','scene-skip','Skip to the next section');
    skip.href=isWork?'#building':isProcess?'#work':'#process';
    stage.append(make('div','scene-heading'),frame,bar,skip);
    stage.firstElementChild.append(tag,number);
    host.append(stage);
    list.insertAdjacentElement('beforebegin',host);
    list.classList.add('scene-fallback');

    let selected = -1;
    const choose=(index) => {
      const cur = entries[index];
      if (index === selected) return;
      selected = index;
      host.dataset.slide = String(index+1);
      headline.textContent = cur.name;
      detail.textContent = cur.desc;
      meta.textContent = cur.meta;
      number.textContent = String(index+1).padStart(2,'0')+' / '+String(entries.length).padStart(2,'0');
      image.replaceChildren(label); art(image,index,isWork,cur.item ? projects[cur.item.dataset.project]?.flow : null);
      label.textContent = cur.meta || 'AI infrastructure';
      for (const [i,t] of buttons.entries()) t.setAttribute('aria-pressed',String(i===index));
      frame.classList.remove('scene-enter'); void frame.offsetWidth; frame.classList.add('scene-enter');
    };
    const buttons=entries.map((item,i)=>{
      const b=make('button','scene-step');b.type='button';b.setAttribute('aria-label',item.name);b.append(make('small',null,String(i+1).padStart(2,'0')),make('span',null,item.name));
      b.addEventListener('click',()=>{
        choose(i);
        if(!cinematic.matches||still()) return;
        const runway=Math.max(0,host.offsetHeight-stage.offsetHeight);
        const y=scrollY+host.getBoundingClientRect().top+(i+.5)*runway/entries.length-12;
        window.scrollTo({top:y,behavior:'instant'});
      });
      bar.append(b);return b;
    });
    open.addEventListener('click',()=>{ if(isWork && selected>=0) entries[selected].item.click(); });
    bar.addEventListener('keydown',e=>{
      const index=buttons.indexOf(e.target);
      if(index<0||!['ArrowRight','ArrowLeft','Home','End'].includes(e.key))return;
      e.preventDefault();
      const i=e.key==='Home'?0:e.key==='End'?buttons.length-1:(index+(e.key==='ArrowRight'?1:-1)+buttons.length)%buttons.length;
      buttons[i].focus({preventScroll:true});buttons[i].click();
    });
    choose(0);
    decks.push({host,stage,render(){
      if(!cinematic.matches||still()) return;
      const pos=12-host.getBoundingClientRect().top;
      const total=Math.max(1,host.offsetHeight-stage.offsetHeight);
      const p=clamp(pos/total);
      host.style.setProperty('--scene-progress',p.toFixed(3));
      const index=Math.min(entries.length-1,Math.floor(p * entries.length));
      host.style.setProperty('--scene-local',clamp(p*entries.length-index).toFixed(3));
      choose(index);
    }});
  }
  const service=document.querySelector('.service-grid');
  const project=document.querySelector('.project-list');
  if(service){
    const intro=service.parentElement.querySelector(':scope > .display');
    intro?.classList.add('scene-fallback');
    createDeck(service,[...service.querySelectorAll('article')].map(item=>({name:item.querySelector('h4').textContent,desc:item.querySelector('p').textContent,meta:''})),'service');
  }
  if(project){
    for(const e of project.parentElement.querySelectorAll(':scope > .display, :scope > .lede'))e.classList.add('scene-fallback');
    createDeck(project,[...project.querySelectorAll('[data-project]')].map(item=>({name:item.querySelector('strong').textContent,desc:item.querySelector('span span').textContent,meta:[...item.querySelector('.row-meta').childNodes].filter(n=>n.nodeType===3).map(n=>n.textContent.trim()).join(' · '),item})),'project');
  }

  const process=document.querySelector('.process');
  if(process) {
    process.id='process';
    const steps = [
      'Turn the issue into observable behavior so a green result means something.',
      'Pin dependencies and check that a clean run starts from the same baseline.',
      'Look for meaningful assertions, edge cases and regressions before grading the patch.',
      'Run the patch and the same verifier in the isolated environment.',
      'Compare the test result with what the agent actually saw and did.',
      'Record what the evidence supports and what the run cannot tell us.'
    ];
    const list=process.querySelector('ol');
    process.querySelector('h3')?.classList.add('scene-fallback');
    createDeck(list,[...list.children].map((item,i)=>({name:item.textContent,desc:steps[i],meta:''})),'process');
  }
  let lastMode;
  let framePending=0;
  function update(){
    framePending=0;
    const active = !still() && cinematic.matches;
    if(active !== lastMode){
      lastMode = active;
      root.classList.toggle('cinema-ready', active);
      dispatchEvent(new Event('portfolio-layout'));
    }
    for(const deck of decks)deck.render();
  }
  function schedule(){ if(!framePending) framePending=requestAnimationFrame(update); }
  addEventListener('scroll',schedule,{passive:true});
  addEventListener('resize',schedule,{passive:true});
  addEventListener('portfolio-motion',schedule);
  cinematic.addEventListener('change',schedule);
  schedule();

  const lab = document.querySelector('.lab-grid');
  if(!lab) return;
  const panels=[...lab.querySelectorAll(':scope > .module')];
  const stats=['Router replay','Trace review'];
  lab.classList.add('lab-accordion');
  const paneState=panels.map((panel,i)=>{
    const button=make('button','lab-toggle');
    const inner=make('div','lab-content');
    inner.id='lab-pane-'+(i+1);
    button.type='button';button.setAttribute('aria-controls',inner.id);
    button.append(make('small',null,String(i+1).padStart(2,'0')),make('span',null,stats[i]),make('b',null,'+'));
    inner.append(...[...panel.childNodes]);panel.append(button,inner);
    button.addEventListener('click',()=>setLab(i));
    return {button,inner,panel};
  });
  function setLab(i){
    for(const [index,{button,inner,panel}] of paneState.entries()){
      const open=index===i;
      panel.dataset.open=String(open);
      button.setAttribute('aria-expanded',String(open));
      inner.hidden=!open;
    }
  }
  const linkLab=()=>{if(location.hash==='#inspect')setLab(1);};
  addEventListener('hashchange',linkLab);
  setLab(location.hash==='#inspect'?1:0);
})();
