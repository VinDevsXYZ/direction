// Sample data and every rule the page uses. No numbers are typed into the interface.
const LIMIT=6, YEARS=5, SIDES=['North','East','South','West'], ROWS=['top','middle','bottom'];
const SPOTS=[];SIDES.forEach((s,i)=>ROWS.forEach((r,j)=>SPOTS.push({id:s[0]+j,side:s,row:r,i,j,page:8+i*3+j})));
const PREV={N0:9.8,N1:9.6,N2:9.0,E0:9.8,E1:9.5,E2:9.1,S0:9.7,S1:9.3,S2:8.4,W0:9.8,W1:9.6,W2:9.2};
const SAVED={N0:9.7,N1:9.4,N2:8.5,E0:9.7,E1:9.3,E2:8.6,S0:9.5,W0:9.7};
const TODO=['S1','S2','W1','W2'], SPOKEN={S1:[8.8],S2:[6.5],W1:[11.6,9.4],W2:[8.7]};
const spot=id=>SPOTS.find(s=>s.id===id), place=id=>`${spot(id).side} wall, ${spot(id).row}`;
const r1=n=>Math.round(n*10)/10, mm=n=>n.toFixed(1)+' mm';
const lost=id=>v=>r1(PREV[id]-v);
// One rule for the limit everywhere: at 6.0 mm or thinner, a place has reached it.
const atLimit=v=>v<=LIMIT;
const life=(now,prev,years=YEARS,since=0)=>{const rate=(prev-now)/years;return atLimit(now)?0:rate<=0?Infinity:Math.max(0,(now-LIMIT)/rate-since)}; // since: years between that reading and today
const lifeText=y=>y<=0?'no time left':y>=20?'more than 20 years left':`about ${y<10?y.toFixed(1):Math.round(y)} years left`;
const isOdd=(id,v)=>v>PREV[id]+.2, isThin=(id,v)=>life(v,PREV[id])<3;
const MONTHS=['January','February','March','April','May','June','July','August','September','October','November','December'];
const monthsAgo=(y,m)=>(2027-y)*12-(m-1); // today is January 2027
const WORDS='zero one two three four five six seven eight nine ten eleven twelve'.split(' ');
const say=v=>{const[a,b]=v.toFixed(1).split('.');return `${WORDS[a]} point ${WORDS[b]}`};

const fresh=()=>({v:4,seen:[],read:{...SAVED},at:0,step:'ready',val:null,tries:{},photo:false,kept:false,out:false,dec:{},page:2,src:null,signed:false,q:0,row:null});
const done=s=>s.at>=TODO.length;
function save(s){const id=TODO[s.at];s.read[id]=s.val}
function next(s){s.at++;s.step=done(s)?'done':'ready';s.val=null}
function press(s,which){ // which: 'main' or 'other'
  const id=TODO[s.at];
  if(s.step==='ready'){const n=s.tries[id]||0;s.val=SPOKEN[id][Math.min(n,SPOKEN[id].length-1)];s.tries[id]=n+1;s.step='heard';return}
  if(s.step==='heard'){if(which==='other'){s.tries[id]--;s.step='ready';s.val=null;return}
    if(isOdd(id,s.val)){s.step='odd';return}
    save(s);if(isThin(id,s.val)){s.step='photo';return}return next(s)}
  if(s.step==='odd'){if(which==='other'){s.kept=true;save(s);return next(s)}s.step='ready';s.val=null;return}
  if(s.step==='photo'){if(which==='main')s.photo=true;return next(s)}
  if(s.step==='done')s.out=true;
}
function finish(s){while(!done(s)){press(s,'main')}s.out=true}

