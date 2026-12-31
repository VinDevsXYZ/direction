import {world,PER} from './world.js';
import {make,step,load,minutes,stop,runup,H0,DT,V_MAX,STOCK} from './fly.js';
const $=i=>document.getElementById(i),box=$('scene'),quiet=matchMedia('(prefers-reduced-motion:reduce)').matches,cl=(x,a,b)=>Math.min(b,Math.max(a,x));
const GAP=.46;let mb=1.2,W=null,mode='hover',free=false,held=false,run=null,last=0,acc=0,az=.62,el=.13,spin=0;
const a=make(STOCK,H0),b=make(mb,H0);const place=()=>{a.p[2]=-GAP;b.p[2]=GAP};place();const sides=()=>[b.p[2]-a.p[2]];
const m0=minutes(STOCK),s0=stop(STOCK),memo={};const got=v=>memo[v]||(memo[v]={m:minutes(v),s:stop(v)});
const say=v=>{const g=got(v),more=g.m&&Math.round(g.m)-Math.round(m0);if(v===STOCK)return['Same battery, same drone.','Drag to the right and make yours bigger.'];if(!g.m)return['It can’t take off.','The motors can’t lift that much battery.'];
 if(v>=3.4)return['Almost four times the room to stop.','The motors need nearly everything just to stay up.'];if(v>2.4)return[`${g.s[0]/s0[0]>1.95&&g.s[0]/s0[0]<2.3?'Twice':g.s[0]/s0[0]>=2.3?'Almost three times':'More'} ${g.s[0]/s0[0]<=1.95?'room':'the room'} to stop.`,'And it stays up no longer than it did with 2.4 kg.'];return[`${more} more minutes in the air.`,g.s[0]-s0[0]<.35?'And it still stops like the small one.':'It needs a little more room to stop.']};
