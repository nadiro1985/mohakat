// ---------- update check: runs only in the offline file, or on the platform's own site ----------
{const R=/*RELEASE*/{},site=R.site,here=location.protocol==='file:',onSite=site&&location.href.startsWith(site),el=document.getElementById('upd');
document.getElementById('ver').textContent=R.version;
if(site&&(here||onSite)){
 el.hidden=false;const btn=el.querySelector('button'),msg=el.querySelector('p');
 const newer=(a,b)=>{const x=a.split('.').map(Number),y=b.split('.').map(Number);for(let i=0;i<Math.max(x.length,y.length);i++){const d=(x[i]||0)-(y[i]||0);if(d)return d>0}return false};
 const get=async f=>{const r=await fetch(site+f,{cache:'no-store',signal:AbortSignal.timeout(60000)});if(!r.ok)throw Error(r.status);return r};
 let found=null;
 const say=t=>{msg.textContent=t};
 async function check(quiet){
  try{const v=await(await get('version.json')).json();
   if(typeof v.version==='string'&&/^[\d.]+$/.test(v.version)&&newer(v.version,R.version)){found=v;say('توجد نسخة جديدة ('+v.version+'). '+(Array.isArray(v.notes)?v.notes.join(' '):''));btn.textContent=here?'تحميل النسخة الجديدة':'تحديث الآن';btn.classList.add('go')}
   else if(!quiet)say('لديك آخر نسخة.')}
  catch{if(!quiet)say('تعذّر الاتصال بالإنترنت. المنصة تعمل دون إنترنت. أعد المحاولة لاحقا.')}}
 async function take(){btn.disabled=true;say('جار التحميل…');
  try{const r=await get('mohakat.html');
   if(here){const t=await r.text();if(!t.includes('id="tiles"'))throw Error('content');const a=document.createElement('a'),u=URL.createObjectURL(new Blob([t],{type:'text/html'}));a.href=u;a.download='mohakat-'+found.version+'.html';a.click();setTimeout(()=>URL.revokeObjectURL(u),60000);say('حُمّلت النسخة الجديدة إلى مجلد التنزيلات. افتحها، ثم احذف الملف القديم.')}
   else{const c=await caches.open('mohakat');await c.put(site,new Response(await r.blob(),{headers:{'content-type':'text/html; charset=utf-8'}}));location.reload()}}
  catch{say('لم يكتمل التحميل. أعد المحاولة.')}btn.disabled=false}
 btn.onclick=()=>found?take():(say('جار البحث…'),check(false));
 if(navigator.onLine)check(true);
 // tells people when this device holds a copy that opens without internet
 if(onSite)(async()=>{const off=document.getElementById('off'),ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1),icon=navigator.standalone||matchMedia('(display-mode: standalone)').matches;
  const show=(t,ok)=>{off.textContent=t;off.className=ok?'ok':'';off.hidden=false};
  if(!('serviceWorker'in navigator)||!window.caches)return show('هذا المتصفح لا يحفظ المنصة للعمل دون إنترنت. افتحها في Safari أو Chrome.');
  const has=()=>caches.open('mohakat').then(c=>c.match(site,{ignoreVary:true})).then(Boolean);
  const done=()=>show(ios&&!icon?'لوضعها على الشاشة: مشاركة ثم «إضافة إلى الشاشة الرئيسية». بعدها افتح الأيقونة مرة واحدة والإنترنت متصل.':'✓ محفوظة على هذا الجهاز وتعمل دون إنترنت.',!(ios&&!icon));
  try{if(navigator.serviceWorker.controller&&await has()){done();navigator.serviceWorker.register('sw.js').catch(()=>{});return}
   show('جار الحفظ للعمل دون إنترنت… لا تغلق الصفحة.');
   await navigator.serviceWorker.register('sw.js');
   await Promise.race([navigator.serviceWorker.ready,new Promise((_,n)=>setTimeout(n,120000))]);
   if(!await has())throw 0;navigator.storage?.persist?.().catch(()=>{});done()}
  catch{show('لم يكتمل الحفظ للعمل دون إنترنت. تأكد من الاتصال ثم أعد فتح الصفحة.')}})();
}}

