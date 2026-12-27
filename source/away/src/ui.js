import {Band,Road,Cloud,pulseAt,rng,EVERY,LIMIT,QUIET} from './engine.js';
import M from '../out/view.json';
const $=s=>document.querySelector(s),cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const T0=14*3600,clock=t=>{const m=Math.floor((T0+t)/60);return String(Math.floor(m/60)%24).padStart(2,'0')+':'+String(m%60).padStart(2,'0')},mins=s=>{const m=Math.max(1,Math.round(s/60));return m+(m===1?' minute':' minutes')};
/* the way from his bed to the bench, in metres on the floor */
const WAY=[[3.62,6.55],[3.05,5.85],[2.85,5.28],[3.05,4.35],[3.6,4.05],[11.34,4.05],[14.6,4.15],[15.75,4.55],[16.3,5.02]],SEG=WAY.slice(1).map((p,i)=>Math.hypot(p[0]-WAY[i][0],p[1]-WAY[i][1])),LEN=SEG.reduce((a,b)=>a+b),EDGE=12.75;
const at=u=>{let d=cl(u)*LEN;for(let i=0;i<SEG.length;i++){if(d<=SEG[i]||i===SEG.length-1){const k=cl(d/SEG[i]);return[WAY[i][0]+(WAY[i+1][0]-WAY[i][0])*k,WAY[i][1]+(WAY[i+1][1]-WAY[i][1])*k]}d-=SEG[i]}};
const uv=(x,y,z=0)=>[M.o[0]+x*M.x[0]+y*M.y[0]+z*M.z[0],M.o[1]+x*M.x[1]+y*M.y[1]+z*M.z[1]];
/* what's drawn over the ward */
const VH=1000/M.ar,pt=(x,y,z)=>{const q=uv(x,y,z);return(q[0]*1000).toFixed(1)+' '+(q[1]*VH).toFixed(1)},arc=[];for(let i=0;i<=20;i++){const a=-Math.PI/2+Math.PI*i/20;arc.push([11.34+(EDGE-11.34)*Math.cos(a),4.2+1.05*Math.sin(a)])}
const area='M'+[[.05,.05],[11.2,.05],[11.2,3.1],...arc,[11.2,5.3],[11.2,8.8],[.05,8.8]].map(p=>pt(...p,.03)).join('L')+'Z',smooth=()=>{let s='';for(let i=0;i<=90;i++)s+=(i?'L':'M')+pt(...at(i/90),.03);return s};
$('#ov').innerHTML=`<path class="wave on" d="${area}"/><path class="edge" d="${'M'+arc.map(p=>pt(...p,.03)).join('L')}"/><path id="way" d="${smooth()}"/>`;
const put=(e,x,y,z)=>{const q=uv(x,y,z);e.style.left=q[0]*100+'%';e.style.top=q[1]*100+'%'};put($('#t1'),9.55,6.15,0);put($('#t2'),14.3,2.35,0);
/* the state of the whole thing */
let S,play=null;
function fresh(){S={t:0,u:0,to:0,band:new Band,cloud:new Cloud,road:null,rand:rng(7),out:0,start:null,race:0,walk:0,truth:[],done:-1,rung:0,shown:'',n:0,been:false};const o={};for(const k of['lose','twice','mix'])o[k]=$('#'+k).checked;S.road=new Road(S.rand,o);for(let i=0;i<=64;i++)step(i*EVERY-64*EVERY,true);S.next=EVERY;draw();say()}
const inside=()=>at(S.u)[0]<EDGE;
// his heart: it starts to race about two minutes after he loses signal, for six minutes
function heart(t){if(!$('#race').checked||S.start===null)return 0;const a=t-S.start-130;return a<0?0:a<70?a/70:a<430?1:a<540?1-(a-430)/110:0}
function step(t){const p=pulseAt(t+9000,S.walk,heart(t));S.band.read(t,p);S.truth.push({t,p,out:!inside()});if(inside()){const a=S.band.next(),g=S.cloud.take(S.road.carry(a),S.band.id,t);S.band.got(S.road.back(g))}S.cloud.tick(t);if(S.truth.length>400)S.truth.shift()}
/* the clock: one second here is two minutes there */
let last=0,vis=true,raf=0;
function loop(n){raf=0;const d=Math.min(.1,last?(n-last)/1000:0);last=n;const u0=S.u;if(play!==null&&!drag){S.to=play}S.u+=cl(S.to-S.u,-d*.26,d*.26);if(play!==null&&S.u===play)play=null;S.walk+=((Math.abs(S.u-u0)>1e-6?1:0)-S.walk)*Math.min(1,d*3);
  if(!inside()&&S.start===null){S.start=S.t;S.been=true}if(inside()&&S.start!==null&&heart(S.t)===0&&S.t-S.start>700)S.start=null;if(!$('#race').checked&&inside())S.start=null;
  S.t+=d*120;while(S.next<=S.t){step(S.next);S.next+=EVERY}draw();say();if(vis)raf=requestAnimationFrame(loop)}
