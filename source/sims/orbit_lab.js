// القذيفة: one-screen bench. Replaces the lab page of `orbit`.
const {m,sub,fix,svgSym}=MH,RAD=Math.PI/180;
const PLACE={T:['الأرض',9.8],L:['القمر',1.6],M:['المريخ',3.7]};
const C={al:'var(--ink)',v:'var(--ink)',vx:'var(--pen)',vz:'var(--amber)',z:'var(--violet)',x:'var(--leaf)',t:'var(--soft)'};
// ---------- physics (SI), z upwards, origin on the ground under the launch point ----------
const flight=(v0,al,h,g)=>{const w=v0*Math.sin(al*RAD),u=v0*Math.cos(al*RAD),tP=(w+Math.sqrt(w*w+2*g*h))/g;return{u,w,tS:w/g,zS:h+w*w/2/g,tP,xP:u*tP,vP:Math.hypot(u,w-g*tP)}};
const pos=(p,t)=>({x:p.v0*Math.cos(p.al*RAD)*t,z:p.h+p.v0*Math.sin(p.al*RAD)*t-p.g*t*t/2,vx:p.v0*Math.cos(p.al*RAD),vz:p.v0*Math.sin(p.al*RAD)-p.g*t});
const v0For=(x,al,h,g)=>{const c=Math.cos(al*RAD),d=2*c*(h*c+x*Math.sin(al*RAD));return d>0?x*Math.sqrt(g/d):NaN};
const hFor=(t,v0,al,g)=>g*t*t/2-v0*Math.sin(al*RAD)*t;

const base=()=>({al:60,v0:20,h:0,x:0,tP:0,pl:'T',ask:'x',t:0,keep:[],rx:0,rz:0,hide:false,slow:false,graph:false,gq:'v',on:{path:true,dims:true,vx:true,vz:true,v:false,dots:false}});let S=base();
const g=()=>PLACE[S.pl][1],P=()=>({al:S.al,v0:S.v0,h:S.h,g:g()});
let note='';
function solve(){note='';
 if(S.ask==='v'){const v=v0For(S.x,S.al,S.h,g());if(v>0&&v<=200)S.v0=v;else{note='لا يمكن بلوغ هذا المدى بهذه الزاوية. زد الارتفاع أو الزاوية.';S.x=flight(S.v0,S.al,S.h,g()).xP}}
 if(S.ask==='h'){const min=2*S.v0*Math.sin(S.al*RAD)/g();if(S.tP<min){S.tP=min;note='هذه أصغر مدة ممكنة: الارتفاع الابتدائي معدوم.'}S.h=Math.max(0,hFor(S.tP,S.v0,S.al,g()))}
 const f=flight(S.v0,S.al,S.h,g());S.x=f.xP;S.tP=f.tP;f.dl=MH.dig(Math.max(f.xP,f.zS),1);f.dv=MH.dig(Math.max(S.v0,f.vP),1);f.dt=MH.dig(f.tP,2);if(!(f.tP>1e-9)&&!note)note='القذف أفقي والارتفاع معدوم: تبقى القذيفة على السطح. زد الارتفاع أو الزاوية.';return f}