const f1=x=>x<9.95?x.toFixed(1):x.toFixed(0);
const show=()=>{const g=got(mb),[t,u]=say(mb);$('kg').textContent=mb.toFixed(1)+' kg';$('m2').textContent=g.m?Math.round(g.m)+' min':'0 min';$('s2').textContent=!g.m?'-':f1(g.s[0])+' m';$('say').innerHTML=`<b>${t}</b> ${u}`;$('rng').setAttribute('aria-valuetext',`${mb.toFixed(1)} kilograms. ${t} ${u}`);$('rng').style.setProperty('--f',(mb-.6)/3*100+'%')};
$('m1').textContent=Math.round(m0)+' min';$('s1').textContent=f1(s0[0])+' m';
$('rng').addEventListener('input',e=>{mb=+(+e.target.value).toFixed(1);load(b,mb);W&&W.d2.size(mb);if(run&&mode!=='fly')reset();show()});
const reset=()=>{run=null;gain=0;mode='hover';for(const s of[a,b]){const x=make(s.mb,H0);Object.assign(s,x)}place();W&&W.marks(null);$('go').textContent='Hold to fly'};
const press=()=>{if(free||held||!W)return;if(mode==='done'||mode==='stop')reset();held=true;mode='fly';$('go').textContent='Keep holding';$('go').classList.add('on')};
const letgo=()=>{if(!held)return;held=false;$('go').classList.remove('on');$('go').textContent='Hold to fly';if(a.v[0]<1){mode='hover';return}mode='stop';run={x:Math.max(a.p[0],b.p[0]),xa:a.p[0],xb:b.p[0],at:[0,0],done:[false,false],still:0}};
const go=$('go');go.addEventListener('pointerdown',e=>{e.preventDefault();go.setPointerCapture(e.pointerId);press()});for(const n of['pointerup','pointercancel','lostpointercapture'])go.addEventListener(n,letgo);go.addEventListener('contextmenu',e=>e.preventDefault());
go.addEventListener('keydown',e=>{if((e.key===' '||e.key==='Enter')){e.preventDefault();if(!e.repeat)press()}});go.addEventListener('keyup',e=>{if(e.key===' '||e.key==='Enter')letgo()});go.addEventListener('blur',letgo);
/* flying both by hand: keys, thumbs or a real controller */
const K={},cmd={x:0,y:0,up:0,turn:0};let head=0,want=H0;
addEventListener('keydown',e=>{if(!free)return;if(e.key==='Escape')return leave();const k=e.key.toLowerCase();if(/^(arrow|[wasdqe]$| $|shift)/.test(k)&&e.target.id!=='rng'){K[k]=1;if(k!=='shift')e.preventDefault()}});addEventListener('keyup',e=>{delete K[e.key.toLowerCase()]});addEventListener('blur',()=>{for(const k in K)delete K[k]});
const pads={l:[0,0],r:[0,0]};for(const n of['l','r']){const p=$('p'+n),k=p.firstElementChild;const mv=e=>{const r=p.getBoundingClientRect();let x=(e.clientX-r.left)/r.width*2-1,y=1-(e.clientY-r.top)/r.height*2,l=Math.hypot(x,y);if(l>1){x/=l;y/=l}pads[n]=[x,y];k.style.transform=`translate(${x*36}px,${-y*36}px)`};p.addEventListener('pointerdown',e=>{p.setPointerCapture(e.pointerId);mv(e)});p.addEventListener('pointermove',e=>{if(p.hasPointerCapture(e.pointerId))mv(e)});const z=()=>{pads[n]=[0,0];k.style.transform=''};p.addEventListener('pointerup',z);p.addEventListener('pointercancel',z)}
const dead=x=>Math.abs(x)<.08?0:x;let pad=false;
const sticks=()=>{let x=(K.d||K.arrowright?1:0)-(K.a||K.arrowleft?1:0),y=(K.w||K.arrowup?1:0)-(K.s||K.arrowdown?1:0),up=(K[' ']?1:0)-(K.shift?1:0),turn=(K.e?1:0)-(K.q?1:0);x+=pads.r[0];y+=pads.r[1];turn+=pads.l[0];up+=pads.l[1];
 const g=[...(navigator.getGamepads?.()||[])].find(Boolean);if(g&&g.mapping==='standard'){if(!pad){pad=true;$('how').textContent='Gamepad found. Left stick climbs and turns, right stick moves.'}turn+=dead(g.axes[0]);up-=dead(g.axes[1]);x+=dead(g.axes[2]);y-=dead(g.axes[3])}
 cmd.x=cl(x,-1,1);cmd.y=cl(y,-1,1);cmd.up=cl(up,-1,1);cmd.turn=cl(turn,-1,1)};
const HOW=$('how').textContent;const enter=()=>{reset();free=true;head=0;want=H0;document.body.classList.add('free');$('hand').textContent='Back to the test';$('how').textContent=matchMedia('(pointer:coarse)').matches||innerWidth<900?'Right thumb moves them. Left thumb climbs, comes down and turns.':HOW},leave=()=>{free=false;document.body.classList.remove('free');$('hand').textContent='Fly them yourself';reset()};
$('hand').addEventListener('click',()=>free?leave():enter());
const wind=[0,0,0];
let gain=0;const tick=()=>{let vx=0,vz=0,h=H0;if(free){head-=cmd.turn*1.5*DT;want=cl(want+cmd.up*1.8*DT,.5,12);h=want;const c=Math.cos(head),s=Math.sin(head);vx=(cmd.y*c+cmd.x*s)*V_MAX;vz=(-cmd.y*s+cmd.x*c)*V_MAX;if(Math.hypot(a.p[2],b.p[2])>40){vz=-Math.sign(a.p[2])*3}}else if(held)vx=runup(b.m);
 /* on the run-up the light one waits, so both cross the line together */let va=vx;if(held&&!free)va=minutes(mb)?cl(b.v[0]+(runup(a.m)-runup(1e9))*b.v[0]/7.78+gain*.62+1.5*(b.p[0]-a.p[0]),-2,9.5):runup(a.m);
 step(a,va,vz,h,head,wind);{const v0=b.v[0];step(b,vx,vz,h,head,wind);gain+=((b.v[0]-v0)/DT-gain)*DT/.04}
 if(!free&&b.p[1]>.02){const k=.6*DT;a.p[2]+=(-GAP-a.p[2])*k;b.p[2]+=(GAP-b.p[2])*k}
 if(run&&mode==='stop'){[a,b].forEach((s,i)=>{const d=s.p[0]-(i?run.xb:run.xa);if(!run.done[i]){run.at[i]=Math.max(run.at[i],d);if(s.v[0]<.12){run.done[i]=true}}});if(run.done[0]&&run.done[1])mode='done'}};
