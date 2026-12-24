const {m,sub,frac,fix,node,svgSym}=MH;
// The projectile page is in orbit_lab.js. Here: physics, satellite, Kepler, equations.
// ---------- physics (SI) ----------
const RAD=Math.PI/180,G=6.67e-11,MT=5.97e24,RT=6.38e6,GM=G*MT,DAY=86164; // DAY: sidereal rotation of the Earth
// projectile, no friction; p={al degrees, v0, h, g}
const shot=(p,t)=>{const vx=p.al===90?0:p.v0*Math.cos(p.al*RAD),w=p.v0*Math.sin(p.al*RAD),vz=w-p.g*t;return{x:vx*t,z:p.h+w*t-p.g*t*t/2,vx,vz,v:Math.hypot(vx,vz)}};
const info=p=>{const w=p.v0*Math.sin(p.al*RAD),tP=(w+Math.sqrt(w*w+2*p.g*p.h))/p.g,tS=w/p.g;return{tS,xS:shot(p,tS).x,zS:p.h+w*w/(2*p.g),tP,xP:shot(p,tP).x}};
// circular orbit at altitude h, satellite mass ms
const sat=(h,ms=1000,M=MT)=>{const r=RT+h,a=G*M/r**2;return{r,v:Math.sqrt(G*M/r),T:2*Math.PI*Math.sqrt(r**3/(G*M)),a,F:ms*a}};
// elliptical orbit, exact: Kepler's equation M = E − e·sinE solved by Newton; origin at the focus, perigee at t = 0
const ell=(a,e,t)=>{const n=Math.sqrt(GM/a**3),M=((n*t)%(2*Math.PI)+2*Math.PI)%(2*Math.PI),b=a*Math.sqrt(1-e*e);let E=M+.85*e*Math.sign(Math.sin(M));for(let i=0;i<30;i++){const d=(E-e*Math.sin(E)-M)/(1-e*Math.cos(E));E-=d;if(Math.abs(d)<1e-14)break}
 const w=n/(1-e*Math.cos(E)),vx=-a*Math.sin(E)*w,vy=b*Math.cos(E)*w;return{x:a*(Math.cos(E)-e),y:b*Math.sin(E),r:a*(1-e*Math.cos(E)),vx,vy,v:Math.hypot(vx,vy)}};
// sector swept between t1 and t2: outline, area and arc length measured on the drawn points
const sector=(a,e,t1,t2,n=400)=>{const pts=[];let A=0,L=0;for(let i=0;i<=n;i++){const q=ell(a,e,t1+(t2-t1)*i/n);if(i){const o=pts[i-1];A+=(o.x*q.y-q.x*o.y)/2;L+=Math.hypot(q.x-o.x,q.y-o.y)}pts.push(q)}return{pts,A,L}};

const hOf=T=>Math.cbrt(GM*T*T/4/Math.PI**2)-RT; // altitude of the circular orbit of period T

// ---------- shared ----------
const C={r:'var(--ink)',h:'var(--violet)',v:'var(--pen)',T:'var(--amber)',F:'var(--red)',a:'var(--leaf)'};
const MTs=sub('M','T'),RTs=sub('R','T'),TAU=2*Math.PI,QM='\u200e؟\u200e'; // left-to-right marks keep ؟×10⁶ in order

const gr=x=>+x<1e4?fix(x,0):fix(x,0).replace(/\B(?=(\d{3})+$)/g,'\u00a0'); // 35 800
const sup=(a,b)=>`${a}<tspan dy="-5" font-size=".72em">${b}</tspan><tspan dy="5">&#8203;</tspan>`;
// northern hemisphere seen from above the pole: [longitude, latitude] outlines, orthographic projection
const LAND=[[-6,35,10,37,20,32,32,31,43,11,51,11,42,0,10,0,8,4,-8,4,-17,14,-10,28],[-9,37,-9,43,0,47,8,54,5,60,25,71,60,69,100,77,140,73,180,69,-172,65,162,60,142,59,135,45,127,38,121,31,108,20,104,9,98,9,90,22,80,13,77,8,72,20,60,25,52,15,43,13,35,30,36,36,28,37,23,37,15,40,5,43],[-168,66,-125,70,-85,69,-62,58,-56,52,-66,44,-75,37,-81,27,-97,27,-88,16,-78,8,-95,16,-110,24,-123,38,-125,49,-150,60],[-55,82,-20,81,-22,70,-42,60,-53,68],[-78,7,-60,9,-50,0,-80,0]];
const DZ=[-9,27,-1,32,-2,35,8,37,8,33,10,28,12,23.5,3,19];
const poly=(a,R)=>{let d='';for(let i=0;i<a.length;i+=2){const c=R*Math.cos(a[i+1]*RAD);d+=(i?'L':'M')+(c*Math.cos(a[i]*RAD)).toFixed(1)+' '+(-c*Math.sin(a[i]*RAD)).toFixed(1)}return d+'z'};
const earth=(x,y,R,ph)=>`<g transform="translate(${x} ${y}) rotate(${(-ph/RAD).toFixed(2)})"><circle r="${R}" fill="var(--sky)" stroke="var(--ink)" stroke-width="2.5"/><path d="${LAND.map(a=>poly(a,R*.985)).join('')}" fill="var(--pen)" opacity=".28"/><path d="${poly(DZ,R*.985)}" fill="var(--red)"/></g>`;
const craft=(x,y,th,k=1,c='var(--peach)')=>`<g transform="translate(${x} ${y}) rotate(${(-th/RAD+90).toFixed(1)}) scale(${k})" stroke="var(--ink)" stroke-width="2.2"><path d="M-17 -4H-7V4H-17zM7 -4H17V4H7z" fill="var(--sky)"/><rect x="-6" y="-6" width="12" height="12" fill="${c}"/></g>`;
const rt=s=>`<span class="rt"><svg viewBox="0 0 10 20" preserveAspectRatio="none" aria-hidden="true"><path d="M0 12L2.5 10.5L6 19.5L10 .4" fill="none" stroke="currentColor" stroke-width="1.6" vector-effect="non-scaling-stroke"/></svg><span>${s}</span></span>`;

