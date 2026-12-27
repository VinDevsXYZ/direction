import {stage} from './gl.js';import {work,read,DEF,LIM} from './calc.js';
const $=s=>document.querySelector(s),cl=(x,a,b)=>Math.min(b,Math.max(a,x)),still=window.__still||matchMedia('(prefers-reduced-motion:reduce)').matches;
const nf=(v,d=0,m=d)=>v.toLocaleString('en-GB',{minimumFractionDigits:d,maximumFractionDigits:m});
const kg=g=>nf(g/1000,g%1000%100?2:g%1000?1:0,g%10?3:2)+' kg',eur=c=>'€'+(c%100?nf(c/100,2):nf(c/100));
const mass=g=>{const k=g/1000;return k>=1000?[nf(k/1000,0,k<1e5?1:0),k>=999.5&&k<1050?'tonne less to carry':'tonnes less to carry']:[nf(k,0,k<10?1:0)+' kg','less to carry']};
const money=c=>{const e=c/100;return e>=1e9?'€'+nf(e/1e9,0,2)+'bn':e>=1e6?'€'+nf(e/1e6,0,2)+'m':'€'+nf(Math.round(e))};
const V={...DEF},S={metal:'alu',t:0,to:0,yaw:-.50,pitch:.40,dist:1,fov:.56,tz:.104,tx:0,sx:0,sy:0,gy:-.50,gp:.40};let st,cur;
/* the sums */
function sums(){cur=work(S.metal,V.kg,V.eur,V.n);const c=cur;$('#w1').textContent=kg(c.g);$('#w2').textContent=kg(c.g2);$('#c1').textContent=eur(c.c);$('#c2').textContent=eur(c.c2);$('#wb').style.width=c.g2/c.g*100+'%';$('#cb').style.width=c.c2/c.c*100+'%';$('#wp').textContent=c.w+'% lighter';$('#cp1').textContent=c.cost+'% cheaper';
  $('#yt').textContent=`Over ${nf(V.n)} ${V.n===1?'part':'parts'}, one year`;const [a,b]=mass(c.yg);$('#yk').textContent=a;$('#ykl').textContent=b;$('#ye').textContent=money(c.yc);lcd();kick()}
/* the display on the scale */
const lc=document.createElement('canvas');lc.width=752;lc.height=180;const x=lc.getContext('2d');let shown='';
const SEG={0:'abcdef',1:'bc',2:'abged',3:'abgcd',4:'fgbc',5:'afgcd',6:'afgedc',7:'abc',8:'abcdefg',9:'abcdfg'};
function lcd(force){if(!cur)return;const v=cur.g+(cur.g2-cur.g)*S.t,t=(v/1000).toFixed(2);if(t===shown&&!force)return;shown=t;x.fillStyle='#b9c7b4';x.fillRect(0,0,752,180);const gr=x.createLinearGradient(0,0,0,180);gr.addColorStop(0,'rgba(20,30,20,.20)');gr.addColorStop(.18,'rgba(20,30,20,0)');x.fillStyle=gr;x.fillRect(0,0,752,180);
  const h=62,w=58,T=15;let px=604;const seg=(X,Y,k,on)=>{x.fillStyle=on?'#10160f':'rgba(16,22,15,.055)';const H=(a,b)=>{x.beginPath();x.moveTo(a+3,b);x.lineTo(a+T/2+1,b-T/2);x.lineTo(a+w-T/2-1,b-T/2);x.lineTo(a+w-3,b);x.lineTo(a+w-T/2-1,b+T/2);x.lineTo(a+T/2+1,b+T/2);x.fill()},U=(a,b)=>{x.beginPath();x.moveTo(a,b+3);x.lineTo(a+T/2,b+T/2+1);x.lineTo(a+T/2,b+h-T/2-1);x.lineTo(a,b+h-3);x.lineTo(a-T/2,b+h-T/2-1);x.lineTo(a-T/2,b+T/2+1);x.fill()};({a:()=>H(X,Y),b:()=>U(X+w,Y),c:()=>U(X+w,Y+h),d:()=>H(X,Y+2*h),e:()=>U(X,Y+h),f:()=>U(X,Y),g:()=>H(X,Y+h)})[k]()};
  x.save();x.transform(1,0,-.08,1,10,0);const d=t.split('');for(let i=d.length-1,k=0;k<5;){const ch=d[i];if(ch==='.'){x.fillStyle='#10160f';x.fillRect(px-27,28+2*h-8,17,17);px-=30;i--;continue}px-=94;for(const q of'abcdefg')seg(px,28,q,ch!==undefined&&SEG[ch].includes(q));i--;k++}x.restore();
  x.fillStyle='#10160f';x.font='700 62px Tx,Arial,sans-serif';x.fillText('kg',640,156);st&&st.lcdUp()}
