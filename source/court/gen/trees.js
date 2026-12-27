import {Tree,TreePreset} from '@dgreenheck/ez-tree';
import * as T from 'three';
const J=o=>JSON.parse(JSON.stringify(o));
// name, preset, target height in metres, detail levels: [segment scale, leaf count scale, leaf size scale, keep twig wood]
const K=[
 {n:'ash',p:'Ash Medium',h:11.5,bark:'oak',seed:36330},
 {n:'oak',p:'Oak Medium',h:12.5,bark:'oak',seed:41},
 {n:'birch',p:'Aspen Medium',h:13.5,bark:'birch',seed:77},
];
const LV=[{l:1,s:.86,tw:3},{l:.44,s:1.22,tw:2},{l:.12,s:2.2,tw:1}];
window.presets=Object.keys(TreePreset||{});
function rays(n){const a=[];for(let i=0;i<n;i++){const y=1-(i+.5)/n*1.25,r=Math.sqrt(Math.max(0,1-y*y)),t=i*2.399963;a.push([Math.cos(t)*r,y,Math.sin(t)*r])}return a}
window.grow=(ki,li)=>{const k=K[ki],L=LV[li],t=new Tree();const o=J(TreePreset[k.p]);o.seed=k.seed;o.leaves.count=Math.round(o.leaves.count*(k.n==='birch'?4.6:2.3));
 const base=J(o);for(const s in o.branch.segments)o.branch.segments[s]=Math.max(3,Math.round(o.branch.segments[s]*[1,.6,.42][li]));for(const s in o.branch.sections)o.branch.sections[s]=Math.max(2,Math.round(o.branch.sections[s]*[1,.7,.45][li]));
 t.loadFromJson(o);
 const br=t.branches||{},lf=t.leaves,bg=t.branchesMesh.geometry,lg=t.leavesMesh.geometry;bg.computeBoundingBox();lg.computeBoundingBox();const H=Math.max(bg.boundingBox.max.y,lg.boundingBox.max.y),S=k.h/H;
 // leaves come as crossed cards of 4 vertices: thin them out evenly and grow the ones that stay
 const P=lg.attributes.position.array,U=lg.attributes.uv.array,nq=P.length/12;const cards=[];const per=2;const groups=nq/per;let acc=0;
 for(let g=0;g<groups;g++){acc+=L.l;if(acc<1)continue;acc-=1;for(let q=0;q<(li===2?1:per);q++){const b=(g*per+q)*12;let c=[0,0,0];for(let v=0;v<4;v++)for(let a=0;a<3;a++)c[a]+=P[b+v*3+a]/4;cards.push({b,u:(g*per+q)*8,c})}}
 // how much sky each card sees, through a grid of leaf density
 const bb=lg.boundingBox,N=28,ex=[0,1,2].map(a=>bb.max.getComponent(a)-bb.min.getComponent(a)),mn=[0,1,2].map(a=>bb.min.getComponent(a)),cell=Math.max(...ex)/N,D=new Float32Array(N*N*N);const id=(x,y,z)=>x<0||y<0||z<0||x>=N||y>=N||z>=N?-1:x+y*N+z*N*N,ix=(p,a)=>Math.floor((p-mn[a])/cell);
 for(let q=0;q<nq;q++){const c=[0,0,0];for(let v=0;v<4;v++)for(let a=0;a<3;a++)c[a]+=P[q*12+v*3+a]/4;const i=id(ix(c[0],0),ix(c[1],1),ix(c[2],2));if(i>=0)D[i]++}
 let av=0,cn=0;for(const d of D)if(d){av+=d;cn++}av/=cn;const R=rays(26),see=c=>{let s=0,w=0;for(const r of R){let o=0;for(let st=1.2;st<11;st+=1){const i=id(ix(c[0]+r[0]*st*cell,0),ix(c[1]+r[1]*st*cell,1),ix(c[2]+r[2]*st*cell,2));if(i<0)break;o+=D[i]/av}const we=.35+Math.max(0,r[1]);s+=Math.exp(-o*.34)*we;w+=we}return s/w};
 let cx=0,cy=0,cz=0;for(const c of cards){cx+=c.c[0];cy+=c.c[1];cz+=c.c[2]}cx/=cards.length;cy/=cards.length;cz/=cards.length;
 const lp=[],lu=[],la=[],li2=[];cards.forEach((c,i)=>{const s=see(c.c),o=lp.length/3;for(let v=0;v<4;v++){for(let a=0;a<3;a++)lp.push((c.c[a]+(P[c.b+v*3+a]-c.c[a])*L.s)*S);lu.push(U[c.u+v*2],U[c.u+v*2+1]);la.push(s,(i*37%256)/255)}li2.push(o,o+1,o+2,o,o+2,o+3)});
 // wood: drop twigs thinner than a finger at the far levels
 const bp=bg.attributes.position.array,bn=bg.attributes.normal.array,bu=bg.attributes.uv.array,ix2=bg.index.array;const wi=[],lim=[0,.022,.05][li];for(let i=0;i<ix2.length;i+=3){const[a,b,c]=[ix2[i],ix2[i+1],ix2[i+2]];const d=(m,n)=>Math.hypot(bp[m*3]-bp[n*3],bp[m*3+1]-bp[n*3+1],bp[m*3+2]-bp[n*3+2])*S,e=Math.min(d(a,b),d(b,c),d(a,c));if(e<lim)continue;wi.push(a,b,c)}
 const map=new Map,vp=[],vn=[],vu=[],vi=[];for(const v of wi){let m=map.get(v);if(m===undefined){m=vp.length/3;map.set(v,m);vp.push(bp[v*3]*S,bp[v*3+1]*S,bp[v*3+2]*S);vn.push(bn[v*3],bn[v*3+1],bn[v*3+2]);vu.push(bu[v*2],bu[v*2+1])}vi.push(m)}
 return{name:k.n,bark:k.bark,leaf:o.leaves.type,h:k.h,S,centre:[cx*S,cy*S,cz*S],box:[lg.boundingBox.min.toArray().map(v=>v*S),lg.boundingBox.max.toArray().map(v=>v*S)],lp,lu,la,li:li2,vp,vn,vu,vi,ltri:li2.length/3,wtri:vi.length/3,skyMin:Math.min(...la.filter((_,i)=>i%2==0)),skyMax:Math.max(...la.filter((_,i)=>i%2==0)),trunk:o.branch.radius[0]*S}};
