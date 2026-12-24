import base64,glob,os,sys
os.chdir(os.path.dirname(os.path.abspath(__file__)))
b=lambda p:base64.b64encode(open(p,'rb').read()).decode()
A='U+0600-06FF,U+0750-077F,U+FB50-FDFF,U+FE70-FEFF,U+200C-200E';L='U+0000-00FF,U+2000-206F,U+2212'
fc=''.join(f'@font-face{{font-family:"Plex Ar";font-weight:{w};font-display:swap;src:url(data:font/woff2;base64,{b(f"f/package/files/ibm-plex-sans-arabic-{s}-{w}-normal.woff2")}) format("woff2");unicode-range:{r}}}\n' for w in(400,600) for s,r in(('arabic',A),('latin',L)))
fc+=f'@font-face{{font-family:"Reem";font-weight:700;font-display:swap;src:url(data:font/woff2;base64,{b("f2/package/files/reem-kufi-arabic-700-normal.woff2")}) format("woff2")}}\n'
order='rc fall ac force decay orbit osc light ohm energy'.split()
only=sys.argv[1].split(',') if len(sys.argv)>1 else order
out=sys.argv[2] if len(sys.argv)>2 else 'index.html'
r=lambda p:open(p).read()
css=r('core.css')+r('bench.css')+''.join(r(f'sims/{i}.css') for i in only if os.path.exists(f'sims/{i}.css'))
js=r('core.js')+r('bench.js')+''.join('\n{\n'+r(f'sims/{i}.js')+'\n}\n' for i in only if os.path.exists(f'sims/{i}.js'))+''.join('\n{\n'+r(p)+'\n}\n' for i in only for p in sorted(glob.glob(f'sims/{i}_*.js')))+r('home.js')+r('update.js').replace('/*RELEASE*/{}',os.environ.get('MH_RELEASE') or r('release.json').strip())
s=r('shell.html').replace('/*FONTS*/',fc).replace('/*CSS*/',css).replace('/*JS*/',js)
open(out,'w').write(s);print(out,len(s)//1024,'KB')