/* what the page says about the part */
function words(){const on=S.to>=.5;$('#go').textContent=on?'Change it back to metal':'Change it to plastic';$('#go').classList.toggle('back',on);const v=Math.round(S.t*100);$('#sl').value=v;$('#sl').style.setProperty('--p',v+'%');$('#sl').setAttribute('aria-valuetext',v===0?'All metal':v===100?'All plastic':v+'% plastic')}
let anim=0;
function swap(to){S.to=to;cancelAnimationFrame(anim);words();if(still||!st){S.t=to;words();lcd();kick();return}const a=S.t,D=1900*Math.abs(to-a)+1,t0=performance.now();const f=n=>{const k=cl((n-t0)/D,0,1),e=k*k*(3-2*k);S.t=a+(to-a)*e;words();lcd();kick();if(k<1)anim=requestAnimationFrame(f)};anim=requestAnimationFrame(f)}
$('#go').onclick=()=>{swap(S.to>=.5?0:1);if(innerWidth<=860&&innerHeight>innerWidth)$('#stage').scrollIntoView({behavior:still?'auto':'smooth',block:'start'})};
$('#sl').oninput=e=>{cancelAnimationFrame(anim);S.t=S.to=e.target.value/100;words();lcd();kick()};$('#sl').onchange=()=>{if(S.t>0&&S.t<1)S.to=S.t>=.5?1:0,words()};
$('#mt').onchange=async e=>{const m=e.target.value;if(st&&!st.has(m)){$('#ld').classList.remove('off');$('#ld span').textContent='Loading the steel pan';try{await st.load(m)}catch(x){$('#ld span').textContent='Could not load it. ';const b=document.createElement('button');b.textContent='Try again';b.onclick=()=>location.reload();$('#ld span').append(b);sums();return}$('#ld').classList.add('off')}if($('#mt input:checked').value!==m)return;S.metal=m;shown='';sums()};
const NAME={kg:'The weight',eur:'The cost',n:'The number a year'},RNG={kg:'between 0.5 and 50 kg',eur:'between €1 and €2,000',n:'between 1 and 5,000,000'};
for(const k of['kg','eur','n']){const i=$('#'+k);i.oninput=()=>{const v=read(k,i.value);const bad=v===null;i.setAttribute('aria-invalid',bad);if(!bad){V[k]=v;$('#eg').hidden=true;sums()}const f=['kg','eur','n'].find(q=>read(q,$('#'+q).value)===null);$('#err').hidden=!f;if(f)$('#err').textContent=`${NAME[f]} has to be a number ${RNG[f]}.`};i.onblur=()=>{if(k==='n'&&read(k,i.value)!==null)i.value=nf(V.n)}}
$('#cp').onclick=async()=>{const c=cur,m=S.metal==='alu'?'cast aluminium':'steel with an aluminium frame',[a,b]=mass(c.yg);const t=`Oil pan, metal to plastic\nToday: ${m}, ${kg(c.g)}, ${eur(c.c)} each\nIn plastic: about ${kg(c.g2)} (${c.w}% lighter), about ${eur(c.c2)} (${c.cost}% cheaper)\nOver ${nf(V.n)} parts a year: ${a} ${b}, ${money(c.yc)} less spent\nPercentages: https://www.envalior.com/en-us/industry/automotive/engine/oil-lubrification\nAn estimate. A real part needs an engineer's check.`;let ok=1;try{await navigator.clipboard.writeText(t)}catch(e){const q=document.createElement('textarea');q.value=t;document.body.append(q);q.select();ok=document.execCommand('copy');q.remove()}window.__copied=t;$('#cp').textContent=ok?'Copied':'Copying is blocked in this browser';setTimeout(()=>$('#cp').textContent='Copy this for your engineer',2600)};
/* turning */
const VIEW={front:[-.50,.40],in:[-.28,1.02],back:[2.72,.46]};let near=null;
function mark(){for(const b of document.querySelectorAll('#views button')){const q=VIEW[b.dataset.v],d=Math.abs(Math.atan2(Math.sin(S.gy-q[0]),Math.cos(S.gy-q[0])))+Math.abs(S.gp-q[1]);b.setAttribute('aria-pressed',d<.02)}}
$('#views').onclick=e=>{const q=VIEW[e.target.dataset.v];if(!q)return;const k=Math.round((S.yaw-q[0])/(2*Math.PI));S.gy=q[0]+k*2*Math.PI;S.gp=q[1];if(still){S.yaw=S.gy;S.pitch=S.gp}mark();kick()};
let dr=null;const el=$('#stage');el.addEventListener('pointerdown',e=>{if(e.target.closest('button,label')||e.button)return;dr={x:e.clientX,y:e.clientY,g:S.gy,p:S.gp};el.setPointerCapture(e.pointerId)});
el.addEventListener('pointermove',e=>{if(!dr)return;const k=5.2/Math.max(480,el.clientWidth);S.gy=dr.g-(e.clientX-dr.x)*k;if(e.pointerType!=='touch')S.gp=cl(dr.p+(e.clientY-dr.y)*k*.7,.12,1.25);if(still){S.yaw=S.gy;S.pitch=S.gp}$('#hint').classList.add('off');mark();kick()});for(const n of['pointerup','pointercancel'])el.addEventListener(n,()=>dr=null);
addEventListener('keydown',e=>{if(/INPUT/.test(document.activeElement.tagName))return;const d={ArrowLeft:[-.2,0],ArrowRight:[.2,0]}[e.key];if(d&&!e.metaKey&&!e.ctrlKey&&!e.altKey){S.gy+=d[0];if(still)S.yaw=S.gy;mark();kick()}});
/* drawing only when something changed */
let q=0,dpr=Math.min(devicePixelRatio||1,2),soft=1,slow=0,cnt=0,last=0,vis=true;
function fit(){const w=el.clientWidth,h=el.clientHeight,b=innerWidth>860&&h>560?96:64,tp=innerWidth>860&&h>560?84:62,fh=h-b-tp,a=w/fh;S.sy=(b-tp)/h;const ty=Math.tan(S.fov/2);const need=Math.max(.352/(ty*(w/h)),.232/(ty*fh/h));S.dist=need+.16;st.size(w*dpr*soft,h*dpr*soft)}
function kick(){if(st&&!q&&vis)q=requestAnimationFrame(tick)}
function tick(n){q=0;const dy=S.gy-S.yaw,dp=S.gp-S.pitch,mv=Math.abs(dy)+Math.abs(dp)>.0008;if(mv){S.yaw+=dy*.16;S.pitch+=dp*.16}else{S.yaw=S.gy;S.pitch=S.gp}
  if(last&&n-last<200){cnt++;if(cnt>45){slow=slow*.9+(n-last)*.1;if(slow>34&&soft>.6){soft-=.2;slow=16;cnt=20}}}last=n;fit();st.draw(S);window.__f=(window.__f||0)+1;if(mv)kick();else if(soft<1&&!dr&&S.t===S.to){const k=soft;soft=1;fit();st.draw(S);soft=k;last=0}}