function wake(){if(!raf&&vis){last=0;raf=requestAnimationFrame(loop)}}
new IntersectionObserver(e=>{vis=e.some(x=>x.isIntersecting)&&!document.hidden;wake()},{threshold:0}).observe($('main'));document.addEventListener('visibilitychange',()=>{vis=!document.hidden;wake()});
/* the words */
const set=(e,v)=>{if(e.textContent!==v)e.textContent=v};
function say(){const c=S.cloud,s=c.state(S.t),out=!inside(),real=S.truth[S.truth.length-1].p,q=c.news&&c.news.t>S.done?c.news:null,live=s.pulse>LIMIT&&(s.k==='live'||s.k==='filling');
  set($('#tp'),String(real));$('#pin').classList.toggle('hot',real>LIMIT);set($('#ck'),clock(S.t));$('.wave').classList.toggle('on',true);
  const ch=$('#chip');ch.className=s.k==='live'?'':s.k==='go'?'gone':s.k;set(ch,{live:'Signal OK',filling:'Catching up',quiet:'No signal',go:'No signal'}[s.k]);
  const old=s.k==='quiet'||s.k==='go';$('#in').className=(old?'old ':'')+(live?'hot':'');set($('#np'),old?s.pulse+'?':String(s.pulse));set($('#ns'),old?`was his pulse ${mins(s.age)} ago`:'beats a minute, now');
  let m='',k='';const sp=q&&q.spells;
  if(s.k==='go'){m=`<b>Nothing from him for ${mins(s.age)}.</b> Send someone to look. He was last seen at the garden door at ${clock(s.t)}.`;k='box'}
  else if(s.k==='quiet')m=`He’s out of signal, so this number is old. His wristband is keeping the new ones.`;
  else if(s.k==='filling')m=`He’s back in signal. ${c.waiting} older ${c.waiting===1?'reading is':'readings are'} still coming in.`;
  else if(sp&&sp.length){const a=sp[0],b=sp[sp.length-1],top=Math.max(...sp.map(x=>x.top)),still=live&&S.t-b.b<QUIET;m=still?`<b>His pulse is over ${LIMIT} now.</b> It started at ${clock(a.a)}, while he was away. Go to him.`:`<b>While he was away, his pulse went over ${LIMIT}.</b> It lasted from ${clock(a.a)} to ${clock(b.b)} and reached ${top}. Go and see him.`;k='box'}
  else if(live){m=`<b>His pulse is over ${LIMIT} now.</b> Go to him.`;k='box'}
  else if(q){m=`Nothing happened while he was away. His pulse stayed between ${q.lo} and ${q.hi}.`;k='fine'}
  else m=S.log||'He’s on the ward. A new reading arrives about twice a minute.';
  const e=$('#msg');if(S.shown!==k+m){S.shown=k+m;e.className=k;e.innerHTML=m}
  $('#ok').hidden=!(k==='box'&&s.k==='live');
  const si=c.rings.filter(x=>x.kind==='silent').length,ra=c.rings.length-si,h=c.high,tm=n=>n===1?'once':n===2?'twice':n+' times',why=[si&&`${tm(si)} because he’d been silent for 15 minutes`,ra&&`${tm(ra)} about his pulse`].filter(Boolean).join(', and ');set($('#ring'),!why?'The nurse’s phone hasn’t rung.':`The nurse’s phone rang ${why}.`+(h>1?` If every high reading rang it, that would be ${h} rings.`:''));
  const w=S.band.held.filter(x=>!c.ids.has(x.id)).length;set($('#n1'),String(S.band.id));set($('#n2'),String(c.ids.size));set($('#n3'),String(w));set($('#n4'),String(c.copies));set($('#n5'),String(S.band.id-c.ids.size-w));
  const b=$('#walk'),go=S.to>.5||play===1;set(b,go?'Bring him back':'Walk him to the garden');$('#again').hidden=!S.been}
