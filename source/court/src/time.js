export const FACING=238,LAT=59.34,LON=18.06,DAY=Date.UTC(2027,7,28),ZONE=2;
export const rad=Math.PI/180,mix=(a,b,t)=>a+(b-a)*t,cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),ss=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)};
export function sunAt(h){const d=(DAY+(h-ZONE)*36e5)/864e5-10957.5,g=(357.529+.98560028*d)*rad,q=280.459+.98564736*d,L=(q+1.915*Math.sin(g)+.02*Math.sin(2*g))*rad,e=(23.439-3.6e-7*d)*rad,ra=Math.atan2(Math.cos(e)*Math.sin(L),Math.cos(L)),dec=Math.asin(Math.sin(e)*Math.sin(L)),st=(18.697374558+24.06570982441908*d)*15*rad+LON*rad,H=st-ra,p=LAT*rad;
 const alt=Math.asin(Math.sin(p)*Math.sin(dec)+Math.cos(p)*Math.cos(dec)*Math.cos(H)),az=Math.atan2(Math.sin(H),Math.cos(H)*Math.sin(p)-Math.tan(dec)*Math.cos(p))/rad+180;return{alt:alt/rad,az:(az%360+360)%360}}
export const rel=s=>((s.az-FACING+540)%360)-180;
export const dirOf=s=>{const r=rel(s)*rad,a=s.alt*rad;return[Math.sin(r)*Math.cos(a),Math.sin(a),-Math.cos(r)*Math.cos(a)]};
export const cloudAt=h=>ss(11.6,13,h)*(1-ss(15.1,16.3,h)),rainAt=h=>ss(12.9,13.1,h)*(1-ss(14.85,15,h)),wetAt=h=>ss(12.95,13.4,h)*(1-ss(15.2,16.05,h)),lampsAt=h=>ss(19.15,19.3,h);
// sunlight left after the trip through the air, same numbers as the sky
export const sunTint=(alt,haze=1)=>{const a=Math.max(alt,-1)*rad,m=1/(Math.sin(Math.max(a,0))+.50572*Math.pow(Math.max(a/rad,0)+6.07995,-1.6364)),R=[5.8e-6,13.5e-6,33.1e-6],o=[.65e-6,1.881e-6,.085e-6];return R.map((r,i)=>Math.exp(-(r*8000+o[i]*8000*1.8+21e-6*1.1*1200*haze)*m))};
let seed=7;export const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;export const reseed=s=>{seed=s};