new ResizeObserver(kick).observe(el);new IntersectionObserver(e=>{vis=e[0].isIntersecting;vis&&kick()}).observe(el);
/* start: picture first, then the part, with up to three tries */
sums();words();mark();document.fonts.load('700 62px Tx','kg').then(()=>lcd(1)).catch(()=>{});
const bar=v=>$('#ld b').style.transform=`scaleX(${v})`;
async function start(k=0){try{const cv=document.createElement('canvas');cv.setAttribute('aria-hidden','true');bar(.15);const s=stage(cv,lc,'/pan/a/');cv.addEventListener('webglcontextlost',e=>{e.preventDefault();if(!sessionStorage.pan){sessionStorage.pan=1;location.reload()}});await s.ready();bar(.5);await s.load('alu');bar(.9);st=s;st.lcdUp();el.prepend(cv);el.insertBefore($('#first'),cv);fit();st.draw(S);await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));bar(1);el.classList.add('on');setTimeout(()=>$('#first').style.opacity=0,520);$('#ld').classList.add('off');window.__live=performance.now();
    await st.load('plastic');kick();window.__ready=1;st.load(S.metal==='steel'?'alu':'steel').then(()=>{window.__all=1;kick()}).catch(()=>{})}
  catch(e){console.warn(e);if(k<2)return setTimeout(()=>start(k+1),700*(k+1));$('#ld span').textContent='The 3D part could not load. The sums still work. ';const b=document.createElement('button');b.textContent='Try again';b.onclick=()=>location.reload();$('#ld span').append(b)}}
start();window.__s=S;window.__go=()=>{kick()};