$('#walk').onclick=()=>{play=(S.to>.5||play===1)?0:1;$('#t1').style.opacity=1;wake()};$('#again').onclick=()=>{play=null;S.log='';fresh();wake()};
$('#ok').onclick=()=>{const n=S.cloud.news;S.done=S.cloud.news?S.cloud.news.t:S.t;S.log=`Checked at ${clock(S.t)}.`+(n&&n.spells.length?` His pulse was over ${LIMIT} from ${clock(n.spells[0].a)} to ${clock(n.spells[n.spells.length-1].b)}.`:'');say();$('#walk').focus({preventScroll:true})};
for(const k of['lose','twice','mix'])$('#'+k).onchange=e=>S.road.o[k]=e.target.checked;
/* dragging him along the path */
let drag=null;const pin=$('#pin'),fitE=$('#fit');
const near=(cx,cy)=>{const r=fitE.getBoundingClientRect(),X=(cx-r.left)/r.width,Y=(cy-r.top)/r.height;let b=0,bd=9;for(let i=0;i<=200;i++){const q=uv(...at(i/200)),d=(q[0]-X)**2+((q[1]-Y)/M.ar)**2;if(d<bd){bd=d;b=i/200}}return b};
pin.addEventListener('pointerdown',e=>{if(e.button)return;const r=$('#dot').getBoundingClientRect();drag={dx:e.clientX-r.left,dy:e.clientY-r.top};pin.setPointerCapture(e.pointerId);play=null});
pin.addEventListener('pointermove',e=>{if(!drag)return;S.to=near(e.clientX-drag.dx,e.clientY-drag.dy);const d=S.to-S.u;S.u+=cl(d,-.05,.05);wake()});for(const n of['pointerup','pointercancel'])pin.addEventListener(n,()=>{drag=null});
pin.addEventListener('keydown',e=>{const d={ArrowRight:.08,ArrowUp:.08,ArrowLeft:-.08,ArrowDown:-.08}[e.key];if(d){e.preventDefault();play=null;S.to=cl(S.to+d);wake()}});
/* the last hour, twice: what his heart did, and what the nurse has */
const NS=x=>x.toFixed(1);let W=0,H=0;
function chart(){const sv=$('#sv');if(!W||!H)return;const Lw=W<620?0:150,R=W-6,span=W<620?2400:3600,t1=S.t,t0=t1-span,X=t=>Lw+(t-t0)/span*(R-Lw),ax=24,gap=W<620?30:14,h=(H-ax-gap-(W<620?22:0))/2,y1=W<620?22:0,y2=y1+h+gap,Y=(p,y)=>y+h-4-(cl(p,55,150)-55)/95*(h-10);let o='';
  const lab=(a,b,y)=>W<620?`<text x="0" y="${y-7}">${a} ${b}</text>`:`<text x="0" y="${NS(y+h/2-4)}">${a}</text><text x="0" y="${NS(y+h/2+17)}">${b}</text>`;
  for(const y of[y1,y2])o+=`<rect x="${Lw}" y="${NS(y)}" width="${NS(R-Lw)}" height="${NS(h)}" rx="6" fill="#f1f7f7"/>`;
  // out of signal: hatched until the readings arrive
  const rows=S.cloud.rows.filter(r=>r.t>=t0),line=(a,y,col)=>a.length<2?'':`<polyline points="${a.map(r=>NS(X(r.t))+','+NS(Y(r.p??r.pulse,y))).join(' ')}" fill="none" stroke="${col}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>`;
  const all=S.truth.filter(r=>r.t>=t0),have=S.cloud.ids;let g=null;const holes=[];for(const r of all){const id=(r.t+64*EVERY)/EVERY+1;if(!have.has(Math.round(id))){if(!g)holes.push(g=[r.t-EVERY*.5,r.t]);g[1]=r.t+EVERY*.5}else g=null}
  for(const q of holes){const a=Math.max(Lw,X(q[0])),b=Math.min(R,Math.max(X(q[1]),X(q[0])+3));o+=`<rect x="${NS(a)}" y="${NS(y2)}" width="${NS(Math.max(0,b-a))}" height="${NS(h)}" fill="url(#hh)"/>`}
  for(const y of[y1,y2]){const l=NS(Y(LIMIT,y));o+=`<line x1="${Lw}" x2="${R}" y1="${l}" y2="${l}" stroke="#b3300f" stroke-width="1.6" stroke-dasharray="6 5"/>`}
  o+=line(all,y1,'#003e51');const parts=[];for(const r of rows){const p=parts[parts.length-1],l=p&&p.a[p.a.length-1];if(p&&p.late===r.late&&r.t-l.t<EVERY*1.5)p.a.push(r);else{const n={late:r.late,a:[]};if(l&&r.t-l.t<EVERY*1.5)n.a.push(l);n.a.push(r);parts.push(n)}}
  for(const p of parts)o+=line(p.a,y2,p.late?'#d08a00':'#003e51');
  for(let m=Math.ceil((T0+t0)/600)*600;m<=T0+t1;m+=600){const x=X(m-T0);if(x>Lw+22&&x<R-40)o+=`<line x1="${NS(x)}" x2="${NS(x)}" y1="${NS(y2+h)}" y2="${NS(y2+h+5)}" stroke="#7d979e" stroke-width="1.5"/><text class="ax" x="${NS(x)}" y="${H-3}" text-anchor="middle">${clock(m-T0)}</text>`}
  o+=lab('His real','pulse',y1)+lab('What the','nurse has',y2);sv.setAttribute('viewBox',`0 0 ${W} ${H}`);sv.innerHTML='<defs><pattern id="hh" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(28)"><rect width="9" height="9" fill="#e3ecee"/><rect width="2.6" height="9" fill="#9fb6bc"/></pattern></defs>'+o}
