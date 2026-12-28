import {morning,by_age,by_scan,run,CRATES,FRUIT,SHOPS,rng,shop_week} from './src/plan';
const M=+(process.argv[2]||300);let a=0,b=0,ab=0,bb=0,ah=0,bh=0,worse=0,bad=0,t=0,ran=0;const L:any[]=[];
for(let s=1;s<=M;s++){const c=morning(s),A=run(c,by_age(c));const t0=performance.now();const p=by_scan(c);t+=performance.now()-t0;const B=run(c,p);
 for(const W of[A,B]){let x=0,y=0;W.fruit.forEach(q=>q.forEach(f=>{if(f.sold<9)x++;if(f.gone<9)y++;if(f.sold<9&&f.gone<9)bad++}));if(x!==W.sold||y!==W.binned||W.sold+W.binned+W.hard!==CRATES*FRUIT)bad++;for(let k=0;k<4;k++)if(W.plan.filter(q=>q===k).length!==3)bad++}
 const r=rng(s*7);const q=[0,0,0,1,1,1,2,2,2,3,3,3].map(v=>[r(),v]).sort((x,y)=>x[0]-y[0]).map(x=>x[1]);ran+=run(c,q).binned;
 a+=A.binned;b+=B.binned;ab+=A.bare;bb+=B.bare;ah+=A.hard;bh+=B.hard;if(B.binned>A.binned)worse++;L.push([s,A.binned,B.binned,A.bare.toFixed(1),B.bare.toFixed(1),A.hard,B.hard])}
const T=M*CRATES*FRUIT;console.log('thrown away: by age',(100*a/T).toFixed(1)+'%','by scan',(100*b/T).toFixed(1)+'%','random',(100*ran/T).toFixed(1)+'%','| bare days',(ab/M).toFixed(1),(bb/M).toFixed(1),'| hard',(ah/M).toFixed(1),(bh/M).toFixed(1),'| scan worse on',worse,'of',M,'| broken',bad,'|',(t/M).toFixed(0),'ms');
L.sort((x,y)=>(y[1]-y[2])-(x[1]-x[2]));console.log(L.slice(0,8).map(x=>x.join(' ')).join('\n'));console.log('middle',L[L.length>>1].join(' '));