const padOf=()=>{const w=innerWidth,h=innerHeight;if(w<900){const t=$('top').getBoundingClientRect().bottom/h,u=(h-$('panel').getBoundingClientRect().top)/h;return{l:.03,r:.03,t:Math.min(t,.4)+.01,b:free?.30:Math.min(u,.5)+.02}}return{l:($('panel').getBoundingClientRect().right+30)/w,r:.04,t:.07,b:.08}};
let P={l:.3,r:.04,t:.07,b:.08};
const frame=(now,force)=>{const dt=force!==undefined?force:Math.min(.05,(now-last)/1000||0);last=now;sticks();acc+=dt;while(acc>=DT){tick();acc-=DT}
 const tz=free?[head+Math.PI,.24]:mode==='stop'||mode==='done'?[innerWidth<900?0:-.07,.25]:[.62,(mode==='fly'?.10:.12)+(innerWidth<900?.10:0)],k=1-Math.exp(-dt*(free?3.5:2.2));let da=((tz[0]-az+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI;az+=da*k;el+=(tz[1]-el)*k;
 const off=(a.p[0]+b.p[0])/2;let M=null;const far=Math.hypot(a.p[0]-b.p[0],a.p[2]-b.p[2]),pts=[[b.p[0],b.p[1]+.09,b.p[2],.33,.17]];if(!free||far<6)pts.push([a.p[0],a.p[1]+.06,a.p[2],.33,.14]);if(run){M={x:run.x,az,z:0,at:run.at,done:run.done,gap:GAP/.55};M.x=run.xa;pts.push([run.xa+run.at[0]+1.05,.02,-GAP,.48,.02],[run.xb+run.at[1]+1.05,.02,GAP,.48,.02])}
 W.marks(M,off);W.frame(dt,{off,a,b,az,el,near:free?3:1.5,pad:free||run?P:{...P,t:P.t+(1-P.t-P.b)*.10,b:P.b+(1-P.t-P.b)*.24},fast:free?5:mode==='hover'?2:3.4,pts,sway:!quiet});
 if(mode==='fly'){const t=(b.v[0]>7.62&&a.v[0]>7.62)||(b.v[0]>5&&gain<.12)||!minutes(mb)?'Let go to stop':'Keep holding';if(go.textContent!==t)go.textContent=t}const v=Math.round(Math.hypot(a.v[0],a.v[2])*3.6);const sp=v>1&&(free||mode==='fly');$('spd').textContent=v+' km/h';$('spd').hidden=!sp};
const loop=n=>{if(!window.__still)frame(n);requestAnimationFrame(loop)};
const start=async(n=0)=>{try{W=await world(box,p=>{$('bar').style.transform=`scaleX(${p})`})}catch(e){console.error(e);if(n<2){box.querySelector('canvas')?.remove();return setTimeout(()=>start(n+1),900)}$('load').textContent='The 3D scene couldn’t start in this browser.';return}
 await document.fonts.load('600 40px CP');W.d1.size(STOCK);W.d2.size(mb);const fit=()=>{W.size();P=padOf()};new ResizeObserver(fit).observe(box);fit();W.R.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();if(!sessionStorage.hv){sessionStorage.hv=1;location.reload()}});
 frame(0,0);document.body.classList.add('ready');window.__h={frame,press,letgo,enter,leave,a,b,K,W,st:()=>({mode,run,mb,az,el}),fit};requestAnimationFrame(loop)};
show();start();