function draw(svg,f){const W=svg.clientWidth,H=svg.clientHeight;if(!W)return;const big=W>560,L=big?74:56,R=big?112:84,T=big?40:36,B=big?76:72,p=P(),all=[f,...S.keep.map(k=>flight(k.v0,k.al,k.h,k.g))];
 const xm=Math.max(1,...all.map(a=>a.xP)),zm=Math.max(1,...all.map(a=>a.zS)),k=Math.min((W-L-R)/(S.rx=Math.max(S.rx,xm*1.02)),(H-T-B)/(S.rz=Math.max(S.rz,zm*1.04))),X=x=>L+k*x,Y=z=>H-B-k*z,Gy=H-B;
 const fz=parseFloat(getComputedStyle(document.documentElement).fontSize)/16,first=S.t<f.tP*.02,land=S.t>=f.tP-1e-9,Q=v=>S.hide?'؟':v,st=MH.nice((big?62:46)/k),d=Math.max(0,-Math.floor(Math.log10(st)+1e-9));let gr='',tx='';
 for(let x=0;X(x)<=W-6;x+=st){gr+=`M${X(x)} ${T-8}V${Gy}`;if(X(x)<W-78*fz&&!(land&&Math.abs(X(x)-X(f.xP))<24))tx+=`<text x="${X(x)-(x?0:17)}" y="${Gy+20}" text-anchor="middle">${fix(x,d)}</text>`}
 for(let z=st;Y(z)>=T-8;z+=st){gr+=`M${L} ${Y(z)}H${W}`;tx+=`<text x="${L-24}" y="${Y(z)+5}" text-anchor="end">${fix(z,d)}</text>`}
 const path=(q,to)=>{let s='';for(let i=0;i<=120;i++){const a=pos(q,to*i/120);s+=(i?'L':'M')+X(a.x).toFixed(1)+' '+Y(a.z).toFixed(1)}return s};
 let s=`<rect width="${W}" height="${H}" fill="var(--paper)"/><path d="${gr}" stroke="var(--g1)"/><rect y="${Gy}" width="${W}" height="${B}" fill="var(--field)"/><path d="M0 ${Gy}H${W}" stroke="var(--ink)" stroke-width="3"/><path d="M${L} ${Gy}V${T-14}" stroke="var(--ink)" stroke-width="2"/>${tx}<text x="${L+8}" y="${T-12}" style="font-weight:600">z (m)</text><text x="${W-8}" y="${Gy+20}" text-anchor="end" style="font-weight:600">x (m)</text>`;
 S.keep.forEach(q=>{const a=flight(q.v0,q.al,q.h,q.g);s+=`<path d="${path(q,a.tP)}" fill="none" stroke="var(--soft)" stroke-width="2.2" stroke-dasharray="3 6"/><circle cx="${X(a.xP)}" cy="${Gy}" r="4" fill="var(--soft)"/>`});
 if(S.h*k>3)s+=`<path d="M${L-17} ${Gy}V${Y(S.h)}H${L+13}V${Gy}z" fill="var(--sky)" stroke="var(--ink)" stroke-width="2.5"/>`;
 s+=`<g transform="translate(${X(0)} ${Y(S.h)}) rotate(${-S.al})"><rect x="-6" y="-9" width="40" height="18" rx="3" fill="var(--sky)" stroke="var(--ink)" stroke-width="2.5"/></g><circle cx="${X(0)}" cy="${Y(S.h)}" r="11" fill="var(--ink)"/>`;
 const q=pos(p,S.t),end=S.t>=f.tP-1e-9,past=S.t>=f.tS,segs=[[L,Gy,L,T],[0,Gy,W,Gy],[X(q.x)-9,Y(q.z)-9,X(q.x)+9,Y(q.z)-9],[X(q.x)-9,Y(q.z)+9,X(q.x)+9,Y(q.z)+9]];
 if(S.on.path)s+=`<path d="${path(p,Math.max(S.t,1e-6))}" fill="none" stroke="var(--red)" stroke-width="3.2" stroke-dasharray="9 6"/>`;
 if(S.on.dots&&f.tP>0){const dt=MH.nice(f.tP/9);for(let t=0;t<=S.t+1e-9;t+=dt){const a=pos(p,t);s+=`<circle cx="${X(a.x)}" cy="${Y(a.z)}" r="5" fill="var(--peach)" stroke="var(--ink)" stroke-width="1.6"/>`}}
 if(S.on.dims){const xh=X(0)+(big?64:44);
  if(S.h*k>30&&!(first&&S.al>0&&!big&&S.h*k<60))s+=`<path d="M${X(0)+14} ${Y(S.h)}H${xh+8}" stroke="${C.z}" stroke-dasharray="4 4"/>`+MH.dim(xh,Gy-2,xh,Y(S.h),`h = ${S.ask==='h'?Q(fix(S.h,1)):MH.giv(S.h,1)} m`,C.z,{x:xh+9,anchor:'start'});
  if(S.al>0&&past&&(f.zS-S.h)*k>24){const xs=X(f.u*f.tS);s+=MH.dim(xs,Gy-2,xs,Y(f.zS),'',C.z)+MH.mv(MH.tag(Math.max(L+70,Math.min(W-70,xs)),Y(f.zS)-12,`${svgSym('z','S')} = ${Q(fix(f.zS,f.dl))} m`,C.z));segs.push([xs,Gy-2,xs,Y(f.zS)])}
  if(end)s+=`<path d="M${X(0)} ${Gy+30}V${Gy+58}M${X(f.xP)} ${Gy+30}V${Gy+58}" stroke="${C.x}"/>`+MH.dim(X(0),Gy+48,X(f.xP),Gy+48,'',C.x)+MH.plate(X(0)+(X(f.xP)-X(0))*(big?.42:.34),Gy+54,`${svgSym('x','P')} = ${S.ask==='v'?MH.giv(f.xP,1):Q(fix(f.xP,f.dl))} m`,C.x,'var(--field)');if(end)segs.push([X(0),Gy+48,X(f.xP),Gy+48],[X(f.xP),Gy+30,X(f.xP),Gy+58])}
 if(S.al>0&&first){const r=58;s+=`<path d="M${X(0)} ${Y(S.h)}h${r+14}" stroke="var(--ink)" stroke-dasharray="4 4"/><path d="M${X(0)+r} ${Y(S.h)}A${r} ${r} 0 0 0 ${X(0)+r*Math.cos(S.al*RAD)} ${Y(S.h)-r*Math.sin(S.al*RAD)}" fill="none" stroke="var(--ink)" stroke-width="2"/>`+MH.tag(X(0)+r+18,Y(S.h)-10,`α = ${MH.giv(S.al)}°`,C.al,'start')}
 const bx=X(q.x),by=Y(Math.max(0,q.z)),vm=Math.max(f.vP,S.v0,1e-9),ku=(big?74:54)/vm;
 if(first)s+=MH.arrow(bx,by,bx+q.vx*ku,by-q.vz*ku,{color:C.v,width:4});
 if(!first&&S.on.vx)s+=MH.arrow(bx,by,bx+q.vx*ku,by,{color:C.vx,width:4});
 if(!first&&S.on.vz)s+=MH.arrow(bx,by,bx,by-q.vz*ku,{color:C.vz,width:4});
 if(!first&&S.on.v){if(S.on.vx&&S.on.vz)s+=`<path d="M${bx+q.vx*ku} ${by}V${by-q.vz*ku}H${bx}" fill="none" stroke="var(--soft)" stroke-dasharray="4 4"/>`;s+=MH.arrow(bx,by,bx+q.vx*ku,by-q.vz*ku,{color:C.v,width:4})}
 s+=`<circle cx="${bx}" cy="${by}" r="${big?11:9}" fill="var(--red)" stroke="var(--ink)" stroke-width="2.5"/>`;
 // labels last, kept inside the frame
 const inX=(x,w)=>Math.max(6,Math.min(W-w,x)),nx=bx+q.vx*ku,ny=by-q.vz*ku;
 if(first)s+=MH.mv(MH.tag(bx+q.vx*ku+8,by-q.vz*ku-(S.al>40?5:S.al>0?20:-6),`${svgSym('v','0')} = ${S.ask==='v'?Q(fix(S.v0,1)):MH.giv(S.v0,1)}`,C.v,'start'));
 if(!first&&S.on.vx&&q.vx*ku>3){const lx=nx+8,out=lx>W-(big?120:100);s+=MH.mv(MH.tag(out?W-6:lx,out||Math.abs(by-Gy)<16?by-15:by+6,`${svgSym('v','x')} = ${Q(fix(q.vx,f.dv))}`,C.vx,out?'end':'start'))}
 // the height line stands just left of the body after the top: then v_z is written on the right
 const xt=X(f.u*f.tS),lf=bx>L+100&&!(S.on.dims&&S.al>0&&past&&bx-xt<(big?100:86)*fz);
 if(!first&&S.on.vz&&Math.abs(q.vz)*ku>6)s+=MH.mv(MH.tag(bx-(lf?9:-9),Math.max(T,Math.min(H-8,ny+(q.vz>0?-2:end?20:12))),`${svgSym('v','z')} = ${Q(fix(q.vz,f.dv))}`,C.vz,lf?'end':'start'));
 if(!first&&S.on.v){const lx=inX(nx+8,big?86:76),ly=Math.max(T,Math.min(H-6,ny+(q.vz>0?-8:14)));s+=MH.mv(MH.vname(lx,ly,`v = ${Q(fix(Math.hypot(q.vx,q.vz),f.dv))}`,C.v))};
 s+=`<text x="${W-12}" y="${T-14}" text-anchor="end" style="font-weight:600">g = ${fix(p.g,1)} m/s²</text>`;
 if(first)segs.push([bx,by,nx,ny]);else{S.on.vx&&segs.push([bx,by,nx,by]);S.on.vz&&segs.push([bx,by,bx,ny]);S.on.v&&segs.push([bx,by,nx,ny])}
 const cv=(q,to)=>Array.from({length:61},(_,i)=>{const a=pos(q,to*i/60);return[X(a.x),Y(a.z)]});
 svg.innerHTML=s;MH.tidy(svg,segs,[...cv(p,S.t),...S.keep.flatMap((q,i)=>cv(q,all[i+1].tP))])}