function decisions(s){const d=[];
  if(s.read.S2!=null){const y=life(s.read.S2,PREV.S2);d.push({id:'thin',name:'South wall',page:16,title:'The south wall is getting thin',
    why:`It’s ${mm(s.read.S2)} at the bottom and the limit is ${mm(LIMIT)}. It lost ${mm(lost('S2')(s.read.S2))} in ${YEARS} years, so it reaches the limit in about ${y.toFixed(1)} years.`,
    ask:'What should the client do?',opts:[['a','Repair it before filling','Repair the bottom of the south wall before the tank is filled again.'],['b','Ask an engineer first','An engineer must check the bottom of the south wall before the tank is filled again.']]})}
  if(s.kept)d.push({id:'odd',name:'West wall, middle',page:18,title:'One reading looks wrong',why:`The west wall reads ${mm(s.read.W1)} in the middle. In 2022 it was ${mm(PREV.W1)}. Steel doesn’t grow, so either the reading is off or someone repaired the wall.`,
    ask:'What should the report do with it?',opts:[['a','Leave it out and say so','The middle of the west wall was measured, but the reading looked wrong and has been left out.'],['b','Keep it with a warning',`The middle of the west wall reads ${mm(s.read.W1)}. This looks wrong and should be measured again.`]]});
  d.push({id:'where',name:'Rust around the pipe',page:23,title:'Your note and your photo disagree',why:'You said “rust around the north pipe”. But you took photo 14 between two readings on the east wall.',
    ask:'Which wall is the pipe on?',opts:[['a','East wall','There is rust around the pipe on the east wall.'],['b','North wall','There is rust around the pipe on the north wall.']]});
  d.push({id:'word',name:'Rust near the top',page:22,title:'I changed your words',why:'You said “bit of rust near the top”. I wrote “light surface rust”, because the 2022 report used those words.',
    ask:'Is that what you saw?',opts:[['a','Yes, light surface rust','There is light surface rust near the top of the wall.'],['b','No, use my words','There is a bit of rust near the top of the wall.']]});
  d.push({id:'floor',name:'The floor',page:28,title:'Nobody checked the floor',why:'The job asks for readings on the floor. There aren’t any.',
    ask:'What should the report say?',opts:[['a','Say it wasn’t checked','The floor was not checked on this visit.'],['b','Book a second visit','The floor was not checked. A second visit is needed before the tank is filled.']]});
  return d.map(x=>({...x,pick:x.opts.find(o=>o[0]===s.dec[x.id])}));
}
const open=s=>decisions(s).filter(d=>!d.pick);
// Sent means the phone has had signal since. Only then can the office see this tank.
const inOffice=s=>s.signed&&s.out;
const canSign=s=>done(s)&&!open(s).length;
const usable=s=>SPOTS.filter(p=>s.read[p.id]!=null&&!isOdd(p.id,s.read[p.id]));
const thinnest=s=>usable(s).reduce((a,b)=>s.read[b.id]<s.read[a.id]?b:a);

const FIXED={1:['Cover','Tank 7, inside inspection, January 2027.','The job sheet'],3:['What was checked','The wall, roof, pipes, valves and ladder.','The job sheet'],4:['Safety on the day','The air inside was tested before anyone went in.','The entry permit'],5:['About the tank','Built in 2004. It holds diesel. The wall was 10.0 mm thick when it was new.','The 2022 report'],6:['Drawing','The drawing hasn’t changed since 2022.','The 2022 report'],7:['Tools used','One thickness gauge, checked that morning.','The gauge'],24:['Ladder','The ladder is firm and all its steps are there.','Voice note 5'],25:['Roof, outside','No damage was seen.','Voice note 6'],26:['Roof, inside','No damage was seen.','Voice note 7'],27:['Air vents','Both vents are clear.','Photos 17 and 18'],29:['Drain','The drain is clear.','Photo 19'],30:['Welds','No cracks were seen in the welds that were looked at.','Voice note 8'],31:['Valves','All 3 valves open and close.','Voice note 9'],38:['Gauge check','The gauge read 10.0 mm on a 10.0 mm test block.','The gauge'],39:['Notes','Nothing else was written down.','The job sheet']};
function page(n,s){ // returns {title, lines:[{t,src,wait,mine}]}
  const D=decisions(s),line=(id)=>{const d=D.find(x=>x.id===id);return d?d.pick?{t:d.pick[2],src:'You decided',mine:1}:{t:d.title+'.',src:'Waiting for you',wait:d.id}:null};
  const sp=SPOTS.find(p=>p.page===n);
  if(n===2){const t=thinnest(s),c=usable(s).length;return{title:'Summary',lines:[{t:s.kept?`${c} of 12 places on the wall have a good reading. The middle of the west wall doesn’t.`:`${c} of 12 places on the wall were measured.`,src:'The readings'},{t:`The thinnest is ${mm(s.read[t.id])}, on the ${t.side.toLowerCase()} wall at the ${t.row}. The limit is ${mm(LIMIT)}.`,src:'The readings'},line('thin'),line('odd'),line('where'),line('word'),line('floor')].filter(Boolean)}}
  if(sp){const v=s.read[sp.id];if(v==null)return{title:place(sp.id),lines:[{t:'Not measured yet.',src:'Waiting for the phone',idle:1}]};
    const L=[{t:`${mm(v)} today. It was ${mm(PREV[sp.id])} in 2022.`,src:'The reading'}];if(isOdd(sp.id,v))L.push(line('odd'));else{L.push({t:`It lost ${mm(lost(sp.id)(v))} in ${YEARS} years, so there ${atLimit(v)?'is':'are'} ${lifeText(life(v,PREV[sp.id]))}.`,src:'Worked out from the readings'})}
    if(sp.id==='S2'){if(s.photo)L.push({t:'Photo 21 shows the thin area.',src:'Photo 21'});L.push(line('thin'))}return{title:place(sp.id),lines:L}}
  if(n===20){const u=usable(s).reduce((a,b)=>PREV[b.id]-s.read[b.id]>PREV[a.id]-s.read[a.id]?b:a);return{title:'Wear since 2022',lines:[{t:`The ${u.side.toLowerCase()} wall lost the most at the ${u.row}: ${mm(lost(u.id)(s.read[u.id]))} in ${YEARS} years.`,src:'Worked out from the readings'}]}}
  if(n===21){const u=usable(s).reduce((a,b)=>life(s.read[b.id],PREV[b.id])<life(s.read[a.id],PREV[a.id])?b:a),y=life(s.read[u.id],PREV[u.id]);return{title:'Time left',lines:[{t:`The first place to reach the limit will be the ${u.side.toLowerCase()} wall at the ${u.row}, with ${lifeText(y)}.`,src:'Worked out from the readings'}]}}
  if(n===22)return{title:'Surface rust',lines:[line('word')]};
  if(n===23)return{title:'Pipes',lines:[line('where')]};
  if(n===28)return{title:'Floor',lines:[line('floor')]};
  if(n>=32&&n<=37){const a=(n-32)*4+1;return{title:'Photos',lines:[{t:n===37&&!s.photo?'Photos 22 to 24, with the time and place each one was taken. The phone asked for photo 21 and it was skipped.':`Photos ${a} to ${a+3}, with the time and place each one was taken.`,src:'The phone'}]}}
  if(n===40)return{title:'Signature',lines:s.signed?[{t:'Signed by Dave, January 2027.',src:'You signed',mine:1},{t:`Dave opened ${s.seen.length} of the 40 pages himself before he signed.`,src:'Kept by the report'},{t:'Signing means the report is right. It doesn’t mean the tank is safe to fill.',src:'The same on every report'}]:[{t:'Not signed yet.',src:'Waiting for you',idle:1}]};
  const f=FIXED[n];return{title:f[0],lines:[{t:f[1],src:f[2]}]};
}
const waits=(n,s)=>n!==2&&page(n,s).lines.some(l=>l.wait);

