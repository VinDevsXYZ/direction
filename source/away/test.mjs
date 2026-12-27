import {Band,Road,Cloud,rng,pulseAt,EVERY,LIMIT,QUIET,GO,JOIN} from './src/engine.js';
let bad=0,made=0,copies=0,walks=0,past=0,now=0,silent=0,late=0;const N=+process.argv[2]||20000,fail=(k,m)=>{if(bad++<8)console.log('WRONG',k,m)};
for(let k=0;k<N;k++){
  const r=rng(k*7919+1),o={lose:r()<.5,twice:r()<.5,mix:r()<.5},b=new Band,c=new Cloud,road=new Road(r,o),truth=[];
  // when he's out of signal, and when his heart races
  const outs=[];let t=300+r()*1200;for(let i=0;i<1+Math.floor(r()*4);i++){const d=60+r()*r()*7200;outs.push([t,t+d]);t+=d+900+r()*2400}const end=t+1800,race=[];let q=r()*3000;while(q<end-2400){const d=60+r()*900;race.push([q,q+d]);q+=d+1200+r()*6000}
  for(let s=0;s<=end;s+=EVERY){
    const out=outs.some(w=>s>=w[0]&&s<w[1]),p=pulseAt(s,0,race.some(w=>s>=w[0]&&s<w[1])?1:0);b.read(s,p);truth.push([s,p]);made++;
    if(!out){const a=b.next(),g=c.take(road.carry(a),b.id,s);b.got(road.back(g))}
    c.tick(s);
    // never call an old number current
    const st=c.state(s);if((st.k==='live'||st.k==='filling')&&s-st.t>=QUIET)fail(k,'old number shown as now');
    if(c.ids.size+b.held.filter(h=>!c.ids.has(h.id)).length!==b.id)fail(k,'a reading went missing on the way')}
  for(let i=0;i<400&&b.held.length;i++)b.got(road.back(c.take(road.carry(b.next()),b.id,end)));
  if(b.held.length||c.rows.length!==truth.length)fail(k,`${c.rows.length} on screen, ${truth.length} measured`);
  c.rows.forEach((x,i)=>{if(x.t!==truth[i][0]||x.pulse!==truth[i][1])fail(k,'wrong value or wrong place')});
  // one ring for each stretch over the limit, worked out separately from the real readings
  const sp=[];for(const [s,p] of truth)if(p>LIMIT){const l=sp[sp.length-1];if(l&&s-l[1]<=JOIN)l[1]=s;else sp.push([s,s])}
  const rg=c.rings.filter(x=>x.kind!=='silent');if(rg.length!==sp.length)fail(k,`${rg.length} rings for ${sp.length} stretches`);sp.forEach((s,i)=>{if(rg[i]&&rg[i].a!==s[0])fail(k,'ring for the wrong stretch')});
  past+=rg.filter(x=>x.kind==='past').length;now+=rg.filter(x=>x.kind==='now').length;silent+=c.rings.length-rg.length;copies+=c.copies;late+=c.rows.filter(x=>x.late).length;walks+=outs.length}
console.log(JSON.stringify({patients:N,walks,readings:made,late,copies,'rang for something over':past,'rang for something now':now,'rang for silence':silent,wrong:bad}));