let ct=0,sw=0,fx=0,fw=0,pw=0;function draw(){const p=at(S.u),q=uv(...p,.02),e=$('#dot');e.style.left=q[0]*100+'%';e.style.top=q[1]*100+'%';if(pw){const x=fx+q[0]*fw,h=pw/2+8;pin.style.setProperty('--sx',Math.round(cl(x,h,sw-h)-x)+'px')}if((ct=(ct+1)%3)===0||calm)chart()}
/* sizes */
function size(){const s=$('#stage'),w=s.clientWidth,h=s.clientHeight,tall=innerWidth<=860&&innerHeight>innerWidth,k=tall?1.12:1.0,top=tall?20:12,fw=Math.min((w-(tall?0:36))*k,(h-(tall?60:40))*M.ar);fitE.style.width=fw+'px';fitE.style.transform=`translate(-50%,calc(-50% + ${tall?-6:top-8}px))`;const v=$('#sv').getBoundingClientRect();W=Math.round(v.width);H=Math.round(v.height);chart()}
fresh();new ResizeObserver(()=>{const a=$('#stage').getBoundingClientRect(),b=fitE.getBoundingClientRect();sw=a.width;fx=b.left-a.left;fw=b.width;pw=Math.max(pin.offsetWidth,pw)}).observe($('#stage'));document.fonts.ready.then(()=>pw=pin.offsetWidth);new ResizeObserver(size).observe($('#l'));size();wake();window.__s=()=>S;window.__run=(sec)=>{for(let i=0;i<sec*20;i++){last=1;const f=loop;raf=1;cancelAnimationFrame(raf);last=performance.now()-50;f(performance.now());cancelAnimationFrame(raf);raf=0}wake()};
