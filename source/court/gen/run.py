import asyncio,json,struct,numpy as np
from playwright.async_api import async_playwright
async def m():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--allow-file-access-from-files']);g=await b.new_page();g.on('pageerror',lambda e:print('ERR',str(e)[:400]));await g.goto('file:///home/claude/build/t/out/trees.html');await g.wait_for_timeout(1500)
        print(await g.evaluate('window.presets'));meta=[];blob=b''
        def put(a):
            nonlocal blob
            while len(blob)%4:blob+=b'\0'
            o=len(blob);blob+=a.tobytes();return [o,int(a.size)]
        for k in range(3):
            for l in range(3):
                r=json.loads(await g.evaluate(f'JSON.stringify(grow({k},{l}))'));q=512.
                f=lambda x,s,t:np.clip(np.round(np.array(x,np.float64)*s),-32767,32767).astype(t)
                # positions in 1/1500 m, bark uv kept as floats
                e=dict(name=r['name'],lod=l,bark=r['bark'],leaf=r['leaf'],h=r['h'],c=[round(x,3) for x in r['centre']],box=[[round(x,2) for x in y] for y in r['box']],trunk=round(r['trunk'],3),lp=put(f(r['lp'],1500,np.int16)),lu=put(np.round(np.array(r['lu'])*255).clip(0,255).astype(np.uint8)),la=put(np.round(np.array(r['la'])*255).clip(0,255).astype(np.uint8)),li=put(np.array(r['li'],np.uint32 if len(r['lp'])//3>65535 else np.uint16)),li32=len(r['lp'])//3>65535,vp=put(f(r['vp'],1500,np.int16)),vn=put(f(r['vn'],127,np.int8)),vu=put(np.array(r['vu'],np.float32)),vi=put(np.array(r['vi'],np.uint32 if len(r['vp'])//3>65535 else np.uint16)),vi32=len(r['vp'])//3>65535)
                meta.append(e);print(r['name'],l,'leaf tris',r['ltri'],'wood tris',r['wtri'],'sky',round(r['skyMin'],2),round(r['skyMax'],2),'box',e['box'],'trunk r',e['trunk'])
        open('/home/claude/build/t/out/trees.bin','wb').write(blob);json.dump(meta,open('/home/claude/build/t/out/trees.json','w'));print(len(blob)/1e6,'MB');await b.close()
asyncio.run(m())