// The signed reports of the other tanks: thinnest reading, where, when, and the reading before it
const TANKS=[['Tank 1',2026,3,8.9,'East wall, bottom',9.3,5],['Tank 2',2025,9,8.1,'North wall, bottom',8.8,5],['Tank 3',2026,6,5.7,'South wall, bottom',7.6,5],['Tank 4',2024,5,9.1,'West wall, bottom',9.4,5],['Tank 5',2025,2,5.8,'South wall, bottom',6.9,5],['Tank 6',2026,4,7.2,'South wall, middle',7.9,5],['Tank 8',2025,11,8.4,'East wall, bottom',8.9,5],['Tank 9',2026,10,5.9,'West wall, bottom',6.7,5],['Tank 10',2026,8,6.9,'South wall, bottom',7.8,5]].map(([name,y,m,now,where,prev,yrs])=>({name,y,m,now,where,prev,yrs,left:life(now,prev,yrs,monthsAgo(y,m)/12),rate:(prev-now)/yrs}));
function fleet(s){const t=[...TANKS];if(inOffice(s)){const u=thinnest(s),v=s.read[u.id];t.push({name:'Tank 7',y:2027,m:1,now:v,where:place(u.id),prev:PREV[u.id],yrs:YEARS,left:life(v,PREV[u.id]),rate:(PREV[u.id]-v)/YEARS,fresh:1})}return t.sort((a,b)=>+a.name.slice(5)-+b.name.slice(5))}
const list=a=>a.length<2?a.join(''):a.slice(0,-1).join(', ')+' and '+a.at(-1);
const QS=[
 {q:'Which tanks were over the corrosion limit in 2026?',read:`“Over the limit” means ${mm(LIMIT)} or thinner, in a report signed in 2026.`,run(s){const h=fleet(s).filter(t=>t.y===2026&&atLimit(t.now));const o=fleet(s).filter(t=>t.y!==2026&&atLimit(t.now));return{hit:h,say:`${list(h.map(t=>t.name))}.`,more:h.map(t=>`${t.name} was ${mm(t.now)}`).join(' and ')+'.'+(o.length?` ${list(o.map(t=>t.name))} was too, but in ${o[0].y}.`:'')}}},
 {q:'Which tank is wearing fastest?',read:'“Fastest” means the most steel lost per year at the tank’s thinnest place, between its last two readings.',run(s){const r=Math.max(...fleet(s).map(t=>t.rate)),h=fleet(s).filter(t=>r-t.rate<1e-9);return{hit:h,say:h.length>1?`${list(h.map(t=>t.name))}, at the same speed.`:`${h[0].name}.`,more:`${h.length>1?'Each':'It'} loses about ${h[0].rate.toFixed(2)} mm a year.`}}},
 {q:'Which tanks should we visit first in 2027?',read:'“First” means the tank’s thinnest place is at the limit already, or less than 5 years away from it today.',run(s){const h=fleet(s).filter(t=>t.left<5).sort((a,b)=>a.left-b.left||a.now-b.now),b=h.filter(t=>t.left<=0),c=h.filter(t=>t.left>0);return{hit:h,say:`${list(h.map(t=>t.name))}.`,more:`${list(b.map(t=>t.name))} are already at or past the limit.`+(c.length?' '+c.map(t=>`${t.name} has ${lifeText(t.left)}`).join('. ')+'.':'')}}}
];
if(typeof module!=='undefined')module.exports={LIMIT,SPOTS,PREV,SAVED,TODO,fresh,press,finish,done,decisions,open,canSign,inOffice,isOdd,page,waits,fleet,QS,life,lifeText,atLimit,say,thinnest,usable,TANKS};
