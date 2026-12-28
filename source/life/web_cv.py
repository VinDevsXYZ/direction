# the public master: every line of the master, no phone number, gold frame. also writes the same content as the section that lies in the sand
import re,copy,html,asyncio,sys
import cv_data as D, build_cv as B
from playwright.sync_api import sync_playwright
e=html.escape
D.PERSON['phone']='';D.EXPERIENCE=copy.deepcopy(D.EXPERIENCE);v=D.EXPERIENCE[0]
v['dates']='Feb 2024 - present';v['orgnote']='Workspace and marketplace for developers and clients - company registered Nov 2025'
for b in v['bullets']:b['t']=b['t'].replace('After a 2024 breach traced','After a 2024 security incident traced')
v['bullets'].append({"t":"Reviewed and corrected my developers' work, made pieces that didn't fit together work as one, and taught them how to carry a change through to release.","tags":["lead"],"p":2})
HEAD='Design engineer, full stack - TypeScript, React, Next.js, Go, Python, Swift'
D.PROJECTS=[{"id":"live","name":"Interactive pieces","meta":"WebGL - Three.js - TypeScript","link":"direction.vindevs.xyz","text":"Fold a steel part and see its price before calling the factory. Fire six rocket engines and find the one that opens late. Send avocados to the shelf where they will still sell. Stand on a tennis court and see where the sun will be. Touch a price on a dentist's bill and see the tooth it pays for.","tags":["core"],"p":0}]+copy.deepcopy(D.PROJECTS)
D.PROJECTS.append({"id":"course","name":"Free programming course and competition","meta":"Mentoring - Python - Jul 2024","link":"","text":"Led a free Python course and competition for a group of apprentices: set a task after every lesson, reviewed their work, ran live sessions when they got stuck, and gave paid tasks to those who finished.","tags":[],"p":2})
D.EDUCATION=[("American Diploma - GPA 3.98","Quest International School - top of class, 2026"),("BEng Tech Mechatronics","Lincoln University College - Jul 2026 - present"),("Duolingo English Test - 145/160","Certified - C1-C2 level"),("CS50","Harvard University, online - completed"),("English B2.1 - certified","British Council"),("HTML, CSS, JavaScript, Python","Purple Tutor - 60 hours")]
B.LINE='#c9a254';B.ORN='#a97c2c';B.LEAF='#f3e6c8'
B.CSS=B.CSS.replace('--ink:#15171b; --body:#2b2e34; --sec:#5b5f67; --faint:#6b6f77; --rule:#dcd8d0; --wash:#f4f2ee; --accent:#0f4c5c;','--ink:#26150d; --body:#33251c; --sec:#5f4f43; --faint:#6f6054; --rule:#e2d3b8; --wash:#f8f0e0; --accent:#93621a;')+'a{color:inherit;text-decoration:none}'
def fix(doc):
    P=D.PERSON
    doc=doc.replace('<br> - Petaling','<br>Petaling').replace(f'{P["email"]} - </span>',f'{P["email"]} - direction.vindevs.xyz</span>')
    doc=re.sub(r'(?<![/@\w:])((?:github\.com|linkedin\.com|direction\.vindevs\.xyz|vindevs\.xyz)[\w/.-]*)',r'<a href="https://\1">\1</a>',doc)
    return doc.replace('github.com/VinDevsXYZ</a> - <a href="https://vindevs.xyz">vindevs.xyz</a>','github.com/VinDevsXYZ</a> - <a href="https://vindevs.xyz">vindevs.xyz</a>').replace(P["email"]+'</b>',f'<a href="mailto:{P["email"]}">{P["email"]}</a></b>')
sel=B.select([]);order=['live','vindb','vdeo','tunneldeck','satukad','cliprelay','community','course','chess','perf','trace','rayys'];sel['projects'].sort(key=lambda p:order.index(p['id']))
seq={'vindevs':[0,11,12,1,2,3,4,5,6,7,9,10,8,13]}
for r in sel['experience']:
    src=next(x for x in D.EXPERIENCE if x['id']==r[0]['id'])['bullets'];q=seq.get(r[0]['id'],range(len(src)));r[1][:]=[src[i] for i in q if i<len(src)]
out='/home/claude/build/mirage/web/Ahmed-Alshafee-CV.pdf'
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome');g=b.new_page()
    while True:
        n,over=B.to_pdf(fix(B.render(sel,HEAD,D.SUMMARY,2)),out,g);print('pages',n,'over',over,'projects',len(sel['projects']))
        if n<=2 and not over:break
        x=sel['projects'].pop();print('left out of the PDF:',x['name'])
    b.close()
# ---- the same, for the sand
def a(u,t):return f'<a href="https://{u}" target="_blank" rel="noopener">{t}</a>'
o='<p class="lead" data-w>'+e(D.SUMMARY)+'</p>\n<h3 data-w>Experience</h3>'
for r,bl in sel['experience']:
    org=e(r['org']).replace(' (ink.sa)','').replace('VinDevs XYZ LLC','VinDevs')
    o+=f'<article><div><h4 data-w>{e(r["role"])}</h4><p class="w" data-w>{org}, {e(r["orgnote"][0].lower()+r["orgnote"][1:])}</p></div><p class="d" data-w>{e(r["dates"])}</p><ul>'+''.join(f'<li data-w>{e(x["t"])}</li>' for x in bl)+'</ul></article>\n'
o+='<h3 data-w>Also built</h3>'
for x in [q for q in D.PROJECTS if q['id'] in order[1:]]:pass
for i in order[1:]:
    x=next(q for q in D.PROJECTS if q['id']==i);t=e(x['name']);t=a(x['link'],t) if x['link'] else t
    o+=f'<article><div><h4 data-w>{t}</h4></div><p class="d" data-w>{e(x["meta"])}</p><ul><li data-w>{e(x["text"])}</li></ul></article>\n'
o+='<h3 data-w>Design</h3><dl>'+''.join(f'<dt data-w>{e(x["name"])}</dt><dd data-w>{e(x["text"])}</dd>' for x in sorted(D.DESIGN,key=lambda x:x['p']))+'</dl>'
o+='<h3 data-w>Skills</h3><dl>'+''.join(f'<dt data-w>{e(l)}</dt><dd data-w>{e(", ".join(s))}</dd>' for l,s in D.SKILLS)+'</dl>'
o+='<h3 data-w>Languages</h3><dl>'+''.join(f'<dt data-w>{e(l)}</dt><dd data-w>{e(s)}</dd>' for l,s in D.LANGUAGES)+'</dl>'
o+='<h3 data-w>Education</h3><dl>'+''.join(f'<dt data-w>{e(l)}</dt><dd data-w>{e(s)}</dd>' for l,s in D.EDUCATION)+'</dl>'
open('/home/claude/build/mirage/src/cv.html','w').write(o)
for w in('9770','Roblox','Discord','—','·',';'):
    if w in re.sub(r'&\w+;|&#\w+;','',o):print('CHECK',w)
