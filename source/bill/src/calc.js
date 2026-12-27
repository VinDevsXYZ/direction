// All money in cents, so nothing is ever rounded twice.
export const FIRST=5000; // the part of each year's care the patient pays before insurance starts
export const LINES=[{id:'fill',tooth:19,price:18000,pays:80},{id:'front',tooth:8,price:26000,pays:80},{id:'crown',tooth:30,price:71000,pays:60}];
export function work(lines=LINES,first=FIRST){let left=first;const rows=lines.map(l=>{const own=Math.min(left,l.price);left-=own;const rest=l.price-own,ins=Math.round(rest*l.pays/100);return{...l,own,rest,ins,you:l.price-ins}});
 const sum=k=>rows.reduce((a,r)=>a+r[k],0);return{rows,price:sum('price'),ins:sum('ins'),you:sum('you')}}
// held lines wait for the dentist; if they are taken off, insurance is worked out again without them
export function bill(held=[]){const all=work(),wait=all.rows.filter(r=>held.includes(r.id)).reduce((a,r)=>a+r.you,0);return{...all,wait,now:all.you-wait,without:work(LINES.filter(l=>!held.includes(l.id))).you}}
export const usd=c=>{const s=(Math.abs(c)/100).toFixed(c%100?2:0).replace(/\B(?=(\d{3})+(?!\d))/g,',');return(c<0?'-':'')+'$'+s};
