# builds the page into the site folder
import subprocess,hashlib,shutil,glob,os,re,cv2
B='/home/claude/build/mirage/';D='/home/claude/direction/life/';os.chdir(B)
subprocess.run([B+'../life/node_modules/.bin/esbuild','src/main.js','--bundle','--minify','--format=iife','--target=es2020','--outfile=out/app.js','--log-level=error'],check=True)
F=sorted(glob.glob('web/*.webp')+glob.glob('web/*.woff2'))+['src/AMS-icon.svg','out/app.js'];h=hashlib.sha1(b''.join(open(f,'rb').read() for f in F)).hexdigest()[:8]
old=sorted((d for d in glob.glob('/home/claude/direction/life/a/*') if re.fullmatch(r'/home/claude/direction/life/a/[0-9a-f]{8}',d) and not d.endswith(h)),key=os.path.getmtime)
for d in old[:-2]:shutil.rmtree(d) # pages already open keep their files
shutil.copy('web/Ahmed-Alshafee-CV.pdf',D+'Ahmed-Alshafee-CV.pdf');shutil.copy('web/card.jpg',D+'card.jpg')
os.makedirs(D+'a/'+h,exist_ok=True)
for f in F:shutil.copy(f,D+'a/'+h+'/')
W=[('ink','INK',['A consultancy that advises Saudi Aramco and the Ministry of Culture. I built their site and have kept it running since 2023.'],'https://ink.sa','Visit it'),
('part','The part',['Change the size and watch the steel fold. You see the finished part and its price before you call the factory.'],'/price/','Fold it'),
('engines','Six engines',['They fire together and one opens late. The eye can&rsquo;t catch it. Slow time down, and it can.'],'valve/','Fire them'),
('avocados','Avocados',['Good fruit rots on the wrong shelf. This sends each crate where it can still be sold.','Thrown away before: 11.3%. After: 1.1%, over 1,000 simulated mornings.'],'fruit/','Send the crates'),
('court','The court',['You book a tennis court without knowing where the sun will be. Here you stand on it first, at the hour you want.'],'/court/','Stand on it'),
('bill','The bill',['Nobody understands a dentist&rsquo;s bill. Touch a price, and the tooth it pays for lights up.'],'/bill/','Read the bill')]
o=''
for k,n,p,u,g in W:
    a=cv2.imread(f'web/{k}.webp');r=f'{a.shape[1]}/{a.shape[0]}';ext=u.startswith('http');at=f'href="{u}" target="_blank" rel="noopener"' if ext else f'href="{u}" data-of="{k}" data-name="{n}"'
    o+=f'<section class="work"><a class="pic" data-img="{k}" style="--r:{r}" {at} aria-label="{n}" tabindex="-1"></a><div class="say"><h2 data-w>{n}</h2>'+''.join(f'<p data-w>{x}</p>' for x in p)+f'<p class="go" data-w><a {at}>{g}</a></p></div><div class="name" data-w="name" aria-hidden="true">{n}</div></section>\n'
P=''.join('<path class="p" d="M0 -23C5.6 -28 7.8 -37 5 -46C3.4 -50 -3.4 -50 -5 -46C-7.8 -37 -5.6 -28 0 -23Z"/>' for _ in range(13))
subprocess.run([B+'../life/node_modules/.bin/esbuild','src/logo.js','--minify','--target=es2020','--outfile=out/logo.js','--log-level=error'],check=True);lg=open('out/logo.js').read().strip().replace('__MARK__',open('src/mark.json').read())
s=open('src/index.html').read().replace('__LOGO__',lg).replace('__CV__',open('src/cv.html').read()).replace('__CSS__',open('src/style.css').read().replace('\n','')).replace('__WORK__',o).replace('__PETALS__',P).replace('__A__',f'a/{h}/');open(D+'index.html','w').write(s)
for n in('fruit','valve'):
    shutil.copytree('/home/claude/direction/'+n,D+n,dirs_exist_ok=True)
    for f in('index.html','app.js'):
        t=open(D+n+'/'+f).read();t=re.sub(r'An idea for (OneThird|Dawn Aerospace) by ','By ',t);open(D+n+'/'+f,'w').write(t)
        if re.search('onethird|dawn',t,re.I):print('NAME LEFT IN',n,f,re.findall('.{40}(?:onethird|dawn).{40}',t,re.I)[:3])
t=open(D+'fruit/sw.js').read();open(D+'fruit/sw.js','w').write(t.replace("'fruit-","'life-fruit-"))
print(h,{os.path.basename(f):os.path.getsize(f)//1024 for f in F})
