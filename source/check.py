"""python3 check.py <id>[,<id>] : builds, opens every page at 3 sizes, reports faults, saves shots/<id>-<page>-<size>.png"""
import sys,os,fcntl,subprocess
from playwright.sync_api import sync_playwright
os.chdir(os.path.dirname(os.path.abspath(__file__)))
ids=sys.argv[1].split(',')
out=f'/tmp/mh-{"-".join(ids)}-{os.getpid()}.html';subprocess.run(['python3','build.py',','.join(ids),out],check=True)
AUD='''()=>{const o=[],vis=e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0};
if(document.documentElement.scrollWidth>innerWidth+1)o.push('page wider than screen: '+document.documentElement.scrollWidth);
for(const e of document.querySelectorAll('#sim button,#sim summary,#sim input'))if(vis(e)&&!['range','checkbox'].includes(e.type)&&e.getBoundingClientRect().height<43)o.push('small target: '+(e.textContent||e.id));
for(const e of document.querySelectorAll('#page *')){if(!vis(e))continue;const t=[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim());if(!t)continue;let f=parseFloat(getComputedStyle(e).fontSize);const s=e.closest('svg');if(s&&s.viewBox.baseVal.width)f*=s.getBoundingClientRect().width/s.viewBox.baseVal.width;if(f<11&&!e.closest('sub,sup,tspan'))o.push('text '+f.toFixed(1)+'px: '+e.textContent.slice(0,30));
 if(!s&&e.scrollWidth>e.clientWidth+2&&getComputedStyle(e).display!=='inline'&&getComputedStyle(e).overflowX==='visible')o.push('overflow: '+e.textContent.slice(0,40))}
for(const s of document.querySelectorAll('#page svg.stage')){const b=s.getBoundingClientRect();for(const t of s.querySelectorAll('text')){const r=t.getBoundingClientRect();if(r.width&&(r.left<b.left-1||r.right>b.right+1||r.top<b.top-2||r.bottom>b.bottom+2))o.push('drawing text cut off: '+t.textContent.slice(0,30))}}
if(/NaN|undefined|Infinity|\\[object/.test(document.getElementById('sim').innerHTML))o.push('NaN/undefined in page');
return[...new Set(o)].slice(0,12)}'''
with open('/tmp/mh.lock','w') as lk, sync_playwright() as P:
  fcntl.flock(lk,fcntl.LOCK_EX)
  b=P.chromium.launch();bad=0
  for name,w,h,scheme in(('desk',1280,720,'light'),('phone',375,800,'light'),('dark',900,800,'dark')):
    pg=b.new_page(viewport={'width':w,'height':h},color_scheme=scheme);er=[]
    pg.on('pageerror',lambda e:er.append('JS: '+str(e)));pg.on('console',lambda c:er.append('console: '+c.text) if c.type=='error' else None)
    pg.goto('file://'+out)
    for i in ids:
      pages=pg.evaluate('i=>MH.sims[i].pages.map(p=>p.id)',i)
      for p in pages:
        if name=='dark' and p!=pages[0]:continue
        pg.evaluate('h=>{location.hash=h}',f'{i}-{p}');pg.wait_for_timeout(700 if p!=pages[0] else 2500)
        f=pg.evaluate(AUD)+er;er.clear()
        hgt=pg.evaluate('document.documentElement.scrollHeight')
        pg.screenshot(path=f'shots/{i}-{p}-{name}.png',full_page=True)
        print(f'{i}/{p}/{name} height={hgt}',('FAULTS '+str(f)) if f else 'ok');bad+=len(f)
    pg.close()
  os.remove(out)
  print('TOTAL FAULTS',bad)
