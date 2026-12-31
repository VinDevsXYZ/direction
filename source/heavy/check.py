"""Fly the same 300 random flights in Python and in the browser code, and compare where every drone ends up."""
import random, subprocess, json, fly
random.seed(4)
jobs = []
for n in range(300):
    jobs.append(dict(mb=round(random.uniform(.6, 4.2), 2), legs=[[random.uniform(-12, 12), random.uniform(-12, 12), random.uniform(.5, 12), random.uniform(-3, 3), random.randint(200, 900)] for _ in range(4)], wind=[random.uniform(-4, 4), 0, random.uniform(-4, 4)]))
js = "import{make,step}from'./src/fly.js';let d='';process.stdin.on('data',x=>d+=x).on('end',()=>console.log(JSON.stringify(JSON.parse(d).map(j=>{const s=make(j.mb);for(const[a,b,h,y,n]of j.legs)for(let i=0;i<n;i++)step(s,a,b,h,y,j.wind);return[...s.p,...s.v,...s.q,...s.w,s.wh]}))))"
out = json.loads(subprocess.run(['node', '--input-type=module', '-e', js], input=json.dumps(jobs), capture_output=True, text=True, check=True).stdout)
worst, yaw_ok, lost = 0, 0, 0
for j, o in zip(jobs, out):
    s = fly.new(j['mb'])
    for a, b, h, y, n in j['legs']:
        for _ in range(n):
            fly.step(s, (a, b), h, y, j['wind'])
    worst = max(worst, max(abs(p - q) for p, q in zip(s['p'] + s['v'] + s['q'] + s['w'] + [s['wh']], o)))
    R = fly.rot(s['q']); lost += R[1][1] < .3
print('300 flights, biggest difference', worst, '| upside down or tumbling at the end:', lost)