// ---------- contact box: the message goes to the form service, which forwards it by e-mail; the address is never in this file ----------
{const R=/*RELEASE*/{},b=document.getElementById('cbtn'),d=document.getElementById('cbox'),f=d.querySelector('form'),msg=f.querySelector('.fb'),send=f.querySelector('.go');
if(R.form){document.getElementById('cw').hidden=false;b.onclick=()=>{msg.textContent='';d.showModal()};document.getElementById('cx').onclick=()=>d.close();
 f.onsubmit=async e=>{e.preventDefault();if(f.botcheck.checked)return;send.disabled=true;msg.textContent='جار الإرسال…';
  try{const r=await fetch('https://api.web3forms.com/submit',{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},signal:AbortSignal.timeout(20000),body:JSON.stringify({access_key:R.form,subject:'محاكاة: رسالة جديدة',from_name:'محاكاة',name:f.elements.name.value.trim(),email:f.elements.email.value.trim(),message:f.elements.message.value.trim(),version:R.version})});
   const j=await r.json();if(!r.ok||!j.success)throw Error(j.message);f.reset();msg.innerHTML='<span class="ok">وصلت رسالتك. شكرا لك.</span>'}
  catch{msg.innerHTML='<span class="no">لم تُرسل الرسالة. تأكد من الاتصال بالإنترنت ثم أعد المحاولة. نص رسالتك محفوظ هنا.</span>'}send.disabled=false}}}

// ---------- full-screen display for the classroom: the page is enlarged until it fills the screen, like a slide ----------
{const H=document.documentElement,sim=document.getElementById('sim'),b=document.getElementById('show'),t=b.querySelector('span'),can=document.fullscreenEnabled||document.webkitFullscreenEnabled;
let on=false,last=0,job=0;
const full=()=>document.fullscreenElement||document.webkitFullscreenElement,set=z=>{sim.style.width=innerWidth/z+'px';sim.style.transform=z===1?'':`scale(${z})`},tall=()=>sim.offsetHeight;
function fit(n=0){if(!on||sim.hidden)return;let z=2.6;for(;z>.9;z-=.05){if(innerWidth/z<960&&z>1)continue;set(z);if(tall()*z<=innerHeight+1&&sim.scrollWidth<=sim.clientWidth+1)break}
 z=Math.max(.9,z);set(z);last=tall();H.style.setProperty('--tall',last*z+'px');cancelAnimationFrame(job);job=requestAnimationFrame(()=>requestAnimationFrame(()=>{if(on&&n<3&&Math.abs(tall()-last)>2)fit(n+1)}))}
function mode(v){if(v===on)return;on=v;H.classList.toggle('present',v);t.textContent=v?'إنهاء العرض':'ملء الشاشة';if(v){scrollTo(0,0);fit()}else{sim.style.width=sim.style.transform='';H.style.removeProperty('--tall')}}
const quit=()=>{if(full())(document.exitFullscreen||document.webkitExitFullscreen).call(document);mode(false)};
b.hidden=!can;b.onclick=()=>{if(on)return quit();const r=(H.requestFullscreen||H.webkitRequestFullscreen).call(H);r?.catch?.(()=>{});mode(true)};
for(const e of['fullscreenchange','webkitfullscreenchange'])document.addEventListener(e,()=>{if(!full())mode(false);else fit()});
addEventListener('resize',()=>fit());addEventListener('mh-page',()=>{if(!on)return;if(sim.hidden)quit();else fit()});
sim.addEventListener('click',()=>{if(on)requestAnimationFrame(()=>requestAnimationFrame(()=>{if(on&&Math.abs(tall()-last)>2)fit()}))});
// a slide remote sends PageDown / PageUp: next or previous page of the simulator
addEventListener('keydown',e=>{if(!on||e.key!=='PageDown'&&e.key!=='PageUp')return;e.preventDefault();const a=[...document.querySelectorAll('#tabs button')],i=a.findIndex(x=>x.ariaCurrent==='page'||x.getAttribute('aria-current')==='page');a[i+(e.key==='PageDown'?1:-1)]?.click()},true)}
