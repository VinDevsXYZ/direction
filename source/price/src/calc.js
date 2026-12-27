// Everything a workshop would work out on paper. Sizes in mm, money in euros. Nothing here touches the screen.
export const SHEET=[2500,1250],GAP=8,EDGE=10,RHO=7850e-9,HOLE=13,RATE=68,STEEL=1.45,ON_STEEL=1.15,PROFIT=1.12,SETUP=35;
export const SPEED={5:2600,8:1900,10:1500,12:1200},PIERCE={5:1,8:1.5,10:2,12:2.6};      // laser mm per minute, seconds per start
export const STOCK={5:3,8:1,10:2,12:1},ARRIVES=3;                                       // whole sheets on the rack, new steel lands on Thursday
export const DAYS=['Monday','Tuesday','Wednesday','Thursday','Friday'],FREE=[3,2.5,4,5,4,5,6,5.5,6,6];      // hours nobody has booked yet, two weeks from Monday 11 January 2027
export const PAST=[ // jobs that are finished: what was planned per piece, and what people really logged
 {n:'Gate hinge plate',t:5,kg:.7,h:2,plan:2.9,real:3.2},{n:'Shelf bracket',t:5,kg:1.1,h:4,plan:3.3,real:3.9},{n:'Cable tray foot',t:5,kg:1.6,h:4,plan:3.6,real:4.1},
 {n:'Pump foot',t:8,kg:1.4,h:4,plan:3.9,real:4.9},{n:'Motor bracket',t:8,kg:2.3,h:4,plan:4.3,real:5.5},{n:'Ladder mount',t:8,kg:3.8,h:8,plan:5.6,real:7.4},
 {n:'Gearbox support',t:10,kg:3.1,h:4,plan:4.8,real:6.3},{n:'Conveyor corner',t:10,kg:4.9,h:8,plan:6.4,real:8.9},{n:'Trailer step',t:12,kg:4.4,h:4,plan:5.4,real:7.4},{n:'Loader stop',t:12,kg:7.2,h:8,plan:7.6,real:11.1}];
export function flat(p){const r=p.t,ba=Math.PI/2*(r+.42*p.t);return p.a-r-p.t+(p.b-r-p.t)+ba}
export function nest(L,W){const f=(s,x)=>Math.max(0,Math.floor((s-2*EDGE+GAP)/(x+GAP)));const A=[f(SHEET[0],L),f(SHEET[1],W)],B=[f(SHEET[0],W),f(SHEET[1],L)];return A[0]*A[1]>=B[0]*B[1]?{nx:A[0],ny:A[1],w:L,h:W,per:A[0]*A[1]}:{nx:B[0],ny:B[1],w:W,h:L,per:B[0]*B[1]}}
export function similar(p,kg){return PAST.map(j=>({...j,d:Math.abs(Math.log(j.t/p.t))*2.2+Math.abs(Math.log(j.kg/kg))+Math.abs(Math.log(j.h/p.h))*.4})).sort((x,y)=>x.d-y.d).slice(0,3)}
export function quote(p){
 const L=flat(p),W=p.w,area=L*W-p.h*Math.PI*HOLE*HOLE/4-(4-Math.PI)*36,kg=area*p.t*RHO,n=nest(L,W),sheets=Math.ceil(p.q/n.per),have=STOCK[p.t],short=Math.max(0,sheets-have);
 const edge=2*(L+W)-(8-2*Math.PI)*6+p.h*Math.PI*HOLE,cut=edge/SPEED[p.t]+(p.h+1)*PIERCE[p.t]/60,deburr=.7+edge/1500,bend=.6+kg*.06,move=.8+kg*.10,plan=cut+deburr+bend+move;
 const sim=similar(p,kg),k=sim.reduce((s,j)=>s+j.real,0)/sim.reduce((s,j)=>s+j.plan,0),real=plan*k,hours=(real*p.q+SETUP)/60;
 const sheetKg=SHEET[0]*SHEET[1]*p.t*RHO,steelKg=sheetKg/n.per,steel=steelKg*STEEL*ON_STEEL,work=hours/p.q*RATE,each=Math.ceil((steel+work)*PROFIT*10)/10,total=each*p.q;
 const paper=Math.ceil((steel+(plan*p.q+SETUP)/60/p.q*RATE)*PROFIT*10)/10*p.q;
 let left=hours,day=-1;for(let i=short?ARRIVES:0;i<FREE.length;i++){left-=FREE[i];if(left<=1e-9){day=i;break}}
 const before=FREE.slice(short?ARRIVES:0,5).reduce((a,b)=>a+b,0);
 return{L,W,area,kg,n,sheets,have,short,edge,cut,deburr,bend,move,plan,sim,k,real,hours,steelKg,steel,work,each,total,lost:total-paper,day,before,friday:day>=0&&day<=4}}
export const dayName=d=>d<0?null:d<5?DAYS[d]:DAYS[d-5]+' '+(11+7+d-5)+' January';
