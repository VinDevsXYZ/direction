const D=require('./src/data.js'),A=require('assert');
let s=D.fresh();A.equal(D.open(s).length,3);
D.press(s,'main');A.equal(s.val,8.8);D.press(s,'other');A.equal(s.step,'ready');D.press(s,'main');A.equal(s.val,8.8);D.press(s,'main');
D.press(s,'main');A.equal(s.val,6.5);D.press(s,'main');A.equal(s.step,'photo');A.equal(D.open(s).length,4);D.press(s,'main');
D.press(s,'main');A.equal(s.val,11.6);D.press(s,'main');A.equal(s.step,'odd');A.equal(s.read.W1,undefined);D.press(s,'main');D.press(s,'main');A.equal(s.val,9.4);D.press(s,'main');
D.press(s,'main');D.press(s,'main');A.equal(s.step,'done');A(!D.canSign(s));D.press(s,'main');A(s.out);
D.decisions(s).forEach(d=>s.dec[d.id]='a');A(D.canSign(s));
for(const q of D.QS){const r=q.run(s);console.log(q.q,'=>',r.say,r.more)}
s.signed=true;console.log('--- signed');for(const q of D.QS){const r=q.run(s);console.log(q.q,'=>',r.say,r.more)}
for(let n=1;n<=40;n++){const p=D.page(n,s);console.log(n,p.title,'|',p.lines.map(l=>l.t+' ['+l.src+']').join(' '))}
let k=D.fresh();for(let i=0;i<6;i++)D.press(k,'main'); // up to W1 ready... 
k=D.fresh();while(k.step!=='odd')D.press(k,'main');D.press(k,'other');A(k.kept);A.equal(D.open(k).length,5);while(k.step!=='done')D.press(k,'main');A(D.thinnest(k).id==='S2');console.log(D.page(18,k).lines,D.page(2,k).lines.length);
let f=D.fresh();D.finish(f);A(!f.kept&&f.photo&&f.out&&f.read.W1===9.4);
let a=D.fresh();for(let n=1;n<=40;n++)for(const l of D.page(n,a).lines)A(l&&l.t&&!/undefined|NaN|Infinity/.test(l.t),n);
console.log(D.decisions(s).map(d=>d.why+' / '+d.opts.map(o=>o[1])).join('\n'));console.log('ALL OK')
// one rule for the limit, and time that has already passed since a reading
A(D.atLimit(6)&&!D.atLimit(6.1));A.equal(D.life(6,8),0);
let z=D.fresh();D.finish(z);D.decisions(z).forEach(d=>z.dec[d.id]='a');z.signed=true;z.seen=[1,2,3,4,5,6];
A(D.QS[2].run(z).hit.some(t=>t.name==='Tank 10'));A(Math.abs(D.TANKS.find(t=>t.name==='Tank 10').left-4.583)<.01);
z.read.S2=6;A(D.QS[2].run(z).hit.find(t=>t.name==='Tank 7').left===0);A(/no time left/.test(D.page(16,z).lines[1].t));A(/Tank 7/.test(D.QS[2].run(z).more));
let q=D.fresh();while(q.step!=='photo')D.press(q,'main');D.press(q,'other');A(/skipped/.test(D.page(37,q).lines[0].t));A(/6 of the 40/.test(D.page(40,z).lines[1].t));
console.log('EXTRA OK',D.QS[2].run(z).say,D.QS[2].run(z).more)

// a kept bad reading is never counted as a good one, and signing alone doesn't reach the office
let w=D.fresh();while(w.step!=='odd')D.press(w,'main');D.press(w,'other');while(w.step!=='done')D.press(w,'main');
A.equal(D.usable(w).length,11);A(/^11 of 12/.test(D.page(2,w).lines[0].t));
D.decisions(w).forEach(d=>w.dec[d.id]='a');A(D.canSign(w));w.signed=true;A(!D.fleet(w).some(t=>t.name==='Tank 7'));w.out=true;A(D.fleet(w).some(t=>t.name==='Tank 7'));
// Tank 7 is judged at its thinnest place, like every other tank
const t7=D.fleet(z).find(t=>t.name==='Tank 7');A(Math.abs(t7.rate-(t7.prev-t7.now)/t7.yrs)<1e-9);console.log('FIXES OK')
