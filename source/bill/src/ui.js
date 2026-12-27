import{LINES,bill,usd,FIRST}from'./calc.js';import{load,make,proj,nrm,crs,add,sub,dot}from'./gl.js';import J from'../out/m.json';
const $=i=>document.getElementById(i),still=matchMedia('(prefers-reduced-motion:reduce)').matches||!!window.__still;
const TXT={fill:{code:'D2391 #19 O',raw:'RESIN COMP 1S POST',name:'A filling',where:'Lower left, second from the back',
  s:['There was a hole in this tooth. From outside it was a tiny dark dot. Inside, it had spread, and that’s why it hurt.','The dentist cleaned out the soft part, so there was nothing left to keep growing.','The space is filled and sealed shut. You can chew on it like before.'],
  why:'The first $50 each year is yours to pay. After that, your insurance paid 80% of the rest.',see:'The dark patch is the hole.'},
 front:{code:'D2335 #8 DIFL',raw:'RESIN 4+ SURF ANT',name:'A front tooth, rebuilt',where:'Top front, on your right',
  s:['The corner of this front tooth broke off. The open edge stings when you drink something cold.','The dentist smoothed the broken edge, so the new piece had something to hold on to.','The missing corner was built back up by hand, in the same color as your tooth.'],
  why:'Your insurance paid 80% of this one.',see:'The corner is missing.'},
 crown:{code:'D2740 #30',raw:'CROWN PORC/CERAM',name:'A crown',where:'Lower right, second from the back',
  s:['This tooth cracked and a big piece came off. Every bite pushed the crack a little further open.','The dentist trimmed what was left into a smaller, solid shape.','A crown now covers the tooth like a cap, and holds it together when you bite.'],
  why:'Your insurance only pays 60% for crowns. That’s why this one tooth is most of your bill.',see:'The top is broken and cracked.'}};
const STEP=['What was wrong','What they did','How it is now'],WHY=['That’s not my tooth','This wasn’t done','I’ve paid this already'];
const S={f:null,step:0,seen:new Set(),held:new Map(),ask:false,why:null,paid:false},L=id=>LINES.find(l=>l.id==id);
let R=null,go=()=>{};
// ---------- the bill
const tick='<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10.5l4 4 8-9"/></svg>';
function list(){const b=bill([...S.held.keys()]),n=S.seen.size+[...S.held.keys()].filter(k=>!S.seen.has(k)).length;
 $('head').textContent='What am I paying for?';$('sub').textContent=n==0?'This is the bill you got. Tap a tooth, or a line, to see what it really means.':n<3?`${n} of 3 lines explained. Tap the next one.`:S.held.size?'You’ve been through every line. What’s on hold can wait.':'Now every line makes sense.';
 $('rows').innerHTML=b.rows.map(r=>{const t=TXT[r.id],h=S.held.has(r.id),k=S.seen.has(r.id)||h;return`<li><button data-go="${r.id}" class="${k?'k':''} ${h?'h':''}"><span class="i">${h?'?':k?tick:''}</span><span class="t">${k?`<b>${t.name}</b><small>${h?'On hold. '+S.held.get(r.id)+'.':t.where}</small>`:`<b class="c">${t.code}</b><small class="c">${t.raw}</small>`}</span><span class="m">${usd(r.you)}</span></button></li>`}).join('');
 $('sum').innerHTML=`<div><dt>The dentist’s price</dt><dd>${usd(b.price)}</dd></div><div><dt>Your insurance paid</dt><dd>${usd(-b.ins)}</dd></div>${b.wait?`<div><dt>On hold</dt><dd>${usd(-b.wait)}</dd></div>`:''}<div class="big"><dt>${b.wait?'You pay now':'You pay'}</dt><dd>${usd(b.now)}</dd></div>`;
 $('note').hidden=!b.wait;if(b.wait)$('note').textContent=`The dentist checks the ${S.held.size>1?'lines':'line'} on hold first. If ${S.held.size>1?'they come':'it comes'} off, your whole bill is ${usd(b.without)}.`;
 $('pay').hidden=!b.now;$('pay').textContent=S.paid?'Paid':`Pay ${usd(b.now)}`;$('paid').hidden=!S.paid;}