function lab(el,api){
 el.innerHTML='<div class="bench"><div class="ctl"></div><div class="main"></div></div>';const c=el.querySelector('.ctl'),a=el.querySelector('.main');let f=solve(),pl=null;
 const svg=MH.node(a,'<svg class="scene" style="height:clamp(280px,27vw,340px)" role="img" aria-label="مسار القذيفة مع أبعاده وشعاع السرعة"></svg>');
 const pr=MH.node(a,'<div class="play"></div>'),play=MH.button(pr,{label:'تشغيل',main:1,on(){if(loop.on)loop.stop();else{if(S.t>=f.tP)S.t=0;loop.start()}paint()}});MH.button(pr,{label:'من جديد',on(){loop.stop();S.t=0;paint()}});
 const scrub=MH.node(pr,'<input type="range" min="0" max="1000" aria-label="اللحظة t">'),tt=MH.node(pr,'<b></b>');scrub.oninput=()=>{loop.stop();S.t=f.tP*scrub.value/1000;paint()};
 const out=MH.node(a,'<div class="out strip"></div>'),eq=MH.node(a,'<section class="card formulas" aria-label="المعادلات"></section>'),tools=MH.node(a,'<div class="row"></div>');
 const hide=MH.button(tools,{label:'',on(){S.hide=!S.hide;F.v.mask(S.hide);F.h.mask(S.hide);paint()}}),keep=MH.button(tools,{label:'',on(){S.keep=S.keep.length?[]:[P()];paint()}});
 MH.toggle(tools,{label:'بطيء',value:S.slow,on:v=>{S.slow=v;paint()}});MH.toggle(tools,{label:'المنحنى',value:S.graph,on:v=>{S.graph=v;curve();paint()}});MH.button(tools,{label:'ملاءمة السلّم',on(){S.rx=S.rz=0;paint()}});const sp=MH.node(tools,'<span class="soft"></span>');
 const gbox=MH.node(a,'<div class="col"></div>');
 const E=(k,s)=>`<div style="color:${k}">${s}</div>`;eq.innerHTML=E(C.vx,`${sub('v','x')} = ${sub('v','0')}·cos α`)+E(C.vz,`${sub('v','z')} = −g·t + ${sub('v','0')}·sin α`)+E(C.x,`x = ${sub('v','0')}·cos α·t`)+E(C.z,`z = −½·g·t<sup>2</sup> + ${sub('v','0')}·sin α·t + h`);
 const line=t=>MH.node(c,`<p style="font-weight:600;margin-bottom:-5px">${t}</p>`);
 MH.seg(c,{label:'المكان',value:S.pl,options:Object.keys(PLACE).map(k=>({v:k,label:PLACE[k][0]})),on:k=>{S.pl=k;S.rx=S.rz=0;change()}});
 line('المقدار الذي يُحسب');
 const F={};MH.seg(c,{label:'المقدار المحسوب',value:S.ask,options:[{v:'x',label:'المدى'},{v:'v',label:'السرعة'},{v:'h',label:'الارتفاع'}],on:k=>{S.ask=k;locks();change()}});
 const add=(k,key,o)=>{F[k]=MH.exactField(c,{...o,value:S[key],on:v=>{S[key]=v;change()}})};
 add('al','al',{label:'زاوية القذف',sym:'α',unit:'°',min:0,max:85,step:1,dec:0,color:C.al});
 add('v','v0',{label:'السرعة الابتدائية',sym:sub('v','0'),unit:'m/s',min:1,max:40,step:.5,dec:1,lo:.5,hi:200,color:C.v});
 add('h','h',{label:'الارتفاع الابتدائي',sym:'h',unit:'m',min:0,max:50,step:.1,dec:1,hi:1000,color:C.z});
 const fx=MH.node(c,'<div></div>'),ft=MH.node(c,'<div></div>');
 F.x=MH.exactField(fx,{label:'المدى',sym:sub('x','P'),unit:'m',min:1,max:200,step:.5,dec:1,lo:.5,hi:2000,value:S.x,color:C.x,on:v=>{S.x=v;change()}});
 F.t=MH.exactField(ft,{label:'مدة السقوط',sym:sub('t','P'),unit:'s',min:.1,max:12,step:.05,dec:2,lo:.05,hi:200,value:S.tP,color:C.t,on:v=>{S.tP=v;change()}});
 const nt=MH.node(c,'<p class="no" role="status" hidden></p>');
 MH.show(c,[['path','المسار','var(--red)'],['dims','الأبعاد',C.z],['vx',m(sub('v','x')),C.vx],['vz',m(sub('v','z')),C.vz],['v','السرعة '+m('v'),C.v],['dots','مواضع متعاقبة',C.v]],S.on,()=>paint());
 line('حالات جاهزة');const cs=MH.node(c,'<div class="seg"></div>'),go=(o,k)=>()=>{const on=S.on;S={...base(),...o,on};if(k)S.keep=[{al:60,v0:20,h:0,g:9.8}];api.refresh()};
 MH.button(cs,{label:'قذف أفقي',on:go({al:0,v0:10,h:4.9})});MH.button(cs,{label:m('30°')+' و '+m('60°'),on:go({al:30},1)});MH.button(cs,{label:'أقصى مدى',on:go({al:45})});
 MH.button(c,{label:'القيم الأصلية',on:()=>{S=base();api.refresh()}});
 function locks(){F.v.lock(S.ask==='v');F.h.lock(S.ask==='h');fx.hidden=S.ask!=='v';ft.hidden=S.ask!=='h'}
 function change(){const ready=S.t===0,run=loop.on;f=solve();if(run)S.t=Math.min(S.t,f.tP);else S.t=ready?0:f.tP;F.al.set(S.al);F.v.set(S.v0);F.h.set(S.h);F.x.set(S.x);F.t.set(S.tP);nt.hidden=!note;nt.textContent=note;paint()}
 const rate=()=>(f.tP<1.6?.5:f.tP>8?f.tP/6:1)*(S.slow?.25:1); // seconds of motion per second on screen
 const loop=api.loop(dt=>{S.t=Math.min(f.tP,S.t+dt*rate());const end=S.t>=f.tP;if(end)loop.stop();paint();return!end});
 function curve(){gbox.innerHTML='';pl&&pl.destroy();pl=null;if(!S.graph)return;MH.seg(gbox,{label:'المنحنى',wrap:1,value:S.gq,options:[{v:'v',label:m(`${sub('v','x')} , ${sub('v','z')}`)},{v:'r',label:m('x , z')}],on:q=>{S.gq=q;paint()}});pl=MH.plot(gbox,{label:'منحنيات القذيفة بدلالة الزمن'})}
 function paint(){draw(svg,f);const Q=v=>S.hide?'؟':v,q=pos(P(),S.t),r=(c,k,v,u)=>`<div style="--c:${c}"><span>${k}</span><span>${v} ${u}</span></div>`,end=S.t>=f.tP;
  out.innerHTML=r(C.x,'x',Q(fix(q.x,f.dl)),'m')+r(C.z,'z',Q(fix(Math.max(0,q.z),f.dl)),'m')+r(C.v,'v',Q(fix(Math.hypot(q.vx,q.vz),f.dv)),'m/s')+r(C.t,sub('t','P'),end?S.ask==='h'?MH.giv(f.tP,2):Q(fix(f.tP,f.dt)):'…','s');
  if(pl){const v=S.gq==='v',X=t=>pos(P(),t),k=v?['vx','vz']:['x','z'],cc=v?[C.vx,C.vz]:[C.x,C.z],y=k.flatMap(n=>[0,X(0)[n],X(f.tP)[n]]).concat(v?[]:[f.zS]);pl.axes({x1:Math.max(f.tP,.01),y0:Math.min(...y)*1.04,y1:Math.max(...y)*1.04,xl:'t (s)',yl:v?'v (m/s)':'x , z (m)'});pl.draw(k.flatMap((n,i)=>[{f:t=>X(t)[n],to:S.t,color:cc[i]},{dots:[[S.t,X(S.t)[n]]],color:cc[i],r:6}]))}
  tt.innerHTML='t = '+fix(S.t,f.dt)+' s';scrub.value=f.tP>1e-9?1000*S.t/f.tP:0;{const r=rate();sp.innerHTML=r===1?'بالزمن الحقيقي':r<1?`عرض بطيء ${m('×'+fix(1/r,0))}`:`عرض سريع ${m('×'+MH.sig(r,3))}`}play.textContent=loop.on?'إيقاف':end?'إعادة':'تشغيل';hide.textContent=S.hide?'أظهر القيم':'أخفِ القيم';keep.textContent=S.keep.length?'احذف المقارنة':'ثبّت للمقارنة'}
 F.v.mask(S.hide);F.h.mask(S.hide);locks();const ro=new ResizeObserver(()=>draw(svg,f));ro.observe(svg);curve();change();return()=>{ro.disconnect();pl&&pl.destroy()}}
MH.sims.orbit.pages=MH.sims.orbit.pages.filter(p=>p.id!=='graph');
MH.sims.orbit.pages[0].render=lab;Object.assign(MH.sims.orbit.physics,{flight,pos,v0For,hFor});
