// The percentages are the ones Envalior prints on its oil pan page.
export const CUT={alu:{w:20,c:20},steel:{w:40,c:50}};
export const LIM={kg:[.5,50],eur:[1,2000],n:[1,5000000]};
export const DEF={kg:4,eur:30,n:200000};
// typed text to a number inside the limits. A comma works as a decimal point. Returns null when it isn't a number we can use.
export function read(k,s){s=String(s).trim().replace(/\s/g,'');if(k==='n')s=s.replace(/[.,](?=\d{3}(\D|$))/g,'');else s=s.replace(',','.');if(!/^\d*\.?\d+$|^\d+\.$/.test(s))return null;let v=parseFloat(s);if(k==='n')v=Math.round(v);if(k==='eur')v=Math.round(v*100)/100;if(k==='kg')v=Math.round(v*1000)/1000;return v>=LIM[k][0]&&v<=LIM[k][1]?v:null}
// whole grams and whole cents, so nothing drifts
export function work(m,kg,eur,n){const q=CUT[m],g=Math.round(kg*1000),c=Math.round(eur*100),g2=Math.round(g*(100-q.w)/100),c2=Math.round(c*(100-q.c)/100);
  return{g,c,g2,c2,dg:g-g2,dc:c-c2,yg:(g-g2)*n,yc:(c-c2)*n,w:q.w,cost:q.c}}
