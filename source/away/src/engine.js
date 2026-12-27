// What happens to the readings. No screen in here: the page and the tests run this same file.
export const EVERY=28,LIMIT=130,KEEP=24*3600,QUIET=120,GO=900,JOIN=300,BATCH=8;   // seconds. One reading every 28 s, a day of storage on the wrist
export const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};

// the band numbers every reading and holds on to it until the cloud says it arrived
export class Band{
  constructor(){this.id=0;this.held=[];this.dropped=0}
  read(t,pulse){this.held.push({id:++this.id,t,pulse});while(this.held.length&&t-this.held[0].t>KEEP){this.held.shift();this.dropped++}}
  // the newest one goes first, so the nurse sees how he is now before the old ones fill in
  next(){const h=this.held;return h.length<=BATCH?h.slice():[h[h.length-1],...h.slice(0,BATCH-1)]}
  got(ids){const s=new Set(ids);this.held=this.held.filter(r=>!s.has(r.id))}
}
// the connection can lose messages, send them twice and mix up the order
export class Road{
  constructor(rand,o={}){this.r=rand;this.o=o}
  carry(a){const{o,r}=this,b=[];for(const m of a){if(o.lose&&r()<.5)continue;b.push(m);if(o.twice&&r()<.5)b.push(m)}if(o.mix)for(let i=b.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[b[i],b[j]]=[b[j],b[i]]}return b}
  back(ids){return this.o.lose?ids.filter(()=>this.r()<.5):ids}
}
// the cloud keeps each reading once, in the right place, and decides what the nurse hears about
export class Cloud{
  constructor(){this.rows=[];this.ids=new Set;this.copies=0;this.top=0;this.away=null;this.news=null;this.rings=[];this.high=0;this.told=-1;this.warned=false}
  get last(){return this.rows.length?this.rows[this.rows.length-1]:null}
  get waiting(){return this.top-this.ids.size}
  take(a,top,t){
    const was=this.last,ids=[];
    for(const m of a){ids.push(m.id);if(this.ids.has(m.id)){this.copies++;continue}this.ids.add(m.id);if(m.pulse>LIMIT)this.high++;let i=this.rows.length;while(i&&this.rows[i-1].t>m.t)i--;this.rows.splice(i,0,{...m,late:t-m.t>QUIET})}
    if(a.length)this.top=Math.max(this.top,top);
    if(was&&this.last.t-was.t>QUIET&&!this.away)this.away={from:was.t,to:this.last.t};
    if(a.length)this.warned=false;
    if(!this.waiting)this.settle(t);
    return ids}
  // everything up to now is in: say what happened, once
  settle(t){
    const s=this.spells().filter(q=>q.b>this.told),now=this.last;if(!now)return;const w=this.away;this.away=null;
    for(const q of s){const going=now.t-q.b<EVERY*1.5,known=q.a<=this.told;if(!known)this.ring(t,going?'now':'past',q);this.told=q.b}
    if(w){const r=this.rows.filter(x=>x.t>w.from&&x.t<=w.to),p=r.map(x=>x.pulse);this.news={t,from:w.from,to:w.to,n:r.length,lo:Math.min(...p),hi:Math.max(...p),spells:this.spells().filter(q=>q.b>w.from&&q.a<=w.to)}}}
  ring(t,kind,q){this.rings.push({t,kind,...q})}
  // called as time passes: silence for too long is news as well
  tick(t){if(this.last&&!this.warned&&t-this.last.t>=GO){this.warned=true;this.ring(t,'silent',{a:this.last.t})}}
  state(t){if(!this.last)return{k:'none'};const age=t-this.last.t;return{k:age<QUIET?(this.waiting?'filling':'live'):this.warned?'go':'quiet',age,pulse:this.last.pulse,t:this.last.t}}
  // stretches over the limit. A short dip in the middle doesn't make it two
  spells(){const o=[];let c=null;for(const r of this.rows)if(r.pulse>LIMIT){if(c&&r.t-c.b<=JOIN){c.b=r.t;c.top=Math.max(c.top,r.pulse);c.n++}else o.push(c={a:r.t,b:r.t,top:r.pulse,n:1})}return o}
}
// the made-up patient: a resting pulse, a bit more when he walks, and now and then a racing heart
export const pulseAt=(t,walk=0,race=0)=>Math.round(75+Math.sin(t/97)*1.8+Math.sin(t/31+2)*1.3+Math.sin(t/11.3)*.8+walk*13+race*63);
