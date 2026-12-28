import {open,read,N,rng,make_batch,judge,real_failure,time_of,HOLD_LIMIT,LIMIT} from './src/engine';
const g=(r:any)=>Math.sqrt(-2*Math.log(1-r()))*Math.cos(2*Math.PI*r());
for(const f of[4,4.4,5,7,8,9,10,11,12,13])console.log(f,open(f).toFixed(3));console.log('limit',HOLD_LIMIT.toFixed(3));
const H:any={};const r=rng(5),b=new Float32Array(N);let w=0,s=0,m=0,big=0;for(let k=0;k<20000;k++){const f=4+(HOLD_LIMIT-4)*r();const t=open(f,b);for(let i=0;i<N;i++)b[i]+=.006*g(r);const q=read(b),e=q-t;if(Math.abs(e)>.15){if(!big)console.log('eg',f,t,q);big++}if(!isFinite(e)){H[Math.round(f)]=(H[Math.round(f)]||0)+1;continue}w=Math.max(w,Math.abs(e));s+=e*e;m+=e}
console.log('reader: worst',w.toFixed(3),'rms',Math.sqrt(s/20000).toFixed(4),'bias',(m/20000).toFixed(4),'big',big,H);
const tr=new Float32Array(N);for(const f of [4.4,9,11]){open(f,tr);console.log(f,Array.from(tr).filter((_,i)=>i%10==0).map(x=>x.toFixed(2)).join(' '))}
const M=+(process.argv[2]||300);let t0=performance.now();const c:any={};let inr=0,fr=0,off:number[]=[];
for(let q=0;q<M;q++){const B=make_batch(1000+q),J=judge(B.times),o=(c[B.kind]??={n:0,right:0,miss:0,extra:0,failpass:0,kind:0});o.n++;const hit=J.found.some(f=>B.bad&&f.engine==B.bad[0]&&f.valve==B.bad[1]);const ex=J.found.filter(f=>!(B.bad&&f.engine==B.bad[0]&&f.valve==B.bad[1])).length;if(B.bad&&!hit)o.miss++;if(ex)o.extra++;if((!B.bad||hit)&&!ex)o.right++;if(J.passed.some(x=>!x))o.failpass++;
 if(hit){const f=J.found.find(f=>f.engine==B.bad![0]&&f.valve==B.bad![1])!;if((B.kind=='late')==(f.late&&!f.slowing)&&(B.kind=='hidden')==(!f.late&&f.slowing))o.kind++;const T=real_failure(B);if(T&&f.fails){fr++;if(T>=f.soon!&&T<=f.far!)inr++;off.push(Math.abs(f.fails-T)/T)}}}
console.log(c,'time per batch',((performance.now()-t0)/M).toFixed(1),'ms');off.sort((a,b)=>a-b);console.log('failure in range',inr,'/',fr,'median off',off[off.length>>1],'p95',off[Math.floor(off.length*.95)]);
