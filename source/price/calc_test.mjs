import {quote,dayName,flat,nest,FREE} from './src/calc.js';
let bad=0;const ok=(c,m)=>{if(!c){bad++;console.log('BAD',m)}};
for(const p of [{a:120,b:160,w:120,t:8,h:4,q:40},{a:200,b:240,w:200,t:8,h:4,q:40},{a:90,b:90,w:70,t:5,h:2,q:10},{a:200,b:240,w:200,t:12,h:8,q:100},{a:120,b:160,w:120,t:8,h:4,q:300}]){const r=quote(p);console.log(JSON.stringify(p),'flat',r.L.toFixed(1),'kg',r.kg.toFixed(2),'per',r.n.per,'sheets',r.sheets,'/',r.have,'plan',r.plan.toFixed(1),'real',r.real.toFixed(1),'h',r.hours.toFixed(1),'steel',r.steel.toFixed(2),'work',r.work.toFixed(2),'each',r.each,'total',r.total.toFixed(0),'lost',r.lost.toFixed(0),dayName(r.day),r.friday)}
// every setting: pieces must really fit on the sheet, totals must add up, bigger must never be cheaper
let n=0;for(const t of[5,8,10,12])for(const h of[2,4,8])for(let a=90;a<=200;a+=22)for(let b=90;b<=240;b+=30)for(let w=70;w<=200;w+=26)for(const q of[1,7,40,200]){n++;const r=quote({a,b,w,t,h,q});ok(r.n.nx*(r.n.w+8)-8+20<=2500.001&&r.n.ny*(r.n.h+8)-8+20<=1250.001&&r.n.per>0,'fit');ok(r.n.per*r.sheets>=q&&r.n.per*(r.sheets-1)<q,'sheets');ok(r.kg<r.steelKg,'waste');ok(Math.abs(r.each*q-r.total)<.01&&r.each*1.0001>=(r.steel+r.work)*1.12,'sum');ok(isFinite(r.total)&&r.real>=r.plan,'num');
 const s=quote({a,b,w:w+26,t,h,q});ok(s.kg>r.kg,'kg');const z=quote({a,b,w,t,h,q:q+1});ok(z.total>=r.total-.11*q,'qty '+[a,b,w,t,h,q,r.total,z.total])}
console.log(n,'settings checked,',bad,'wrong');
// weight by hand: 8 mm plate 100x100 = 0.628 kg
console.log('100x100x8 by hand',(100*100*8*7850e-9).toFixed(3));
