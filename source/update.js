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
