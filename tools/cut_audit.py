"""Fail if any decorative cut-out overlaps readable text or a control, at any width."""
import asyncio, sys
from playwright.async_api import async_playwright
JS = """()=>{const cuts=[...document.querySelectorAll('.cut,.cutp')].filter(e=>!e.closest('.photo'));const out=[];
const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);const rects=[];let n;
while(n=walker.nextNode()){if(!n.textContent.trim())continue;const el=n.parentElement;if(!el.offsetParent)continue;const st=getComputedStyle(el);if(st.visibility==='hidden'||+st.opacity===0)continue;const rg=document.createRange();rg.selectNodeContents(n);for(const r of rg.getClientRects())rects.push([r,el,n.textContent.trim().slice(0,30)])}
for(const c of cuts){const bb=c.getBoundingClientRect(),W=c.offsetWidth,H=c.offsetHeight,cx=bb.left+bb.width/2,cy=bb.top+bb.height/2;
 const m=new DOMMatrix(getComputedStyle(c).transform==='none'?undefined:getComputedStyle(c).transform).inverse();
 const cv=document.createElement('canvas');cv.width=96;cv.height=Math.max(1,Math.round(96*H/W));const g=cv.getContext('2d');try{g.drawImage(c,0,0,cv.width,cv.height)}catch(e){continue}
 const a=g.getImageData(0,0,cv.width,cv.height).data;
 for(const [r,el,txt] of rects){if(el===c||c.contains(el))continue;if(r.right<bb.left||r.left>bb.right||r.bottom<bb.top||r.top>bb.bottom)continue;
  let hit=0;for(let y=r.top;y<r.bottom;y+=2)for(let x=r.left;x<r.right;x+=2){const q=m.transformPoint(new DOMPoint(x-cx,y-cy));const lx=q.x+W/2,ly=q.y+H/2;if(lx<0||ly<0||lx>=W||ly>=H)continue;const px=Math.floor(lx/W*cv.width),py=Math.floor(ly/H*cv.height);if(a[(py*cv.width+px)*4+3]>30)hit++}
  if(hit>1)out.push(c.className+' over "'+txt+'"')}}return [...new Set(out)]}"""
async def main(pages):
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome")
        bad = 0
        for page in pages:
            for w in (390, 540, 768, 1024, 1280, 1440, 1920):
                pg = await b.new_page(viewport={"width": w, "height": 900}, reduced_motion="reduce")
                await pg.goto(f"http://localhost:8765/after/{page}.html"); await pg.wait_for_timeout(700)
                r = await pg.evaluate(JS)
                if r: bad += 1; print(page, w, r)
                await pg.close()
        await b.close(); print("cut-out overlaps:", bad)
asyncio.run(main(sys.argv[1:] or ["fernhollow", "pierline"]))
