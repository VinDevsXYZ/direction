from view import *
with sync_playwright() as p:
    b,g=page(p,1500,1100);g.add_style_tag(content='main{grid-template-columns:1100px 1fr!important}.pin,#card,#hint,#ld,#first{display:none!important}#cut{display:none}');g.evaluate('window.__mid=1;dispatchEvent(new Event("resize"))');g.set_viewport_size({'width':1500,'height':1101});g.wait_for_timeout(600);rest(g)
    g.wait_for_timeout(500);g.locator('#stage').screenshot(path='/home/claude/build/bill/ref/first.png');b.close()
import cv2;i=cv2.imread('/home/claude/build/bill/ref/first.png');print(i.shape);cv2.imwrite('/home/claude/direction/bill/a/first.webp',i,[cv2.IMWRITE_WEBP_QUALITY,80])
