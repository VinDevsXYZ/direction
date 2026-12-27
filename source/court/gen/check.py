import asyncio
from playwright.async_api import async_playwright
async def m():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome');g=await b.new_page();g.on('pageerror',lambda e:print('ERR',str(e)[:500]));await g.goto('file:///home/claude/build/t/out/check.html');await g.wait_for_timeout(2500)
        r=await g.evaluate('window.R')
        if r:print(r['pairs'],'pairs',r['parts']);[print('HIT',x) for x in r['out']];print('crowns',r['crown'],'trees too close',r['close']);print(r['tris'],sum(r['tris'].values()))
        await b.close()
asyncio.run(m())
