/* Particle scenes for the contribution archive. Same seeded canvas-grain language
 * as grain.js, with an upstream merge glyph rather than a portrait. */
'use strict';
(() => {
 const root=document.documentElement, sys=matchMedia('(prefers-reduced-motion: reduce)'), forced=matchMedia('(forced-colors: active)');
 const canvas=document.querySelector('#archive-field'), sigil=document.querySelector('.archive-sigil');
 const toggle=document.querySelector('#archive-motion');
 const reduce=()=>sys.matches||forced.matches||root.classList.contains('still');
 const introCtx=canvas.getContext('2d'); if(!introCtx)return;
 const cards=[...document.querySelectorAll('.card-grains')].map((c,i)=>({c,ctx:c.getContext('2d'),seed:802+i*71})).filter(a=>a.ctx);
 const clamp=x=>Math.max(0,Math.min(1,x)), mix=(a,b,t)=>a+(b-a)*t;
 const ease=x=>{x=clamp(x);return x*x*(3-2*x)};
 const rng=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const r=rng(41502), points=Array.from({length:2800},(_,i)=>{
   const a=r()*Math.PI*2,b=r()*2-1,j=r(),s=r();
   const t=r();const side=i%3;
   let x=0,y=0;
   if(side===0){x=mix(-.29,-.055,t);y=mix(.015,.25,t)}
   else{x=mix(-.055,.35,t);y=mix(.25,-.28,t)}
   return {a,b,j,s,x:x+(r()-.5)*.045,y:y+(r()-.5)*.045,phase:r()*6.283};
 });
 cards.forEach(item=>{const rand=rng(item.seed);item.points=Array.from({length:420},()=>({a:rand()*6.283,b:rand()*2-1,j:rand(),s:rand(),phase:rand()*6.283}))});
 let frame=0,start=0,previous=0,paused=false,pointer=null,scroll=scrollY,lastDraw=0;
 function size(c,ctx){const w=c.clientWidth,h=c.clientHeight,d=Math.min(2,devicePixelRatio||1);if(c.width!==Math.round(w*d)||c.height!==Math.round(h*d)){c.width=Math.round(w*d);c.height=Math.round(h*d);ctx.setTransform(d,0,0,d,0,0)}return [w,h]}
 function drawCloud(ctx,points,w,h,cx,cy,radius,t,form,tone,progress){ctx.clearRect(0,0,w,h);
  const spread=1+(1-form)*.65,rotation=t*.00014+progress*.6;
  for(let i=0;i<points.length;i++){const p=points[i], a=p.a+rotation,z=p.b,rad=Math.sqrt(Math.max(0,1-z*z)),depth=Math.sin(a)*rad;
    const bx=Math.cos(a)*rad,by=z;
    const sw=spread*(.72+.28*p.j),wave=Math.sin(p.phase+t*.0015)*.018;
    const glyph=i%4!==0&&p.x!==undefined;
    let x=bx*sw,y=by*sw;
    if(glyph){x=mix(x,p.x*1.75,form)+wave;y=mix(y,p.y*1.75,form)+wave;}
    else{x+=Math.sin(p.phase+t*.0007)*.05;y+=wave}
    if(pointer&&p.x!==undefined){const dx=cx+x*radius-pointer.x,dy=cy+y*radius-pointer.y,dist=Math.hypot(dx,dy);if(dist<60&&dist>1){x+=dx/radius*(1-dist/60)*.15;y+=dy/radius*(1-dist/60)*.15}}
    const px=cx+x*radius,py=cy+y*radius;
    const alpha=(glyph?mix(.16,.76,form):.14+.26*p.j)*(.57+.43*(depth+1)/2);
    ctx.globalAlpha=alpha;ctx.fillStyle=i%7===0?tone:'#eeedeb';const width=.55+p.s*(glyph?.95:.75);
    ctx.fillRect(px,py,width,width);
  }ctx.globalAlpha=1;
 }
 function loop(t){frame=0;if(reduce()||document.hidden)return;if(t-lastDraw<30){frame=requestAnimationFrame(loop);return;}lastDraw=t;
  if(!start)start=t;
  scroll=mix(scroll,scrollY,.16);const elapsed=t-start, phase=ease((elapsed-300)/1500);
  const rect=canvas.getBoundingClientRect(),area=sigil.getBoundingClientRect();
  if(rect.bottom>0&&rect.top<innerHeight){const [w,h]=size(canvas,introCtx);
   const phone=matchMedia('(max-width: 599px)').matches, tablet=matchMedia('(min-width: 600px) and (max-width: 850px)').matches;
   const cx=area.left-rect.left+area.width*(phone?.77:.49),cy=area.top-rect.top+area.height*(phone?.44:tablet?.27:.43),radius=phone?Math.min(area.width*.19,area.height*.47):Math.min(area.width*.45,area.height*(tablet?.28:.53));
   const travel=clamp(scroll/Math.max(1,h));drawCloud(introCtx,points,w,h,cx,cy+travel*radius*.34,radius,t,phase*(1-travel*.4),'#9c92ff',travel);
  }
  cards.forEach(item=>{const bounds=item.c.getBoundingClientRect();if(bounds.bottom<0||bounds.top>innerHeight||!bounds.width)return;
   const [w,h]=size(item.c,item.ctx),p=clamp((innerHeight-bounds.top)/(innerHeight+h)),tone=getComputedStyle(item.c.parentElement).getPropertyValue('--accent').trim()||'#9990ff';
   drawCloud(item.ctx,item.points,w,h,w*.87,h*(.12+p*.54),Math.min(w*.37,h*.35),t,0,tone,p);
  });
  frame=requestAnimationFrame(loop);
 }
 function refresh(){if(frame)cancelAnimationFrame(frame);frame=0;toggle.hidden=false;toggle.disabled=sys.matches||forced.matches;toggle.setAttribute('aria-pressed',String(reduce()));toggle.setAttribute('aria-label',reduce()?'Resume particle animation':'Pause particle animation');if(!reduce()&&!document.hidden){start=0;frame=requestAnimationFrame(loop)}dispatchEvent(new Event('portfolio-motion'))}
 toggle.addEventListener('click',()=>{paused=!paused;root.classList.toggle('still',paused);refresh()});
 canvas.parentElement.addEventListener('pointermove',e=>{const b=canvas.getBoundingClientRect();pointer={x:e.clientX-b.left,y:e.clientY-b.top}},{passive:true});
 canvas.parentElement.addEventListener('pointerleave',()=>{pointer=null});
 sys.addEventListener('change',refresh);forced.addEventListener('change',refresh);document.addEventListener('visibilitychange',refresh);
 refresh();
})();