from view import *
import sys
with sync_playwright() as p:
    b,g=page(p,1000,900)
    g.add_style_tag(content='main{grid-template-columns:900px 1fr!important}');rest(g);k=0
    for id in sys.argv[1:]:
        g.click('#rows [data-go=%s]'%id)
        for s in range(3):
            if s:g.click('#next')
            g.wait_for_timeout(200);rest(g);g.locator('#stage').screenshot(path='/home/claude/build/bill/ref/t%d.png'%k);k+=1
        g.click('#next');rest(g)
    b.close()