const fz=()=>parseFloat(getComputedStyle(document.documentElement).fontSize)/16;
const wide=t=>t.replace(/<[^>]*>|&#8203;/g,'').length*8.9*fz();
// label placed beyond the point (x,y) in the direction (ux,uy); it slides smoothly round the point and stays inside the frame
const beyond=(W,H,x,y,ux,uy,t,c,vector)=>{const w=wide(t),X=Math.max(6,Math.min(W-w-6,x+ux*(w/2+9)-w/2)),Y=Math.max(22,Math.min(H-8,y+uy*15+6));return MH.mv(vector?MH.vname(X,Y,t,c):MH.tag(X,Y,t,c,"start"))};
const note=(x,y,t,o='')=>`<text x="${x}" y="${y}" ${o}>${t}</text>`;
const pace=k=>k<3600?`${fix(k/60,k%60?1:0)} min`:k<86400?`${fix(k/3600,k%3600?1:0)} h`:`${fix(k/86400,k%86400?2:0)} j`;
// a computed field must not betray its value while the values are hidden
const mask=(f,on)=>{const[t,r]=f.el.querySelectorAll('input');if(on){t.value='؟';r.value=r.min}};
const scene=(el,label,css,draw)=>{const svg=node(el,`<svg class="scene" style="height:${css}" role="img" aria-label="${label}"></svg>`),ro=new ResizeObserver(draw);return{svg,watch(){ro.observe(svg)},off(){ro.disconnect()}}};

// ---------- satellite on a circular orbit ----------
const SATS=[['ISS',400],['Alsat-2A',670],['GPS',20200],['Alcomsat-1',35800]],TH0=.7,PH0=TH0+24.8*RAD,MS=1000; // so that A is at 24,8° W, the longitude of Alcomsat-1
const base=()=>({h:670e3,T:sat(670e3).T,ask:'T',t:0,th0:TH0,ph0:PH0,A0:TH0,R:0,run:!MH.calm,hold:null,hide:false,slow:false,on:{orb:true,v:true,F:false,a:false,dims:true,A:false}});
let O=base();
const geo=T=>Math.abs(T/DAY-1)<.003;
const rate=T=>[600,3600,21600,86400].find(k=>T/k<=26)||172800;
const now=()=>({th:O.th0+TAU*O.t/O.T,ph:O.ph0+TAU*O.t/DAY,hd:O.hold&&O.hold.th0+TAU*O.t/O.hold.T});
// the motion goes on from the present position when the orbit changes
const rebase=()=>{const n=now();O.th0=O.A0=n.th;O.ph0=n.ph;if(O.hold)O.hold.th0=n.hd;O.t=0};
const restart=()=>{O.t=0;O.th0=O.A0=TH0;O.ph0=PH0;if(O.hold)O.hold.th0=TH0};
const step=a=>[10,2,.5,.1,.02,.005].filter(k=>k>=a).pop()||10; // m/s² drawn 62 px long
function drawSat(svg){const W=svg.clientWidth,H=svg.clientHeight;if(!W)return;
 const big=W>560,f=fz(),Q=v=>O.hide?QM:v,s=sat(O.h,MS),n=now(),cx=W/2,cy=big?H/2-4:H/2-24*f,Rm=Math.min(W/2-34,big?cy-34:cy-28);
 O.R=Math.max(O.R,s.r,O.hold?RT+O.hold.h:0);
 const k=Rm/O.R,R=s.r*k,E=RT*k,ct=Math.cos(n.th),st=Math.sin(n.th),x=cx+R*ct,y=cy-R*st;
 let g=`<rect width="${W}" height="${H}" fill="var(--paper)"/>`+earth(cx,cy,E,n.ph);
 if(O.hold){const r=(RT+O.hold.h)*k;g+=`<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="var(--soft)" stroke-width="2.2" stroke-dasharray="2 6"/>`+craft(cx+r*Math.cos(n.hd),cy-r*Math.sin(n.hd),n.hd,.75,'var(--line)')}
 if(O.on.orb)g+=`<circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="var(--ink)" stroke-width="2.4" stroke-dasharray="8 6"/>`;
 if(O.on.A){const A=O.A0+n.ph-O.ph0,c=Math.cos(A),d=Math.sin(A),l=E<60?E+17:E-17;g+=`<path d="M${cx+E*c} ${cy-E*d}L${cx+R*c} ${cy-R*d}" stroke="var(--ink)" stroke-width="1.6" stroke-dasharray="3 4"/><circle cx="${cx+E*c}" cy="${cy-E*d}" r="5" fill="var(--bg)" stroke="var(--ink)" stroke-width="2.2"/>`+MH.tag(cx+l*c-(E<60?14*d:0),cy-l*d+6-(E<60?14*c:0),'A','var(--ink)')}
 if(O.on.dims){const t=`r = ${Q(gr(s.r/1e3))} km`,yb=cy+R;
  g+=MH.dim(cx,cy,cx-R,cy,'',C.r)+`<circle cx="${cx}" cy="${cy}" r="4" fill="var(--ink)"/>`+(big?MH.tag(cx-R-10,cy+6,t,C.r,'end'):R-E<60?MH.plate(cx-R/2,cy-12,t,C.r):MH.tag(cx-R/2-E/2,cy-10,wide(t)<R-E?t:'r',C.r));
  g+=(R-E>17?MH.dim(cx,cy+E,cx,yb,'',C.h):`<path d="M${cx} ${cy+E}V${yb}" stroke="${C.h}" stroke-width="5"/>`)+MH.tag(cx,yb+23*f,`h = ${O.ask==='h'?Q(gr(O.h/1e3)):gr(O.h/1e3)} km`,C.h)}
 g+=craft(x,y,n.th,.9);
 // F and a lie on the same radius: two parallel arrows, labels on opposite sides
 const u=step(s.a),L=62*s.a/u,both=O.on.F&&O.on.a?5:0;
 const radial=(sd,c,t)=>{const ox=-st*sd*both,oy=-ct*sd*both,X=x+ox,Y=y+oy;return MH.arrow(X,Y,X-L*ct,Y+L*st,{color:c,width:4})+beyond(W,H,X-L*.8*ct-st*sd*8,Y+L*.8*st-ct*sd*4,-st*sd,-ct*sd,t,c,1)};
 const segs=[[x,y,x-L*ct*!!(O.on.F||O.on.a),y+L*st*!!(O.on.F||O.on.a)]];if(O.on.dims)segs.push([cx,cy,cx-R,cy],[cx,cy+E,cx,cy+R]);
 if(O.on.F)g+=radial(1,C.F,`F = ${Q(fix(s.F,s.F<100?1:0))} N`);
 if(O.on.a)g+=radial(-1,C.a,`a = ${Q(fix(s.a,s.a<.1?4:2))} m/s²`);
 if(O.on.v){const l=s.v/1e3*(big?9:7);segs.push([x,y,x-l*st,y-l*ct]);g+=MH.arrow(x,y,x-l*st,y-l*ct,{color:C.v,width:4})+beyond(W,H,x-l*st,y-l*ct,-st,-ct,`v = ${Q(fix(s.v/1e3,2))} km/s`,C.v,1)}
 const rt=`1 s ↔ ${pace(rate(O.T)/(O.slow?4:1))}`,end='text-anchor="end"';
 if(big)g+=note(14,26*f,`${svgSym('M','T')} = 5,97×${sup('10','24')} kg`)+note(14,50*f,`${svgSym('R','T')} = 6380 km`);
 g+=note(W-12,big?26*f:W<280*f?H-9:H-32*f,rt,end+' style="font-weight:600"');
 // scale of the radial arrows, in steps
 if(O.on.F||O.on.a){const yy=big?H-14-(W<720*f?26*f:0):H-32*f,xx=big?W-12:12,v=u/2,t=(O.on.F?`${fix(v,v<.01?4:v<.1?2:v<1?2:0)} kN`:'')+(both?' , ':'')+(O.on.a?`${fix(v,v<.01?4:v<1?2:0)} m/s²`:'');const w=wide(t)*.82;g+=big?note(xx,yy,t,end)+MH.arrow(xx-w-42,yy-5,xx-w-11,yy-5,{color:'var(--soft)',width:3}):MH.arrow(xx,yy-5,xx+31,yy-5,{color:'var(--soft)',width:3})+note(xx+38,yy,t)}
 if(O.hold){const a=[`h = ${gr(O.hold.h/1e3)} km`,`v = ${Q(fix(sat(O.hold.h).v/1e3,2))} km/s`,`T = ${Q(fix(O.hold.T/3600,2))} h`],s='style="fill:var(--soft);font-weight:600"';g+=big?a.map((t,i)=>note(14,H-14-(2-i)*24*f,t,s)).join(''):note(12,H-9,a.slice(1).join('&nbsp;&nbsp; '),s)}
 svg.innerHTML=g;const ring=r=>Array.from({length:120},(_,i)=>[cx+r*Math.cos(i*TAU/120),cy-r*Math.sin(i*TAU/120)]);MH.tidy(svg,segs,[...ring(E),...(O.on.orb?ring(R):[]),...(O.hold?ring((RT+O.hold.h)*k):[])])}
function satellite(el,api){
 const{ctl:c,main:a}=MH.bench(el),sc=scene(a,'قمر اصطناعي على مدار دائري حول الأرض','clamp(320px,26.5vw,340px)',()=>drawSat(sc.svg));
 const tr=MH.transport(a,{toggle(){O.run=!O.run;O.run?loop.start():loop.stop();paint()},reset(){restart();paint()},scrub(f){O.run=false;loop.stop();O.t=(Math.floor(O.t/O.T+1e-9)+Math.min(f,.9995))*O.T;paint()}});
 const out=MH.strip(a);
 MH.laws(a,[[C.r,`r = ${RTs} + h`],[C.v,`v = ${rt(`G·${MTs}/r`)}`],[C.T,'T = 2π·r/v'],[C.F,`F = G·m·${MTs}/r<sup>2</sup>`],[C.a,`a = G·${MTs}/r<sup>2</sup> = v<sup>2</sup>/r`]]);
 const tools=MH.tools(a),hide=MH.button(tools,{label:'',on(){O.hide=!O.hide;fields();paint()}}),keep=MH.button(tools,{label:'',on(){O.hold=O.hold?null:{h:O.h,T:O.T,th0:O.th0};paint()}});
 MH.toggle(tools,{label:'بطيء',value:O.slow,on:v=>{O.slow=v;paint()}});MH.button(tools,{label:'ملاءمة السلّم',on(){O.R=0;paint()}});
 const pick=MH.seg(c,{label:'القمر الاصطناعي',value:0,options:SATS.map(([n,h])=>({v:h,label:m(n)})),on:h=>{O.h=h*1e3;O.ask='T';ask.set('T');O.R=0;restart();change()}});pick.el.classList.add('auto');
 MH.line(c,'المقدار الذي يُحسب');
 const ask=MH.seg(c,{label:'المقدار المحسوب',value:O.ask,options:[{v:'T',label:'الدور'},{v:'h',label:'الارتفاع'}],on:k=>{O.ask=k;fields();paint()}});
 const Fh=MH.exactField(c,{label:'الارتفاع عن سطح الأرض',sym:'h',unit:'km',min:300,max:36000,step:10,dec:0,lo:200,hi:400000,value:O.h/1e3,color:C.h,on:v=>{O.h=v*1e3;change()}});
 const FT=MH.exactField(c,{label:'الدور',sym:'T',unit:'h',min:1.5,max:24,step:.01,dec:2,lo:1.48,hi:720,value:O.T/3600,color:C.T,on:v=>{O.T=v*3600;change()}});
 MH.show(c,[['orb','المدار',C.r],['dims','البعدان '+m('r')+' و '+m('h'),C.h],['v','السرعة '+m('v'),C.v],['F','القوة '+m('F'),C.F],['a','التسارع '+m('a'),C.a],['A','النقطة '+m('A'),C.r]],O.on,()=>paint());
 MH.line(c,'حالات جاهزة');const cs=node(c,'<div class="seg"></div>'),go=o=>()=>{const on={...O.on,...o.on};O={...base(),...o,on,run:O.run};if(o.ask==='h')O.h=hOf(O.T);else O.T=sat(O.h).T;api.refresh()};
 MH.button(cs,{label:'جيو مستقر',on:go({ask:'h',T:23.93*3600,on:{A:true}})});MH.button(cs,{label:'مداران للمقارنة',on:()=>go({h:202e5,hold:{h:4e5,T:sat(4e5).T,th0:TH0}})()});
 MH.button(c,{label:'القيم الأصلية',on(){O=base();api.refresh()}});
 const say=node(c,'<p class="soft" role="status"></p>');
 function fields(){Fh.lock(O.ask==='h');FT.lock(O.ask==='T');Fh.set(O.h/1e3);FT.set(O.T/3600);mask(O.ask==='h'?Fh:FT,O.hide)}
 function change(){rebase();if(O.ask==='h')O.h=hOf(O.T);else O.T=sat(O.h).T;fields();paint()}
 const loop=api.loop(dt=>{O.t+=dt*rate(O.T)/(O.slow?4:1);paint()});let told='';
 function paint(){const s=sat(O.h,MS),Q=v=>O.hide?QM:v;drawSat(sc.svg);
  out.set([[C.r,'r',Q(gr(s.r/1e3))+' km'],[C.v,'v',Q(fix(s.v/1e3,2))+' km/s'],[C.T,'T',(O.ask==='T'?Q(fix(O.T/3600,2)):MH.giv(O.T/3600,2))+' h'],[C.a,'a',Q(fix(s.a,s.a<.1?4:2))+' m/s²']]);
  tr.set({on:loop.on,frac:(O.t/O.T)%1,text:`t = ${fix(O.t/3600,1)} h`});hide.textContent=O.hide?'أظهر القيم':'أخفِ القيم';keep.textContent=O.hold?'احذف المقارنة':'ثبّت للمقارنة';
  const p=SATS.find(q=>Math.abs(q[1]*1e3-O.h)<1);pick.set(p?p[1]:0);
  const t=(geo(O.T)&&!O.hide?`قمر جيو مستقر: يبقى فوق النقطة ${m('A')} من خط الاستواء.`:`${m('v')} و ${m('T')} لا يتعلقان بكتلة القمر الاصطناعي.`)+(O.on.F?` هنا ${m('m = 1000 kg')}.`:'')+` منظر من فوق القطب الشمالي، والجزائر باللون الأحمر.${geo(O.T)&&!O.hide?'':` للتبسيط نرسم كل مدار في مستوي خط الاستواء، لكن مدارات ${m('ISS')} و ${m('Alsat-2A')} و ${m('GPS')} مائلة عنه.`}`;if(t!==told)say.innerHTML=told=t}
 fields();if(O.run)loop.start();paint();sc.watch();return sc.off}

// ---------- Kepler ----------
const AE=24e6,TE=TAU*Math.sqrt(AE**3/GM);
const kbase=part=>({part,e:.5,s2:50,t:0,hold:null,run:!MH.calm,hide:false,slow:false,on:{area:true,v:true,arc:false,dots:false,dims:false,foci:false},body:'T',t3:0,on3:{line:false,k:false,M:false,q:false}});
let K=kbase(2);
const kseg=(c,api)=>MH.seg(c,{label:'القانون',value:K.part,options:[{v:2,label:'المدارات والمساحات'},{v:3,label:'قانون الأدوار'}],on:v=>{K.part=v;api.refresh()}});
const kepler=(el,api)=>K.part===2?law12(el,api):law3(el,api);
function drawEll(svg,S){const W=svg.clientWidth,H=svg.clientHeight;if(!W)return;
 const big=W>560,f=fz(),Q=v=>K.hide?QM:v,e=K.e,side=W>720*f,top=(side?30:36)*f,bot=(side?52:90)*f,A=Math.min((H-top-bot)/2,(W-52)/2.7),k=A/AE,cx=W/2+.35*A,cy=top+A; // the Earth stays in place when e changes
 const P=q=>`${(cx+q.x*k).toFixed(1)} ${(cy-q.y*k).toFixed(1)}`,oval=(e,o)=>`<ellipse cx="${cx-A*e}" cy="${cy}" rx="${A}" ry="${A*Math.sqrt(1-e*e)}" fill="none" ${o}/>`;
 let g=`<rect width="${W}" height="${H}" fill="var(--paper)"/>`;
 const sh=(s,c)=>`<path d="M${cx} ${cy}L${s.pts.map(P).join('L')}z" fill="var(${c})" stroke="var(--ink)" stroke-width="1.6" stroke-linejoin="round"/>`;
 if(K.on.area)g+=sh(S[1],'--sky')+sh(S[0],'--peach');
 if(K.hold)g+=oval(K.hold.e,'stroke="var(--soft)" stroke-width="2.2" stroke-dasharray="2 6"');
 g+=oval(e,'stroke="var(--ink)" stroke-width="2.6"');
 if(K.on.arc)g+=S.map(s=>`<path d="M${s.pts.map(P).join('L')}" fill="none" stroke="var(--brown)" stroke-width="7"/>`).join('');
 if(K.on.dots)for(let i=0;i<20;i++){const q=ell(AE,e,i*TE/20);g+=`<circle cx="${cx+q.x*k}" cy="${cy-q.y*k}" r="5" fill="var(--peach)" stroke="var(--ink)" stroke-width="1.6"/>`}
 g+=earth(cx,cy,RT*k,K.t/DAY*TAU);
 const q=ell(AE,e,K.t),x=cx+q.x*k,y=cy-q.y*k;
 if(K.on.foci){const x2=cx-2*A*e;g+=`<path d="M${cx} ${cy}L${x} ${y}L${x2} ${cy}" fill="none" stroke="${C.h}" stroke-width="2.2" stroke-dasharray="7 4"/><circle cx="${x2}" cy="${cy}" r="5.5" fill="${C.h}"/><circle cx="${cx}" cy="${cy}" r="5.5" fill="${C.h}"/>`+(e>.12?MH.tag(x2,cy+24*f,svgSym('F','2'),C.h):'')+MH.tag(cx-(K.on.dims?22*f:0),cy+(RT*k<50?RT*k+18*f:24*f),e>.12?svgSym('F','1'):`${svgSym('F','1')} , ${svgSym('F','2')}`,C.h)}
 if(K.on.dims){const yd=cy+A+16*f,xp=cx+A*(1-e),xa=cx-A*(1+e),a=`${svgSym('r','max')} = ${Q(gr(AE*(1+e)/1e3))} km`,b=`${svgSym('r','min')} = ${Q(gr(AE*(1-e)/1e3))} km`;
  g+=`<path d="M${cx} ${cy}V${yd+7}M${xp} ${cy}V${yd+7}M${xa} ${cy}V${yd+7}" stroke="var(--ink)" stroke-dasharray="4 4"/>`+MH.dim(xa,yd,cx,yd,'',C.r)+MH.dim(cx,yd,xp,yd,'',C.r)+(side?MH.tag(xa-10,yd+6,a,C.r,'end')+MH.tag(xp+10,yd+6,b,C.r,'start'):MH.tag(8,yd+26*f,a,C.r,'start')+MH.tag(W-8,yd+(W<280*f?50:26)*f,b,C.r,'end'))}
 if(K.on.area||K.on.arc)S.forEach((s,i)=>{const p=s.pts[200],l=Math.hypot(p.x,p.y);g+=beyond(W,H,cx+p.x*k,cy-p.y*k,p.x/l,-p.y/l,svgSym(K.on.area?'A':'L',i+1),K.on.area?'var(--ink)':'var(--brown)')});
 if(K.hold){const h=ell(AE,K.hold.e,K.t);g+=craft(cx+h.x*k,cy-h.y*k,Math.atan2(-h.vx,h.vy),.7,'var(--line)')}
 g+=craft(x,y,Math.atan2(-q.vx,q.vy),.85);
 if(K.on.v){const c=big?9e-3:7e-3,l=q.v;g+=MH.arrow(x,y,x+q.vx*c,y-q.vy*c,{color:C.v,width:4})+beyond(W,H,x+q.vx*c,y-q.vy*c,q.vx/l,-q.vy/l,`v = ${Q(fix(q.v/1e3,2))} km/s`,C.v,1)}
 let yy=24*f;const st=c=>`style="fill:${c};font-weight:600"`;
 g+=note(W-12,yy,`1 s ↔ ${K.slow?'15 min':'1 h'}`,'text-anchor="end" style="font-weight:600"');
 if(K.on.foci){g+=note(12,yy,`${svgSym('r','1')} + ${svgSym('r','2')} = ${Q('48\u00a0000')} km`,st(C.h));yy+=25*f}
 if(K.on.arc){const L=S.map((s,i)=>`${svgSym('L',i+1)} = ${Q(gr(s.L/1e3))} km`);if(side)L.forEach(t=>{g+=note(12,yy,t,st('var(--brown)'));yy+=25*f});else g+=note(12,H-10,L.join('&nbsp;&nbsp; '),st('var(--brown)'))}
 svg.innerHTML=g;const sg=[],pt=Array.from({length:120},(_,i)=>{const p=ell(AE,e,i*TE/120);return[cx+p.x*k,cy-p.y*k]});
 if(K.on.v)sg.push([x,y,x+q.vx*(big?9e-3:7e-3),y-q.vy*(big?9e-3:7e-3)]);if(K.on.foci)sg.push([cx,cy,x,y],[x,y,cx-2*A*e,cy]);if(K.on.area)S.forEach(s=>[s.pts[0],s.pts.at(-1)].forEach(p=>sg.push([cx,cy,cx+p.x*k,cy-p.y*k])));
 if(K.hold)for(let i=0;i<80;i++)pt.push([cx-A*K.hold.e+A*Math.cos(i*TAU/80),cy-A*Math.sqrt(1-K.hold.e**2)*Math.sin(i*TAU/80)]);MH.tidy(svg,sg,pt)}
function law12(el,api){
 const{ctl:c,main:a}=MH.bench(el);let S;const sc=scene(a,'مدار إهليلجي حول الأرض وقطاعان متساويا المساحة','clamp(19.6rem,29vw,372px)',()=>drawEll(sc.svg,S));
 const tr=MH.transport(a,{toggle(){K.run=!K.run;K.run?loop.start():loop.stop();paint()},reset(){K.t=0;paint()},scrub(f){K.run=false;loop.stop();K.t=Math.min(f,.9995)*TE;paint()}});
 const out=MH.strip(a);MH.laws(a,[[C.h,`${sub('r','1')} + ${sub('r','2')} = 2·a`],[C.r,`${sub('A','1')} = ${sub('A','2')}`],[C.T,`Δt = T/10 = ${fix(TE/36000,2)} h`]]);
 const tools=MH.tools(a),hide=MH.button(tools,{label:'',on(){K.hide=!K.hide;paint()}}),keep=MH.button(tools,{label:'',on(){K.hold=K.hold?null:{e:K.e};paint()}});MH.toggle(tools,{label:'بطيء',value:K.slow,on:v=>{K.slow=v;paint()}});
 kseg(c,api);
 const F=MH.exactField(c,{label:'الاختلاف المركزي',sym:'e',unit:'',min:0,max:.7,step:.05,dec:2,value:K.e,color:C.r,on:v=>{K.e=v;change()}});
 MH.exactField(c,{label:'موضع القطاع الثاني',sym:sub('A','2'),unit:'% T',min:10,max:90,step:1,dec:0,value:K.s2,color:C.r,on:v=>{K.s2=v;change()}});
 MH.show(c,[['area','المساحتان',C.r],['v','السرعة '+m('v'),C.v],['arc','القوسان','var(--brown)'],['dots','مواضع متعاقبة',C.r],['dims','أصغر وأكبر بعد',C.r],['foci','المحرقان',C.h]],K.on,()=>paint());
 MH.line(c,'حالات جاهزة');const cs=node(c,'<div class="seg"></div>'),go=e=>()=>{K.e=e;F.set(e);change()};MH.button(cs,{label:'مدار دائري',on:go(0)});MH.button(cs,{label:'مدار متطاول',on:go(.7)});
 MH.button(c,{label:'القيم الأصلية',on(){K={...kbase(2),body:K.body,on3:K.on3};api.refresh()}});
 node(c,`<p class="soft">القطعة الواصلة بين مركز الأرض والقمر تمسح مساحات متساوية في مدد متساوية ${m('Δt')}.</p>`);
 function change(){const w=TE/20,t=K.s2/100*TE;S=[sector(AE,K.e,-w,w),sector(AE,K.e,t-w,t+w)];paint()}
 const loop=api.loop(dt=>{K.t=(K.t+dt*(K.slow?900:3600))%TE;paint()});
 function paint(){const q=ell(AE,K.e,K.t),Q=v=>K.hide?QM:v,M=x=>Q(fix(x/1e12,0))+'×10<sup>6</sup> km²';drawEll(sc.svg,S);
  out.set([[C.v,'v',Q(fix(q.v/1e3,2))+' km/s'],[C.r,sub('A','1'),M(S[0].A)],[C.r,sub('A','2'),M(S[1].A)]]);out.el.classList.add('areas');tr.set({on:loop.on,frac:K.t/TE,text:`t = ${fix(K.t/3600,1)} h`});hide.textContent=K.hide?'أظهر القيم':'أخفِ القيم';keep.textContent=K.hold?'احذف المقارنة':'ثبّت للمقارنة'}
 if(K.run)loop.start();change();sc.watch();return sc.off}

// third law: satellites of the Earth, or moons of Jupiter; ex, ey = powers of ten of the axes; ek, em = those of k and M; tri = slope triangle
const BODY={T:{n:'الأرض',M:MT,R:RT,rate:3600,ex:22,ey:9,ek:14,em:24,x1:8,y1:8,tri:[2,6],s:'T',mass:'كتلة الأرض',list:SATS.slice(1,3).concat([['Galileo',23200],SATS[3]]).map(([n,h])=>[n,RT+h*1e3])},
 J:{n:'المشتري',M:1.898e27,R:6.99e7,rate:36000,ex:27,ey:11,ek:16,em:27,x1:1.4,y1:5,tri:[.4,1],s:'J',mass:'كتلة المشتري',list:[['Io',4.218e8],['Europa',6.711e8],['Ganymede',1.0704e9]]}};
const period=(r,M)=>TAU*Math.sqrt(r**3/(G*M));
function drawSys(svg){const W=svg.clientWidth,H=svg.clientHeight;if(!W)return;const b=BODY[K.body],f=fz(),cx=W/2,cy=H/2+8*f,k=Math.min(W/2-16,H/2-24*f)/b.list.at(-1)[1],R=b.R*k;
 let g=`<rect width="${W}" height="${H}" fill="var(--paper)"/>`+(K.body==='T'?earth(cx,cy,R,K.t3/DAY*TAU+PH0):`<circle cx="${cx}" cy="${cy}" r="${R}" fill="var(--peach)" stroke="var(--ink)" stroke-width="2.5"/>`);
 b.list.forEach(([,r])=>{g+=`<circle cx="${cx}" cy="${cy}" r="${r*k}" fill="none" stroke="var(--ink)" stroke-width="1.6" stroke-dasharray="5 5"/>`});
 b.list.forEach(([,r],i)=>{const t=[.6,2.4,4.3,5.5][i]+TAU*K.t3/period(r,b.M),x=cx+r*k*Math.cos(t),y=cy-r*k*Math.sin(t);g+=`<circle cx="${x}" cy="${y}" r="${10*f}" fill="var(--bg)" stroke="${C.v}" stroke-width="2.5"/><text x="${x}" y="${y+5.5*f}" text-anchor="middle" style="font-weight:600;fill:${C.v}">${i+1}</text>`});
 svg.innerHTML=g+note(W-10,22*f,`1 s ↔ ${pace(b.rate/(K.slow?4:1))}`,'text-anchor="end" style="font-weight:600"')}
function law3(el,api){
 const{ctl:c,main:a}=MH.bench(el),b=BODY[K.body],Ms=sub('M',b.s),kk=4*Math.PI**2/(G*b.M),fn=x=>x*kk*10**(b.ex-b.ey),Tm=period(b.list.at(-1)[1],b.M),ten=n=>`×10<sup>${String(n).replace('-','−')}</sup>`;
 const pr=node(a,'<div class="pair"></div>'),sc=scene(pr,'مدارات الأقمار حول الكوكب','clamp(270px,27vw,346px)',()=>drawSys(sc.svg)),pl=MH.plot(pr,{label:'مربع الدور بدلالة مكعب نصف قطر المدار'});
 pl.axes({x1:b.x1,y1:b.y1,xl:`r³ (${sup('10',b.ex)} m³)`,yl:`T² (${sup('10',b.ey)} s²)`});
 const tr=MH.transport(a,{toggle(){K.run=!K.run;K.run?loop.start():loop.stop();paint()},reset(){K.t3=0;paint()},scrub(f){K.run=false;loop.stop();K.t3=f*Tm;paint()}});
 const out=MH.strip(a);out.el.classList.add('areas');MH.laws(a,[[C.T,`T<sup>2</sup> = k·r<sup>3</sup>`],[C.a,`k = 4π<sup>2</sup>/(G·${Ms})`],[C.r,`${Ms} = 4π<sup>2</sup>/(G·k)`]]);
 const tools=MH.tools(a),hide=MH.button(tools,{label:'',on(){K.hide=!K.hide;show()}});MH.toggle(tools,{label:'بطيء',value:K.slow,on:v=>{K.slow=v;paint()}});
 kseg(c,api);MH.line(c,'الكوكب');MH.seg(c,{label:'الكوكب',value:K.body,options:Object.keys(BODY).map(v=>({v,label:BODY[v].n})),on:v=>{K.body=v;K.t3=0;api.refresh()}});
 const tb=node(c,'<div class="tw"></div>');
 MH.show(c,[['line','المستقيم',C.v],['k','الميل '+m('k'),C.a],['M',b.mass,C.r],['q','النسبة '+m('T²/r³'),C.T]],K.on3,()=>show());
 MH.button(c,{label:'القيم الأصلية',on(){K={...kbase(3),e:K.e,s2:K.s2,on:K.on};api.refresh()}});
 // graph, table and results: only redrawn when a choice changes
 function show(){const Q=v=>K.hide?QM:v,o=K.on3,[x1,x2]=b.tri,y1=fn(x1),y2=fn(x2),it=[];
  if(o.line)it.push({f:fn});
  if(o.k)it.push({pts:[[x1,y1],[x2,y1],[x2,y2]].concat(o.line?[]:[[x1,y1]]),color:C.a,width:2.6},{text:`Δ(r³) = ${Q(fix(x2-x1,1))}`,x:(x1+x2)/2,y:y1,dy:20,anchor:'middle',color:C.a},{text:'Δ(T²)',x:x2,y:(y1+y2)/2,dx:8,dy:-4,color:C.a},{text:`= ${Q(fix(y2-y1,2))}`,x:x2,y:(y1+y2)/2,dx:8,dy:16,color:C.a});
  b.list.forEach(([,r],i)=>{const x=r**3/10**b.ex,y=fn(x),low=x<b.x1*.07;it.push({dots:[[x,y]],r:6.5,color:C.v},{text:i+1,x,y,dx:low?5:-9,dy:low?-19:-7,anchor:low?'start':'end',color:C.v})});pl.draw(it);
  const th=(s,u)=>`<th scope="col">${s}<small>${u||'&nbsp;'}</small></th>`;
  tb.innerHTML=`<table><thead><tr>${th('القمر')+th('r','km')+th('T','h')+(o.q?th('T²/r³',ten(-b.ek)+' s²/m³'):'')}</tr></thead><tbody>${b.list.map(([n,r],i)=>`<tr><td>${m(`${i+1}. ${n}`)}</td><td>${gr(r/1e3)}</td><td>${fix(period(r,b.M)/3600,2)}</td>${o.q?`<td>${Q(fix(period(r,b.M)**2/r**3*10**b.ek,2))}</td>`:''}</tr>`).join('')}</tbody></table>`;
  out.set([[C.a,'k',o.k?`${Q(fix(kk*10**b.ek,2))}${ten(-b.ek)} s²/m³`:'…'],[C.r,Ms,o.M?`${Q(fix(b.M/10**b.em,2))}${ten(b.em)} kg`:'…']]);hide.textContent=K.hide?'أظهر القيم':'أخفِ القيم'}
 const loop=api.loop(dt=>{K.t3=(K.t3+dt*b.rate/(K.slow?4:1))%Tm;paint()});
 function paint(){drawSys(sc.svg);tr.set({on:loop.on,frac:K.t3/Tm,text:`t = ${fix(K.t3/3600,1)} h`})}
 if(K.run)loop.start();show();paint();sc.watch();return()=>{sc.off();pl.destroy()}}

// ---------- equations ----------
let theme='A';
const vec=(s,b)=>`<span class="vc">${s}<svg viewBox="0 0 14 6" aria-hidden="true"><path d="M0 3h13M10 .6L13 3L10 5.4" fill="none" stroke="currentColor" stroke-width="1.2"/></svg></span>${b?`<sub>${b}</sub>`:''}`;
const col=(c,s)=>`<span style="color:${c}">${s}</span>`;
const LX='var(--leaf)',LZ='var(--violet)',VX='var(--pen)',VZ='var(--amber)',I='var(--ink)';
function figA(){const x0=52,y0=140,gy=212,X=t=>x0+t*226,Z=t=>y0-t*300+t*t*372; // launch, top at t = .403, ground at t = .997
 let d='';for(let i=0;i<=60;i++){const t=i/60*.997;d+=(i?'L':'M')+X(t).toFixed(1)+' '+Z(t).toFixed(1)}const xs=X(.403),zs=Z(.403),xp=X(.997);
 return`<rect width="336" height="262" fill="var(--paper)"/><rect y="${gy}" width="336" height="50" fill="var(--field)"/><path d="M0 ${gy}H336" stroke="${I}" stroke-width="3"/><path d="M${x0} ${gy}V22M${x0-5} 30l5-9l5 9" fill="none" stroke="${I}" stroke-width="2"/><rect x="${x0-14}" y="${y0}" width="28" height="${gy-y0}" fill="var(--sky)" stroke="${I}" stroke-width="2.5"/><path d="${d}" fill="none" stroke="var(--red)" stroke-width="3" stroke-dasharray="9 6"/>`
 +MH.dim(xs,gy-2,xs,zs,'',LZ)+MH.tag(xs,zs-12,svgSym('z','S'),LZ)+MH.dim(x0,gy+22,xp,gy+22,'',LX)+MH.plate((x0+xp)/2,gy+28,svgSym('x','P'),LX,'var(--field)')+MH.dim(26,gy-2,26,y0,'',LZ)+MH.tag(12,(gy+y0)/2+6,'h',LZ)
 +`<path d="M${x0} ${y0}h52" stroke="${I}" stroke-dasharray="4 4"/><path d="M${x0+34} ${y0}A34 34 0 0 0 ${x0+20.5} ${y0-27}" fill="none" stroke="${I}" stroke-width="2"/>`+MH.tag(x0+48,y0-10,'α',I)+MH.arrow(x0,y0,x0+39,y0-52,{color:I})+MH.vname(x0+12,y0-58,svgSym('v','0'),I)
 +MH.arrow(X(.72),Z(.72),X(.72),Z(.72)+46,{color:'var(--red)'})+MH.vname(X(.72)-10,Z(.72)+44,'P','var(--red)','end')+`<circle cx="${x0}" cy="${y0}" r="8" fill="var(--red)" stroke="${I}" stroke-width="2.5"/><circle cx="${X(.72)}" cy="${Z(.72)}" r="8" fill="var(--red)" stroke="${I}" stroke-width="2.5"/>`+note(x0+10,26,'z','style="font-weight:600"')+note(322,gy-9,'x','style="font-weight:600"')}
function figB(){const cx=168,cy=140,R=98,E=52,t=.75,c=Math.cos(t),s=Math.sin(t),x=cx+R*c,y=cy-R*s;
 return`<rect width="336" height="262" fill="var(--paper)"/>`+earth(cx,cy,E,.3)+`<circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="${I}" stroke-width="2.4" stroke-dasharray="8 6"/>`+MH.dim(cx,cy,cx-R,cy,'',C.r)+`<circle cx="${cx}" cy="${cy}" r="4" fill="${I}"/>`+MH.plate(cx-26,cy-9,'r',C.r)+MH.dim(cx,cy+E,cx,cy+R,'',C.h)+MH.tag(cx+15,cy+82,'h',C.h)
 +MH.arrow(x,y,x-50*c,y+50*s,{color:C.F})+MH.vname(x-32*c+14,y+32*s+18,'F',C.F)+MH.arrow(x,y,x-60*s,y-60*c,{color:C.v})+MH.vname(x-60*s-10,y-60*c+4,'v',C.v,'end')+craft(x,y,t)}
function eqs(el,api){
 const{ctl:c,main:a}=MH.bench(el),v0=sub('v','0'),al='α';a.style.order=0; // on a phone the choice and the figure come first

 MH.seg(c,{label:'الموضوع',value:theme,options:[{v:'A',label:'القذيفة'},{v:'B',label:'القمر الاصطناعي'}],on:k=>{theme=k;api.refresh()}});
 node(c,`<svg class="scene fig" viewBox="0 0 336 262" role="img" aria-label="${theme==='A'?'مسار قذيفة مع أبعاده':'قمر اصطناعي على مدار دائري'}">${theme==='A'?figA():figB()}</svg>`);
 if(theme==='A'){node(c,`<p class="soft">نهمل تأثير الهواء. المبدأ على سطح الأرض، والمحور ${m('Oz')} موجه نحو الأعلى.</p>`);
  MH.equations(a,[{title:'القانون الثاني لنيوتن',eq:`${col('var(--red)',vec('P'))} = m·${vec('a')} &nbsp;⇒&nbsp; ${vec('a')} = ${vec('g')}<br>${sub('a','x')} = 0 &nbsp;;&nbsp; ${sub('a','z')} = −g`,note:`الثقل هو القوة الوحيدة المطبقة على القذيفة.`},
  {title:'السرعة والموضع',eq:`${col(VX,`${sub('v','x')} = ${v0}·cos ${al}`)}<br>${col(VZ,`${sub('v','z')} = −g·t + ${v0}·sin ${al}`)}<br>${col(LX,`x = ${v0}·cos ${al}·t`)}<br>${col(LZ,`z = −½·g·t<sup>2</sup> + ${v0}·sin ${al}·t + h`)}`},
  {title:'معادلة المسار',eq:`${col(LZ,'z')} = −${frac('g',`2·${v0}<sup>2</sup>·cos<sup>2</sup> ${al}`)}·x<sup>2</sup> + x·tan ${al} + h`,note:'المسار قطع مكافئ.'},
  {title:'الذروة والمدى',eq:`${col(LZ,`${sub('z','S')} = h + ${frac(`${v0}<sup>2</sup>·sin<sup>2</sup> ${al}`,'2·g')}`)}<br>${col(LX,`${sub('x','P')} = ${frac(`${v0}<sup>2</sup>·sin 2${al}`,'g')}`)}`,note:`عبارة المدى صالحة عندما ${m('h = 0')}.`}])}
 else{node(c,`<p class="soft">${m('G = 6,67×10<sup>−11</sup> N·m²/kg²')}<br>${m(`${MTs} = 5,97×10<sup>24</sup> kg`)}<br>${m(`${RTs} = 6380 km`)}</p>`);
  MH.equations(a,[{title:'الجذب العام والتسارع',eq:`${col(C.F,`F = G·${frac(`m·${MTs}`,'r<sup>2</sup>')}`)}<br>${col(C.a,`a = ${frac('F','m')} = ${frac(`G·${MTs}`,'r<sup>2</sup>')} = ${frac('v<sup>2</sup>','r')}`)}`,note:`في المرجع الجيومركزي، مع ${m(`r = ${RTs} + h`)}. الحركة دائرية منتظمة.`},
  {title:'السرعة المدارية والدور',eq:`${col(C.v,`v = ${rt(frac(`G·${MTs}`,'r'))}`)}<br>${col(C.T,`T = ${frac('2π·r','v')} = 2π·${rt(frac('r<sup>3</sup>',`G·${MTs}`))}`)}`,note:`القمر الجيو مستقر: ${m('T ≈ 24 h')} و ${m('h ≈ 35 800 km')}.`},
  {title:'القانونان الأول والثاني لكبلر',eq:`${sub('A','1')} = ${sub('A','2')}`,note:'المدار إهليلجي، ومركز الأرض في أحد محرقيه. القطعة الواصلة بين مركز الأرض والقمر تمسح مساحات متساوية في مدد متساوية.'},
  {title:'القانون الثالث لكبلر',eq:`${col(C.T,`${frac('T<sup>2</sup>','r<sup>3</sup>')} = ${frac('4π<sup>2</sup>',`G·${MTs}`)}`)}`,note:'هذه النسبة نفسها لكل الأقمار التي تدور حول الأرض.'}])}}

// first page: rendered by orbit_lab.js
MH.add({id:'orbit',title:'الأقمار والقذائف',physics:{shot,info,sat,ell,sector,hOf,period,GM,RT},pages:[{id:'lab',label:'القذيفة',render(){}},{id:'sat',label:'القمر الاصطناعي',render:satellite},{id:'kepler',label:'قوانين كبلر',render:kepler},{id:'eq',label:'المعادلات',render:eqs}]});