function detail(){const r=bill().rows.find(r=>r.id==S.f),t=TXT[S.f];$('dn').textContent=t.name;$('dw').textContent=t.where;$('dc').textContent=t.code+' '+t.raw;
 $('steps').innerHTML=STEP.map((s,i)=>`<button role="tab" aria-selected="${i==S.step}" data-step="${i}" tabindex="${i==S.step?0:-1}"><i>${i+1}</i>${s}</button>`).join('');$('say').textContent=t.s[S.step];
 const pc=v=>(v/r.price*100).toFixed(2)+'%';$('bar').innerHTML=`<i style="width:${pc(r.ins)}"></i><u style="width:${pc(r.you)}"></u>`;$('bar').setAttribute('aria-label',`Of ${usd(r.price)}, insurance paid ${usd(r.ins)} and you pay ${usd(r.you)}`);
 $('dm').innerHTML=`<div><dt>The dentist’s price</dt><dd>${usd(r.price)}</dd></div><div class="n"><dt>Your insurance paid</dt><dd>${usd(-r.ins)}</dd></div><div class="y big"><dt>You pay</dt><dd>${usd(r.you)}</dd></div>`;$('dy').textContent=t.why;
 const held=S.held.has(S.f);$('next').textContent=S.step<2?`Next: ${STEP[S.step+1].toLowerCase()}`:'Makes sense';$('wrong').textContent=held?'Take it off hold':'This looks wrong';$('ask').hidden=!S.ask;$('acts').hidden=S.ask;$('mon').hidden=$('steps').hidden=$('say').hidden=S.ask;
 if(S.ask){$('whys').innerHTML=WHY.map(w=>`<button role="radio" aria-checked="${S.why==w}" data-why="${w}">${w}</button>`).join('');const b=bill([...S.held.keys(),S.f]);$('msg').hidden=!S.why;$('msg').textContent=S.why?`Hi, could you check tooth ${r.tooth} on my bill? It says “${t.name.toLowerCase()}” for ${usd(r.you)}. ${S.why}. ${b.now?`I’m paying the other ${usd(b.now)} now.`:'I’ll pay once it’s sorted.'}`:'';$('hold').disabled=!S.why;$('hold').textContent=`Send, and hold the ${usd(r.you)}`}}
function draw(){$('stage').classList.toggle('f',!!S.f);$('list').hidden=!!S.f;$('det').hidden=!S.f;S.f?detail():list();pins();$('cap').textContent=S.f?(S.step==0?TXT[S.f].see:S.step==1?'Cleaned up, ready for the repair.':'Repaired. The new part shows up bright.'):'Slide to look through the jaw';$('hint').textContent=S.f?'Drag to look around':'The glow is where it hurt. Drag to turn.';go()}
function pins(){for(const l of LINES){const p=$('pin-'+l.id),h=S.held.has(l.id),k=S.seen.has(l.id);p.className='pin'+(k&&!h?' k':'')+(h?' h':'');p.innerHTML=(h?'? ':k?tick:'')+usd(bill().rows.find(r=>r.id==l.id).you)}}
function open(id){S.f=id;S.step=0;S.ask=false;S.why=null;S.paid=false;draw();$('p').scrollTop=0;if(R)R.focus(id);if(matchMedia('(max-width:860px) and (orientation:portrait)').matches)window.scrollTo({top:0,behavior:still?'auto':'smooth'});$('dn').focus({preventScroll:true})}
function back(){const id=S.f;S.f=null;S.ask=false;draw();if(R)R.home();document.querySelector(`[data-go=${id}]`)?.focus({preventScroll:true})}
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
 if(d.go)open(d.go);else if(d.step){S.step=+d.step;S.ask=false;detail();draw()}else if(d.why){S.why=d.why;detail();$('whys').querySelector('[aria-checked=true]').focus()}
 else if(b.id=='back')back();else if(b.id=='next'){if(S.step<2){S.step++;draw()}else{S.seen.add(S.f);back()}}
 else if(b.id=='wrong'){if(S.held.has(S.f)){S.held.delete(S.f);S.seen.add(S.f);draw()}else{S.ask=true;detail();$('whys').firstChild.focus()}}
 else if(b.id=='no'){S.ask=false;detail();$('wrong').focus()}else if(b.id=='hold'){S.held.set(S.f,S.why);back()}else if(b.id=='pay'){S.paid=true;list();$('paid').focus()}});
