import sys,json,http.server,threading,functools,socketserver,os
from playwright.sync_api import sync_playwright
os.chdir('/home/claude/build/bill')
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
s=socketserver.ThreadingTCPServer(('127.0.0.1',0),H);threading.Thread(target=s.serve_forever,daemon=True).start();U='http://127.0.0.1:%d/'%s.server_address[1]
ARGS=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']
if __name__=='__main__':
    with sync_playwright() as p:
        b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=ARGS);g=b.new_page(viewport={'width':1100,'height':800});g.on('console',lambda m:print('C',m.text[:600]));g.on('pageerror',lambda e:print('E',str(e)[:900]))
        g.goto(U+'src/look.html');g.wait_for_function('window.ok',timeout=60000)
        for i,a in enumerate(sys.argv[1:]):print(g.evaluate('o=>go(o)',json.loads(a)));g.locator('#c').screenshot(path='ref/s%d.png'%i)
        b.close()
