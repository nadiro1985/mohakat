"""python3 site.py : builds out/ = what goes on the website (index.html, mohakat.html, version.json, sw.js, manifest, icon)"""
import os,json,subprocess,shutil
from playwright.sync_api import sync_playwright
os.chdir(os.path.dirname(os.path.abspath(__file__)));os.makedirs('out',exist_ok=True)
rel=json.loads(os.environ.get('MH_RELEASE') or open('release.json').read())
subprocess.run(['python3','build.py','rc,fall,ac,force,decay,orbit,osc,light,ohm,energy','out/mohakat.html'],check=True)
s=open('out/mohakat.html').read()
open('out/index.html','w').write(s.replace('<!--PWA-->','<link rel="manifest" href="manifest.webmanifest"><link rel="apple-touch-icon" href="icon.png"><meta name="theme-color" content="#2038c9">'))
json.dump({k:rel[k] for k in('version','date','notes')},open('out/version.json','w'),ensure_ascii=False)
json.dump({'name':'محاكاة','short_name':'محاكاة','lang':'ar','dir':'rtl','start_url':'./','scope':'./','display':'standalone','background_color':'#fde6dc','theme_color':'#2038c9','icons':[{'src':'icon-192.png','sizes':'192x192','type':'image/png'},{'src':'icon.png','sizes':'512x512','type':'image/png'},{'src':'icon.png','sizes':'512x512','type':'image/png','purpose':'maskable'}]},open('out/manifest.webmanifest','w'),ensure_ascii=False)
shutil.copy('sw.js','out/sw.js');open('out/.nojekyll','w').close()
with sync_playwright() as P:
  b=P.chromium.launch();g=b.new_page(viewport={'width':512,'height':512});g.goto('file://'+os.path.abspath('out/mohakat.html'))
  svg=g.evaluate("document.querySelector('#tiles svg').innerHTML")
  g.evaluate("s=>{document.documentElement.dataset.theme='light';document.body.innerHTML='<div style=\"width:512px;height:512px;background:#fde6dc;display:grid;place-items:center\"><svg viewBox=\"0 0 120 120\" width=340 fill=none stroke=\"#1b1a2e\" stroke-width=5 stroke-linecap=round stroke-linejoin=round>'+s+'</svg></div>'}",svg);g.screenshot(path='out/icon.png')
  from PIL import Image
  Image.open('out/icon.png').resize((192,192),Image.LANCZOS).save('out/icon-192.png')
print(os.listdir('out'))