$('steps').addEventListener('keydown',e=>{const k={ArrowRight:1,ArrowLeft:-1}[e.key];if(k){e.preventDefault();S.step=(S.step+k+3)%3;draw();$('steps').children[S.step].focus()}});
// ---------- the scan
const cm=v=>v.map(x=>x/10),cl=(x,a,b)=>Math.min(b,Math.max(a,x)),ez=t=>t<.5?4*t*t*t:1-(2-2*t)**3/2;
async function scan(){const st=$('stage'),cv=$('c');let pr=0;const say=k=>{pr=Math.max(pr,k);$('ldb').style.transform=`scaleX(${pr})`};
 let ready=false;const one=load('/bill/a/'+J.chunks[0].f,J.chunks[0],say);one.catch(()=>{});const G=await make(cv,J,await one,()=>say(Math.min(.98,pr+.03))),F=J.foc;
 load('/bill/a/'+J.chunks[1].f,J.chunks[1]).then(d=>{G.put(d,J.chunks[1]);ready=true;dirty=true},e=>{console.error(e);$('hint').textContent='The inside of the teeth didn’t load. Reload to try again.';$('hint').classList.remove('off')});
 const HOME={at:[0,.05,-1.4],yaw:.10,pit:.17,d:28.5},VIEW={19:{yaw:1.10,pit:.16,d:11.5},8:{yaw:-.20,pit:.02,d:11},30:{yaw:-1.10,pit:.16,d:11.5}};
 const cam={at:[...HOME.at],yaw:HOME.yaw,pit:HOME.pit,d:HOME.d},s={f:19,x:0,w:[0,1,0],fill:0,warm:1,nerve:0,line:0,sx:0,shot:0,hk:0,reach:.95,fov:.46,off:[0,0],ap:.05,y:4.2,sl:0,g:{8:0,19:0,30:0}};
 let fly=null,intro=null,k=0,dirty=true,last=0,vel=0,drag=null,VP=null,scale=1,slow=0,tm=0,want=0,calm=0;const N=still?24:32,Y0=(()=>{const h=cm(F[19].hot);return h[1]+Math.tan(.2269)*(h[2]+1.7)-.42})(),YS=()=>100*(s.y+5.5)/9.5;
 const tgt=()=>{const id=S.f,f=id&&ready?L(id).tooth:0;return{x:f?1:0,w:S.step==0?[0,1,0]:[0,0,1],fill:f&&S.step==2?1:0,warm:S.step==0?1:S.step==1?.55:0,nerve:f?[1,.45,.22][S.step]:0,hk:f?[1,.38,-.42][S.step]:0,shot:f?[1,.45,-.55][S.step]:0}};
 const near=(a,b,r)=>Math.abs(a-b)<.0015?b:a+(b-a)*r;
 function size(){const r=st.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2)*scale,m=Math.min(1,Math.sqrt(3.4e6/(r.width*r.height*d*d)));const w=Math.max(2,Math.round(r.width*d*m)),h=Math.max(2,Math.round(r.height*d*m));if(cv.width!=w||cv.height!=h){cv.width=w;cv.height=h;dirty=true}return r}
 function slicePlane(){const f=S.f&&F[L(S.f).tooth];if(f){const w=f.w,c=cm(f.sc);s.plane=[...w,dot(w,c)+s.sl];s.sr=f.sr;s.sc=c;s.sf=3.5}else{const q=cl((1.2-s.y)/2.2,0,1),an=.2269*q*q*(3-2*q),n=[0,Math.cos(an),Math.sin(an)],c=[0,s.y,-1.7];s.plane=[...n,dot(n,c)];s.sr=[1,0,0];s.sc=add(c,[0,-Math.sin(an),Math.cos(an)],.35);s.sf=8.2}}
 function step(t){const dt=cl((t-last)/1000,0,.05);last=t;const T=tgt(),r=still?1:1-Math.exp(-dt*5.5);let mv=false;const set=(o,a,v,q=r)=>{const n=near(o[a],v,q);if(n!==o[a]){o[a]=n;mv=true}};
  if(!fly||fly.t>.25||!S.f)set(s,'x',T.x,still?1:1-Math.exp(-dt*4.2));for(let i=0;i<3;i++)set(s.w,i,T.w[i]);set(s,'fill',T.fill,still?1:1-Math.exp(-dt*3));set(s,'warm',T.warm);set(s,'nerve',T.nerve*1.1);set(s,'hk',T.hk);set(s,'shot',T.shot);s.sx=S.f&&ready?1:0;
  if(intro){intro.t+=dt/3.4;const e=cl(intro.t,0,1);s.y=4.0-8.6*(.5-.5*Math.cos(e*Math.PI));s.line=cl(4*e,0,1)*cl(5*(1.12-e),0,1);mv=true;$('sl').value=100*(s.y+5.5)/9.5;if(e>=1){intro=null;want=1.6}}
  else if(want>0){want-=dt;mv=true;s.y+=(Y0-s.y)*(1-Math.exp(-dt*4));s.line+=(.0-s.line)*.0;$('sl').value=100*(s.y+5.5)/9.5;if(want<=0)s.line=.4}
  for(const l of LINES){const n=l.tooth,on=!S.seen.has(l.id)&&!S.f&&(!intro||s.y<F[n].hot[1]/10+.6);set(s.g,n,on?.85:0,still?1:1-Math.exp(-dt*6))}
  if(fly){fly.t=Math.min(1,fly.t+dt/fly.s);const e=still?1:ez(fly.t);for(const q of['yaw','pit','d'])cam[q]=fly.a[q]+(fly.b[q]-fly.a[q])*e;cam.at=fly.a.at.map((v,i)=>v+(fly.b.at[i]-v)*e);if(fly.t>=1||still)fly=null;mv=true}
  if(!drag&&Math.abs(vel)>.02){cam.yaw+=vel*dt;vel*=Math.exp(-dt*4);mv=true}
  return mv}
 function render(n){const r=size(),a=r.width/r.height,fit=Math.max(1,1/a);slicePlane();if(S.f)s.f=L(S.f).tooth;s.hot=cm(F[s.f].hot);s.at=cam.at;const d=cam.d*fit;s.eye=add(cam.at,[Math.sin(cam.yaw)*Math.cos(cam.pit),Math.sin(cam.pit),Math.cos(cam.yaw)*Math.cos(cam.pit)],d);s.off=[r.width>560?-.07-.05*s.x:-.12*s.x,-.10+.02*s.x];s.ap=.04+.05*s.x;if(window.__mid)s.off=[0,0];
  s.lineOn=s.line;const b=S.f?0:1;s.spots=[8,19,30].map(n=>({p:cm(F[n].hot),r:.40+.04*s.x,k:n==s.f&&s.x>.02?s.hk*s.x*.8+s.g[n]*(1-s.x):s.g[n]}));VP=G.frame(s,k,n);k++}
 const label=()=>{const r=st.getBoundingClientRect();for(const l of LINES){const p=$('pin-'+l.id);const c=proj(VP,cm(F[l.tooth].pin));p.style.transform=`translate(${(c[0]*r.width).toFixed(1)}px,${((1-c[1])*r.height).toFixed(1)}px) translate(-50%,-50%)`;const on=!S.f&&!intro&&s.x<.5;p.classList.toggle('off',!on);p.tabIndex=on?0:-1}};
 const rect=()=>{if(!$('card').offsetParent)return null;const r=st.getBoundingClientRect(),b=$('cut').getBoundingClientRect(),q=cv.width/r.width;return[Math.round((b.left-r.left)*q),Math.round((r.bottom-b.bottom)*q),Math.round(b.width*q),Math.round(b.height*q)]};
 let run=true;function loop(t){if(!run)return;requestAnimationFrame(loop);if(document.hidden||!st.offsetParent&&st.offsetParent!==null)return;const mv=step(t);if(mv||dirty)k=0;dirty=false;if(k>=N)return;
  const g0=performance.now();if(mv||drag){render(2);if(scale>.62)render(2)}else for(let i=0;i<(k<4?2:2)&&k<N;i++)render(N);G.show(t);if(!mv&&k<3)0;{const q=rect();q&&G.slice(s,q,k<N?1:t)}label();
  const gap=t-tm;tm=t;if(mv&&gap<200){slow=slow*.9+gap*.1;if(slow>27&&scale>.55){scale*=.82;slow=16}}}
 R={focus(id){const f=F[L(id).tooth],v=VIEW[L(id).tooth];intro=null;want=0;s.line=0;s.sl=0;$('sl').value=50;vel=0;let y=cam.yaw;y=((y+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI;cam.yaw=y;fly={t:0,s:1.5,a:{...cam,at:[...cam.at]},b:{...v,at:cm(f.c)}};s.f=L(id).tooth},
  home(){let y=cam.yaw;y=((y+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI;cam.yaw=y;vel=0;fly={t:0,s:1.3,a:{...cam,at:[...cam.at]},b:{...HOME,at:[...HOME.at]}};s.y=Y0;$('sl').value=YS();s.line=.4},poke(){dirty=true}};go=()=>{dirty=true};
 $('sl').addEventListener('input',e=>{const v=+e.target.value/100;intro=null;want=0;if(S.f)s.sl=(v-.5)*1.1;else{s.y=v*9.5-5.5;s.line=1}dirty=true});
 st.addEventListener('pointerdown',e=>{if(e.target.closest('button,input,#card'))return;drag={x:e.clientX,y:e.clientY,t:e.timeStamp};st.setPointerCapture(e.pointerId);vel=0;fly=null;$('hint').classList.add('off')});
 st.addEventListener('pointermove',e=>{if(!drag)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y,q=5.2/st.clientWidth;cam.yaw-=dx*q;cam.pit=cl(cam.pit+dy*q*.7,-.75,.95);vel=.6*vel+.4*(-dx*q/Math.max(.004,(e.timeStamp-drag.t)/1000));drag={x:e.clientX,y:e.clientY,t:e.timeStamp};dirty=true});
 const up=()=>{if(drag&&performance.now()-drag.t>80)vel=0;drag=null;vel=cl(vel,-4,4);if(still)vel=0;dirty=true};st.addEventListener('pointerup',up);st.addEventListener('pointercancel',up);
 st.addEventListener('keydown',e=>{if(e.target!==st)return;const a={ArrowLeft:[.15,0],ArrowRight:[-.15,0],ArrowUp:[0,.1],ArrowDown:[0,-.1]}[e.key];if(a){e.preventDefault();cam.yaw+=a[0];cam.pit=cl(cam.pit+a[1],-.75,.95);dirty=true}});
 new ResizeObserver(()=>{dirty=true}).observe(st);cv.addEventListener('webglcontextlost',e=>{e.preventDefault();run=false;location.reload()});
 if(still){s.y=Y0;s.line=.4;s.g={8:.85,19:.85,30:.85};$('sl').value=YS()}else if(!S.f)intro={t:0};else R.focus(S.f);
 last=tm=performance.now();size();slicePlane();render(2);G.show(0);say(1);window.__r={get ready(){return ready},cam,s,F,G,N,get k(){return k},get scale(){return scale}};st.classList.add('on');setTimeout(()=>$('ld').classList.add('off'),250);requestAnimationFrame(loop);draw()}
for(const l of LINES){const b=document.createElement('button');b.id='pin-'+l.id;b.className='pin off';b.dataset.go=l.id;b.setAttribute('aria-label',`${TXT[l.id].where}, ${usd(bill().rows.find(r=>r.id==l.id).you)}`);$('stage').append(b)}
draw();
const begin=()=>scan().catch(e=>{console.error(e);$('ld').innerHTML=e.message=='nogl'?'This browser can’t show the scan. The bill still works.':'The scan didn’t load. <button id="again">Try again</button>';$('again')?.addEventListener('click',()=>location.reload())});
setTimeout(begin,20);
