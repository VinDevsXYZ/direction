const S=require('./src/schedule.js'),{schedule:s,dateOf,weekdays:w}=S,f=t=>new Date(t).toUTCString().slice(0,11);
const b=s(),all=['steel','groundworks','electrical','roofing'];
const row=(n,x)=>console.log(n.padEnd(16),f(x.handover),'late',w(b.end-1,x.end-1),'|',x.path.join('>'),'|',Object.values(x.jobs).filter(j=>b.jobs[j.id]&&x.path.includes(j.id)).map(j=>j.id+':'+w(b.jobs[j.id].end-1,j.end-1)).join(' '));
row('plan',b);for(const u of Object.keys(S.UPDATES))row(u,s([u]));row('NOW',s(all));row('+interiors',s([...all,'interiors']));row('+sat',s(all,['saturdays']));row('+overlap',s(all,['overlap']));row('+both',s(all,['saturdays','overlap']));
const n=s(all);for(const j of Object.values(n.jobs))console.log(j.id.padEnd(8),f(dateOf(j.start)),f(dateOf(j.end-1)),'spare',n.spare(j.id));
// every day worked must be a real working day for that team, and nothing starts before the job it waits for
let bad=0;for(const o of [[],['saturdays'],['overlap'],['saturdays','overlap']])for(const u of [[],all,[...all,'interiors']]){const x=s(u,o);for(const j of Object.values(x.jobs)){if(j.on.length!==j.days)bad++;for(const i of j.on)if(!S.works(j.by,i,j.saturdays))bad++;for(const a of j.after){const e=x.jobs[a].end,ok=(j.early&&j.early[a])||0;let over=0;for(let i=j.start;i<e;i++)if(S.works(j.by,i))over++;if(over>ok)bad++}}}console.log('schedule errors',bad);
