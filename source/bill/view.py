import sys,json
from shot import *
os.chdir('/home/claude/direction')
def page(p,w=1440,h=900,still=True,**k):
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=ARGS);g=b.new_page(viewport={'width':w,'height':h},**k);g.on('pageerror',lambda e:print('E',str(e)[:900]));g.on('console',lambda m:print('C',m.text[:500]) if m.type=='error' and '404' not in m.text else None)
    if still:g.add_init_script('window.__still=1')
    g.goto(U+'bill/index.html');return b,g
def rest(g):g.wait_for_function('window.__r&&__r.ready&&__r.k>=__r.N',timeout=240000);g.wait_for_timeout(300)
if __name__=='__main__':
    with sync_playwright() as p:
        b,g=page(p);rest(g);g.screenshot(path='/home/claude/build/bill/ref/p0.png');i=1
        for id in('fill','front','crown'):
            g.click('#rows [data-go=%s]'%id);
            for s in range(3):
                if s:g.click('#next')
                g.wait_for_timeout(500);rest(g);g.screenshot(path='/home/claude/build/bill/ref/p%d.png'%i);i+=1
            g.click('#next');g.wait_for_timeout(300)
        rest(g);g.screenshot(path='/home/claude/build/bill/ref/p10.png');b.close()
