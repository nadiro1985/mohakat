const {m,sub,frac,fix,sig,svgSym}=MH,TURN=2*Math.PI;
// ---------- physics (SI) ----------
// Coil of the alternator: 5,03 cm in diameter. Drawn at that size, with the magnet (9 cm × 3 cm) at the same scale.
const AREA=.00199,RC=Math.sqrt(AREA/Math.PI);
// Magnet turning in front of the coil: Φ = N·B·S·cos θ with θ = 2πft (θ = 0 when the N pole faces the coil), u = −dΦ/dt
const amp=p=>TURN*p.f*p.N*p.B*AREA,volt=(p,t)=>amp(p)*Math.sin(TURN*p.f*t);
const wave=p=>({Umax:amp(p),Ueff:amp(p)/Math.SQRT2,T:p.f?1/p.f:Infinity,f:p.f});
// Bar magnet on the axis of a coil: magnet = thin solenoid (half length l, flux F), flux averaged over the coil length 2h, radius R. d = distance between centres.
const G={l:.05,h:.035,R:.025,F:6e-5};
const link=d=>{const{l,h,R,F}=G,s=z=>Math.hypot(z,R);return F/(4*h)*(s(d+l+h)-s(d+l-h)-s(d-l+h)+s(d-l-h))};
const dlink=d=>{const{l,h,R,F}=G,s=z=>z/Math.hypot(z,R);return F/(4*h)*(s(d+l+h)-s(d+l-h)-s(d-l+h)+s(d-l-h))};
// sign: u > 0 when an N pole enters (u = V left end − V right end); pol = −1 when the S pole faces the coil
const induced=(N,pol,d,v)=>N*pol*dlink(d)*v;
// 12 V lamp, thermal inertia 0,05 s: the light flickers at low speed and looks steady at high speed
const shine=P=>Math.max(0,Math.min(1,(Math.sqrt(Math.max(0,P))-.8)/6));
const glowAC=(p,th)=>{const w=2*TURN*p.f*.05,e=amp(p)/Math.SQRT2;return shine((1-Math.cos(2*th-Math.atan(w))/Math.hypot(1,w))*e*e)};

const UM=sub('U','max'),UE=sub('U','eff'),SV=sub('S','v'),SH=sub('S','h'),sM=svgSym('U','max'),sE=svgSym('U','eff');
const C={u:'var(--pen)',T:'var(--leaf)',e:'var(--violet)',i:'var(--red)',b:'var(--amber)',cu:'var(--brown)'},PEN='fill="none" stroke="var(--ink)" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"';
const SVS=[.5,1,2,5,10],SHS=[1,2,5,10,20],MAG=[[.02,'ضعيف'],[.04,'متوسط'],[.06,'قوي']];
const base=()=>({src:'g',f:25,N:400,B:.04,U:4.5,sv:2,sh:10,t:0,th:0,full:false,keep:null,hide:false,slow:false,on:{sweep:true,um:true,T:true,n:false,ue:false,i:false}});let S=base();
const span=()=>S.sh/100,cycle=()=>S.f&&S.src!=='b'?Math.ceil(span()*S.f-1e-6)/S.f:span(),ang=()=>S.f?TURN*S.f*S.t:S.th;

// ---------- drawing parts ----------
// Winding: from the left lead each turn climbs behind and comes down in front, moving to the right.
// So a current that comes down in front leaves by the right lead (its field points right, by the right-hand rule).
function helix(x0,x1,y,R,N){const n=Math.max(2,Math.min(12,Math.round(N/50))),p=(x1-x0)/n,b=R*.3;let bk='',fr='';for(let j=0;j<n;j++){const x=x0+j*p;bk+=`M${x} ${y+R}C${x+p*.15+b} ${y+R*.6} ${x+p*.35+b} ${y-R*.6} ${x+p/2} ${y-R}`;fr+=`M${x+p/2} ${y-R}C${x+p*.65-b} ${y-R*.6} ${x+p*.85-b} ${y+R*.6} ${x+p} ${y+R}`}
 const w=Math.max(2.6,Math.min(5,R/14));return[`<path d="${bk}" fill="none" stroke="var(--peach)" stroke-width="${w}"/>`,`<path d="${fr}" fill="none" stroke="${C.cu}" stroke-width="${w}" stroke-linecap="round"/>`]}
function lamp(x,y,g){let r='';for(let j=0;j<8;j++){const q=(j+.5)*Math.PI/4,c=Math.cos(q),s=Math.sin(q),e=22+11*g;r+=`M${x+22*c} ${y+22*s}L${x+e*c} ${y+e*s}`}
 return`<circle cx="${x}" cy="${y}" r="${18+17*g}" fill="var(--peach)" opacity="${(g*.7).toFixed(2)}"/><g ${PEN}><circle cx="${x}" cy="${y}" r="17" fill="var(--bg)"/><circle cx="${x}" cy="${y}" r="17" fill="var(--peach)" fill-opacity="${g.toFixed(2)}"/><path d="M${x-12} ${y-12}l24 24m0-24l-24 24"/>${g>.03?`<path d="${r}" stroke="${C.b}"/>`:''}</g>`}
// moving charges on the branch of the lamp; dir = +1: through the lamp from right to left, then up the left lead (u > 0)
function flow(xa,xb,ya,ly,dir,shift){const y=(ya+ly)/2+2;return`<path d="M${xb} ${ya}V${ly}H${xa}V${ya}" fill="none" stroke="${C.i}" stroke-width="7" stroke-linecap="round" stroke-dasharray="0 17" stroke-dashoffset="${(-shift).toFixed(1)}"/>`+(dir?`<path fill="${C.i}" d="M${xa} ${y-8*dir}l-9 ${16*dir}h18z"/>`+MH.tag(xa+17,y+6,'i',C.i):'')}

// ---------- the bench: source, lamp, oscilloscope ----------
function scene(svg){const W=svg.clientWidth;if(!W)return;const wide=W>620,both=S.src==='gb',ac=S.src!=='b',dc=S.src!=='g',fz=parseFloat(getComputedStyle(document.documentElement).fontSize)/16;
 const top=wide?0:206+20*fz,bar=20+14*fz,D=wide?(340-12-bar)/8:Math.min(42,(W-20)/10),sw=10*D,sx=wide?W-sw-14:(W-sw)/2,sy=top+12,yc=sy+4*D,H=sy+8*D+bar;if(svg.dataset.h!=H){svg.dataset.h=H;svg.style.height=H+'px'}
 const Q=v=>S.hide?'؟':v,th=ang(),u=ac?amp(S)*Math.sin(th):0,dU=MH.dig(amp(S),2),note=`\u2067عرض بطيء \u2066×${S.slow?100:25}\u2069\u2069`;let s=`<rect width="${W}" height="${H}" fill="var(--paper)"/>`;
 // sources
 const jack=(xa,xb,ly)=>wide?`M${xb} ${ly}H${sx-14}M${xa} ${ly}v34H${sx-14}`:`M${xb} ${ly}V${top}M${xa} ${ly}V${top}`;
 const dots=(xa,xb,ly)=>`<circle cx="${xa}" cy="${ly}" r="4" fill="var(--ink)"/><circle cx="${xb}" cy="${ly}" r="4" fill="var(--ink)"/>`;
 const left=sx-14;if(ac){const k=wide?both?1.1:Math.min(1.62,(left-44)/155):both?.94:1.25,r=45*k,ax=wide?both?Math.min(34,left-229):14:both?6:18,cy=wide?both?66:104:20*fz+(both?52:64),ly=wide?both?144:226:20*fz+(both?142:150),mx=ax+r,x0=mx+r+5+RC*300*k,x1=x0+62*k,R=RC*1e3*k,[bk,fr]=helix(x0,x1,cy,R,S.N),co=Math.cos(th),si=Math.sin(th),a=r+9,P=q=>`${(mx+a*Math.cos(q)).toFixed(1)} ${(cy-a*Math.sin(q)).toFixed(1)}`,hx=mx+a*Math.cos(2.7),hy=cy-a*Math.sin(2.7),lx=r*.62;
  s+=`<path d="M${x0} ${cy+R}V${ly}H${x1}V${cy+R}${jack(x0,x1,ly)}" ${PEN}/>`+bk+fr+dots(x0,x1,ly);
  if(S.f)s+=`<path d="M${P(1.95)}A${a} ${a} 0 0 0 ${P(2.7)}M${hx+1} ${hy-11}L${hx} ${hy}L${hx+11} ${hy-4}" fill="none" stroke="var(--soft)" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`;
  s+=`<g ${PEN} transform="translate(${mx} ${cy}) rotate(${(-th*180/Math.PI%360).toFixed(1)})"><path d="M${-r} ${-15*k}H0V${15*k}H${-r}z" fill="var(--pen)"/><path d="M0 ${-15*k}H${r}V${15*k}H0z" fill="var(--red)"/><circle r="5" fill="var(--bg)"/></g>`;
  for(const[l,q]of[['N',1],['S',-1]])s+=`<text x="${mx+q*lx*co}" y="${cy-q*lx*si+6}" text-anchor="middle" style="fill:var(--btnt);font-weight:600">${l}</text>`;
  if(S.on.i&&Math.abs(u)>.02)s+=flow(x0,x1,cy+R,ly,Math.abs(u)>.04*amp(S)?Math.sign(u):0,-9*Math.min(1,amp(S)/5)*co);
  s+=lamp((x0+x1)/2,ly,glowAC(S,th))+`<text x="${(x0+x1)/2}" y="${cy-R-9}" text-anchor="middle">وشيعة</text>`+MH.tag(Math.max(mx,46*fz),ly+(wide?both?8:12:both?14:8),`u = ${Q(fix(u,dU))} V`,C.u)}
 if(dc){const w=wide?both?104:Math.min(150,left-110):both?78:140,h=w*.36,cx=wide?both?Math.min(204,left-78):left/2:both?W-66:W/2,cy=wide?both?214:104:20*fz+(both?56:62),ly=wide?both?270:226:20*fz+(both?142:150),xa=cx-w/2-10,xb=cx+w/2+16;
  s+=`<path d="M${cx-w/2} ${cy}H${xa}V${ly}H${xb}V${cy}H${cx+w/2+6}${jack(xa,xb,ly)}" ${PEN}/>${dots(xa,xb,ly)}<g ${PEN}><path d="M${cx+w/2} ${cy-h*.22}h6v${h*.44}h-6z" fill="var(--soft)"/><rect x="${cx-w/2}" y="${cy-h/2}" width="${w}" height="${h}" rx="5" fill="var(--sky)"/><path d="M${cx+w*.2} ${cy-h/2}H${cx+w/2}V${cy+h/2}H${cx+w*.2}z" fill="var(--peach)"/></g>`;
  if(S.on.i)s+=flow(xa,xb,cy,ly,1,S.t*(S.slow?100:25)*24%17);
  s+=lamp(cx+3,ly,shine(S.U*S.U))+`<text x="${cx+w*.35}" y="${cy+6}" text-anchor="middle" style="font-weight:600">+</text><text x="${cx-w*.36}" y="${cy+6}" text-anchor="middle" style="font-weight:600">−</text><text x="${cx-w*.07}" y="${cy+5}" text-anchor="middle">بطارية</text>`}
 if(ac)s+=`<text x="${wide?(sx-14)/2:W/2}" y="${wide?H-10:15*fz}" text-anchor="middle" style="fill:var(--soft)">${note}</text>`;
 // screen, 10 × 8 divisions
 let g='',tk='';for(let j=0;j<=10;j++)g+=`M${sx+j*D} ${sy}v${8*D}`;for(let j=0;j<=8;j++)g+=`M${sx} ${sy+j*D}h${sw}`;for(let j=0;j<=50;j++)tk+=`M${sx+j*D/5} ${yc-3.5}v7`;for(let j=0;j<=40;j++)tk+=`M${sx+sw/2-3.5} ${sy+j*D/5}h7`;
 s+=`<defs><clipPath id="acs"><rect x="${sx}" y="${sy}" width="${sw}" height="${8*D}"/></clipPath></defs><rect x="${sx-14}" y="${top}" width="${sw+28}" height="${H-top}" rx="12" fill="var(--soft)"/><rect x="${sx}" y="${sy}" width="${sw}" height="${8*D}" fill="var(--paper)"/><path d="${g}" stroke="var(--g2)" fill="none"/><path d="M${sx} ${yc}h${sw}M${sx+sw/2} ${sy}v${8*D}" stroke="var(--ink)" stroke-width="1.4"/><path d="${tk}" stroke="var(--ink)"/>`;
 const X=t=>sx+t/span()*sw,Y=v=>yc-v/S.sv*D,mid=sx+sw/2,to=S.full?span():Math.min(S.t,span()),tr=(p,end)=>{let q='';const n=Math.max(200,Math.min(1200,Math.round(60*span()*p.f)));for(let j=0;j<=n;j++){const t=end*j/n;q+=(j?'L':'M')+X(t).toFixed(1)+' '+Math.max(-3000,Math.min(3000,Y(volt(p,t)))).toFixed(1)}return q};
 let c='';const K=S.keep,Um=amp(S),T=S.f?1/S.f:Infinity;
 const line=(p,isAc,col,x)=>S.on.sweep?`<path d="${isAc?tr(p,x.end):`M${sx} ${Y(p.U)}H${X(x.end)}`}" stroke="${col}" ${x.a}/>`:isAc&&amp(p)>0?`<path d="M${mid} ${Y(amp(p))}V${Y(-amp(p))}" stroke="${col}" ${x.a}/>`:`<circle cx="${mid}" cy="${isAc?yc:Y(p.U)}" r="6" fill="${col}" stroke="none"/>`;
 if(K)c+=line(K,K.src!=='b','var(--soft)',{end:span(),a:'stroke-width="2.6" stroke-dasharray="3 6"'});
 if(dc)c+=line(S,false,C.b,{end:to,a:'stroke-width="3.6"'});if(ac)c+=line(S,true,C.u,{end:to,a:'stroke-width="3.6"'});
 if(S.t<=span()+1e-9){const x=S.on.sweep?X(S.t):mid;if(dc)c+=`<circle cx="${x}" cy="${Y(S.U)}" r="6" fill="${C.b}" stroke="var(--paper)" stroke-width="1.5"/>`;if(ac)c+=`<circle cx="${x}" cy="${Y(u)}" r="6.5" fill="${C.u}" stroke="var(--paper)" stroke-width="1.5"/>`}
 s+=`<g clip-path="url(#acs)" fill="none" stroke-linejoin="round">${c}</g>`;
 // measurements on the screen
 const nU=Um/S.sv,nB=S.U/S.sv,nT=T/span()*10,inX=(x,w)=>Math.max(sx+w/2+3,Math.min(sx+sw-w/2-3,x)),say=[],ff=wide?Math.min(fz,1.1):Math.min(fz,D/28),tall=17*ff,wd=t=>t.replace(/<[^>]*>|&#8203;/g,'').length*9.4*ff+10,pl=(x,y,t,col)=>{const n=wd(t);return`<rect x="${inX(x,n)-n/2}" y="${y-tall}" width="${n}" height="${24*ff}" fill="var(--paper)"/><text x="${inX(x,n)}" y="${y}" text-anchor="middle" class="tag" style="fill:${col};stroke:none;font-size:${16.8*ff}px">${t}</text>`};let lab='',late='';
 if(ac&&Um>0){if(nU>4.001)say.push('الإشارة خارج الشاشة: زد الحساسية العمودية');if(S.on.sweep&&nT>10.001)say.push('الدور أطول من الشاشة: زد الحساسية الأفقية')}else if(ac)say.push('المغناطيس ساكن: لا يوجد توتر');
 if(dc&&nB>4.001)say.push('البطارية خارج الشاشة: زد الحساسية العمودية');
 if(K&&S.on.sweep){const kb=K.src==='b',v=kb?K.U:amp(K),x=kb?mid:X(1.25/K.f<=span()?1.25/K.f:.25/K.f);if(v>0&&v/S.sv<=4&&x<sx+sw)lab+=MH.mv(MH.tag(x,Math.max(sy+tall+3,Y(v)-9),(kb?MH.giv(v,1):Q(fix(v,2)))+' V','var(--soft)'))}
 if(ac&&S.on.ue&&Um>0&&nU/Math.SQRT2<=4){const y=Y(Um/Math.SQRT2);lab+=`<path d="M${sx} ${y}H${sx+sw}" stroke="${C.e}" stroke-width="2.4" stroke-dasharray="8 5"/>`;late=pl(S.on.sweep&&nT<=10?X(T*.75):sx+sw*.84,say.length?Math.max(y+6,sy+8+28*ff*Math.min(2,say.length)+tall):y+6,`${sE} = ${Q(fix(Um/Math.SQRT2,dU))} V`,C.e)}
 const um=S.on.um||S.on.n;
 if(ac&&um&&Um>0&&nU<=4.001&&(!S.on.sweep||nT<=40)){const x=S.on.sweep?X(T/4):mid+D*.8,y=Y(Um),t=`${sM} = ${Q(fix(Um,dU))} V`,room=y-sy>tall+8;
  lab+=`<path d="M${S.on.sweep?x:mid} ${y}H${Math.min(sx+sw,x+(S.on.sweep&&nT<=8?T/span()*sw:D*1.5))}" stroke="${C.u}" stroke-width="1.6" stroke-dasharray="5 4"/>`+MH.dim(x,yc,x,y,'',C.u);
  if(S.on.um)lab+=room?pl(S.on.sweep?X(T*.75):x+D*1.3,y-9,t,C.u):pl(S.on.sweep&&nT<=10?X(T*(nT<=5.5?1.75:.75)):x+D*2,y+tall+5,t,C.u);
  if(S.on.n)lab+=pl(x+(S.on.sweep?0:D*1.3),yc+tall+6,`n = ${Q(sig(nU))}`,C.u)}
 if(ac&&S.on.sweep&&(S.on.T||S.on.n)&&nT<=10.001){const yb=sy+8*D-13,x=X(T),t=[S.on.n?`n′ = ${Q(sig(nT))}`:'',S.on.T?`T = ${Q(sig(T*1e3))} ms`:''].filter(Boolean),near=nT<3.2;
  lab+=`<path d="M${sx+1} ${yc}V${yb+8}M${x} ${yc}V${yb+8}" stroke="${C.T}" stroke-width="1.6" stroke-dasharray="5 4"/>`+MH.dim(sx+1,yb,x,yb,'',C.T);
  t.forEach((z,j)=>{lab+=near?pl(x+8+wd(z)/2+(j&&t.length>1?wd(t[0]):0),yb+5,z,C.T):pl(X(T/4),yb-9-(t.length-1-j)*tall*1.3,z,C.T)})}
 if(dc&&um&&nB<=4.001){const x=S.on.sweep?both?nT>=3&&nT<=5.2?X(T*1.75):sx+D*9.1:sx+D*3:mid-D*.8,y=Y(S.U),t=`U = ${MH.giv(S.U,1)} V`;if(!S.on.sweep)lab+=`<path d="M${x} ${y}H${mid}" stroke="${C.b}" stroke-width="1.6" stroke-dasharray="5 4"/>`;lab+=MH.dim(x,yc,x,y,'',C.b);if(S.on.um)lab+=y-sy>tall+8?pl(S.on.sweep?x:x-D*1.3,y-9,t,C.b):pl(x-D*2,y+tall+5,t,C.b);if(S.on.n)lab+=pl(x-(S.on.sweep?0:D*1.3),yc+tall+6,`n = ${Q(sig(nB))}`,C.b)}
 say.slice(0,2).forEach((t,j)=>{const w=Math.min(sw-8,t.length*8.2*ff+18);lab+=`<rect x="${mid-w/2}" y="${sy+6+j*28*ff}" width="${w}" height="${26*ff}" rx="6" fill="var(--paper)" stroke="var(--red)" stroke-width="1.6"/><text x="${mid}" y="${sy+6+18*ff+j*28*ff}" text-anchor="middle" style="fill:var(--red);font-weight:600;font-size:${15.2*ff}px">${t}</text>`});
 s+=lab+late+`<text class="bez" x="${sx+4}" y="${H-bar/2+5*fz}">${svgSym('S','v')} = ${sig(S.sv)} V/div</text><text class="bez" x="${sx+sw-4}" y="${H-bar/2+5*fz}" text-anchor="end">${S.on.sweep?`${svgSym('S','h')} = ${S.sh} ms/div`:'دون مسح'}</text>`;
 svg.innerHTML=s;if(K&&S.on.sweep){const p=[],add=(q,ac)=>{for(let j=0;j<=150;j++){const t=span()*j/150;p.push([X(t),Y(ac?volt(q,t):q.U)])}};add(K,K.src!=='b');if(ac)add(S,true);if(dc)add(S,false);MH.tidy(svg,[[sx,yc,sx+sw,yc],[mid,sy,mid,sy+8*D]],p,[sx,sy,sx+sw,sy+8*D])}}

function row(el,html,o){const n=MH.node(el,`<div class="rw"><span>${html}</span></div>`);return MH.seg(n,o)}
function lab(el,api){const{ctl:c,main:a}=MH.bench(el);
 const svg=MH.node(a,'<svg class="scene" style="height:340px" role="img" aria-label="منوبة أو بطارية موصولة بمصباح وبراسم الاهتزاز"></svg>');
 const tp=MH.transport(a,{toggle(){loop.on?loop.stop():loop.start();paint()},reset(){S.t=S.th=0;S.full=false;loop.start();paint()},scrub(x){loop.stop();S.full=true;S.t=x*span();paint()}});
 const st=MH.strip(a);MH.laws(a,[[C.u,`${UM} = n × ${SV}`],[C.T,`T = n′ × ${SH}`],[C.e,`${UE} = ${UM} / √2`],[C.T,'f = 1 / T']]);
 const tl=MH.tools(a),hide=MH.button(tl,{label:'',on(){S.hide=!S.hide;paint()}}),keep=MH.button(tl,{label:'',on(){S.keep=S.keep?null:{src:S.src,f:S.f,N:S.N,B:S.B,U:S.U};paint()}});
 MH.toggle(tl,{label:'بطيء',value:S.slow,on:v=>{S.slow=v;paint()}});
 MH.button(tl,{label:'ملاءمة السلّم',on(){const u=Math.max(S.src!=='b'?amp(S):0,S.src!=='g'?S.U:0);S.sv=u?SVS.find(v=>u/v<=3.5)||10:2;S.sh=S.f?SHS.find(h=>h/100>=2/S.f-1e-9)||20:10;wrap();gv.set(S.sv);gh.set(S.sh);paint()}});
 MH.seg(c,{label:'منبع التوتر',value:S.src,options:[{v:'g',label:'منوبة'},{v:'b',label:'بطارية'},{v:'gb',label:'معا'}],on:v=>{S.src=v;boxes();wrap();paint()}});
 const g=MH.node(c,'<div class="col" style="gap:7px"></div>'),b=MH.node(c,'<div></div>');
 MH.exactField(g,{label:'عدد الدورات في الثانية',sym:'',unit:'',min:0,max:50,step:5,dec:1,value:S.f,color:C.T,on:v=>{const q=ang()%TURN;S.f=v;S.th=q;S.t=v?q/(TURN*v):0;S.full=true;paint()}});
 const fn=MH.exactField(g,{label:'عدد لفات الوشيعة',sym:'N',unit:'',min:100,max:500,step:100,dec:0,lo:50,hi:1000,value:S.N,color:C.cu,on:v=>{S.N=Math.round(v);if(S.N!==v)fn.set(S.N);paint()}});
 row(g,'المغناطيس',{label:'المغناطيس',value:S.B,options:MAG.map(([v,label])=>({v,label})),on:v=>{S.B=v;paint()}});
 MH.exactField(b,{label:'توتر البطارية',sym:'U',unit:'V',min:1.5,max:12,step:1.5,dec:1,lo:.5,hi:24,value:S.U,color:C.b,on:v=>{S.U=v;paint()}});
 const gv=row(c,`الحساسية العمودية ${m(SV)}`,{label:'الحساسية العمودية بالفولط لكل تدريجة',value:S.sv,options:SVS.map(v=>({v,label:m(sig(v))})),on:v=>{S.sv=v;paint()}});
 const gh=row(c,`الحساسية الأفقية ${m(SH)}`,{label:'الحساسية الأفقية بالميلي ثانية لكل تدريجة',value:S.sh,options:SHS.map(v=>({v,label:m(v)})),on:v=>{S.sh=v;wrap();paint()}});
 MH.show(c,[['um','التوتر الأعظمي',C.u],['T','الدور '+m('T'),C.T],['n','عدد التدريجات'],['ue','التوتر المنتج',C.e],['i','جهة التيار',C.i],['sweep','المسح الأفقي']],S.on,()=>paint());
 MH.line(c,'حالات جاهزة');const cs=MH.node(c,'<div class="seg" style="grid-auto-columns:auto"></div>'),go=(o,k)=>()=>{const on={...S.on,sweep:true};S={...base(),...o,on,full:true};if(k)S.keep={src:'g',f:25,N:400,B:.04,U:4.5};api.refresh()};
 MH.button(cs,{label:'سرعة مضاعفة',on:go({f:50,sv:5},1)});MH.button(cs,{label:'نصف اللفات',on:go({N:200},1)});MH.button(cs,{label:'مغناطيس ساكن',on:go({f:0,B:.06})});for(const x of cs.children)x.style.cssText='line-height:1.3;padding-inline:3px';
 MH.button(c,{label:'القيم الأصلية',on(){S=base();api.refresh()}});
 const wrap=()=>{S.t%=cycle()},boxes=()=>{g.hidden=S.src==='b';b.hidden=S.src==='g'};
 const loop=api.loop(dt=>{S.t+=dt/(S.slow?100:25);if(S.t>=cycle()){S.t%=cycle();S.full=true}paint()});
 function paint(){scene(svg);const Q=v=>S.hide?'؟':v,w=wave(S),ac=S.src!=='b',r=[];
  if(ac)r.push([C.u,UM,Q(fix(w.Umax,MH.dig(w.Umax,2)))+' V'],[C.T,'T',S.f?Q(sig(w.T*1e3))+' ms':'—'],[C.T,'f',Q(sig(S.f,4))+' Hz'],[C.e,UE,Q(fix(w.Ueff,MH.dig(w.Umax,2)))+' V']);if(S.src!=='g')r.push([C.b,'U',MH.giv(S.U,1)+' V']);if(!ac)r.push([C.T,'T','—'],[C.T,'f','—']);
  st.set(r);st.el.style.gridTemplateColumns=r.length>4?'repeat(auto-fit,minmax(6.6rem,1fr))':'';
  tp.set({on:loop.on,end:false,frac:Math.min(1,S.t/span()),text:`t = ${fix(Math.min(S.t,span())*1e3,S.sh<5?1:0)} ms`});hide.textContent=S.hide?'أظهر القيم':'أخفِ القيم';keep.textContent=S.keep?'احذف المقارنة':'ثبّت للمقارنة'}
 boxes();if(api.calm){S.full=true;if(!S.t&&S.f)S.t=.25/S.f}else loop.start();const ro=new ResizeObserver(()=>scene(svg));ro.observe(svg);paint();return()=>ro.disconnect()}

// ---------- induction with a bar magnet: magnet 10 cm, coil 7 cm × 5 cm, one common scale ----------
const FAR=.15,FULL=.11,SPEED=[.1,.3];
const start=()=>({d:FAR,v:0,to:FAR,vmax:SPEED[0],fast:false,pol:1,N:400,rec:[],old:null,time:0,rest:9,peak:0,last:null,hide:false,on:{v:true,i:false,graph:false}});let I=start();
const volts=()=>induced(I.N,I.pol,I.d,I.v);
function bench(svg){const W=svg.clientWidth;if(!W)return;const wide=W>620,fz=parseFloat(getComputedStyle(document.documentElement).fontSize)/16,k=wide?2.5:Math.min(2,(W-16)/247),H=wide?340:Math.round(24*fz+50*k+150+130);if(svg.dataset.h!=H){svg.dataset.h=H;svg.style.height=H+'px'}
 const mm=k*1e3,R=G.R*mm,h=G.h*mm,cx=W-(wide?134:10)-h-(wide?-h:0),cy=(wide?28:24*fz)+R,mx=cx-I.d*mm,l=G.l*mm,t=14*k,u=volts(),A=Math.max(-62,Math.min(62,u/FULL*60))*Math.PI/180,Q=v=>S2(v),r=I.pol>0,[bk,fr]=helix(cx-h,cx+h,cy,R,I.N);svg.dataset.k=mm;svg.dataset.cx=cx;
 const bw=wide?246:Math.min(230,W-20),bh=wide?146:118,by=cy+R+(wide?26:24),bx=wide?cx-bw/2:W-10-bw,px=bx+bw/2,py=by+bh-20,L=bh-46,xa=cx-h,xb=cx+h;let tk='';
 for(let j=-6;j<=6;j++){const q=j*10*Math.PI/180,z=j%3?L-9:L-15;tk+=`M${px+z*Math.sin(q)} ${py-z*Math.cos(q)}L${px+L*Math.sin(q)} ${py-L*Math.cos(q)}`}
 const mag=(x,col,n)=>`<path d="M${x} ${cy-t}h${l}v${2*t}h${-l}z" fill="${col}"/>`;
 let s=`<rect width="${W}" height="${H}" fill="var(--paper)"/>${bk}<g ${PEN}>${mag(mx-l,r?'var(--pen)':'var(--red)')}${mag(mx,r?'var(--red)':'var(--pen)')}</g><g text-anchor="middle" style="font-weight:600;font-size:${wide?1.25:1}rem"><text x="${mx-l*.6}" y="${cy+6}" style="fill:var(--btnt)">${r?'S':'N'}</text><text x="${mx+l*.6}" y="${cy+6}" style="fill:var(--btnt)">${r?'N':'S'}</text></g>${fr}<path d="M${xa} ${cy+R}V${by}M${xb} ${cy+R}V${by}" ${PEN}/><text x="${cx}" y="${cy-R-8}" text-anchor="middle">وشيعة</text>`;
 s+=`<rect x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="12" fill="var(--sky)" stroke="var(--ink)" stroke-width="2.6"/><path d="M${px-bw*.43} ${py+4}V${by+12}H${px+bw*.43}V${py+4}z" fill="var(--paper)" stroke="var(--ink)" stroke-width="1.6"/><path d="${tk}" stroke="var(--ink)" stroke-width="2" fill="none"/><path d="M${px} ${py}L${px+(L-6)*Math.sin(A)} ${py-(L-6)*Math.cos(A)}" stroke="var(--red)" stroke-width="4" stroke-linecap="round"/><circle cx="${px}" cy="${py}" r="7" fill="var(--ink)"/><text x="${px}" y="${by+27*Math.min(fz,1.1)}" text-anchor="middle" style="font-weight:600">0</text><text x="${px-bw*.4+6}" y="${py-2}" style="font-weight:600">G</text>`;
 if(I.on.i&&Math.abs(u)>.0015){const q=u>0?1:-1,y=(cy+R+by)/2,a=(x,d)=>`<path d="M${x} ${y+8*d}l-8 ${-15*d}h16z" fill="${C.i}"/>`;s+=a(xa,q)+a(xb,-q)+MH.tag(xa-20,y+6,'i',C.i)+(xb+26<W?MH.tag(xb+18,y+6,'i',C.i):'')}
 if(I.on.v&&Math.abs(I.v)>.02){const n=-I.v/SPEED[1]*(wide?120:60),y=cy-t-(wide?14:9),x=n>0?mx-l:mx;s+=MH.arrow(x,y,x+n,y,{color:C.u,width:4})+MH.vname(n>0?x+2:x+n,y-(wide?14:9),'v',C.u)}
 else if(I.v===0&&I.rest>=.4&&I.d>.1)s+=`<text x="${mx}" y="${cy+t+24*fz}" text-anchor="middle" style="fill:var(--soft)">اسحبه بيدك</text>`;
 // state in words, or the curve
 const still=Math.abs(I.v)<.004,side=(I.v<0)===r?'يمين':'يسار',word=still?'ساكن: '+S2('0'):`${I.v<0?'يدخل':'يخرج'}: ${S2(Math.abs(u)<.0015?'0':side)}`,gx=wide?52:44,gw=(wide?bx-26:W-10)-gx,gt=wide?cy+R+26:by+bh+30*fz,gb=H-12;
 if(!I.on.graph){const wx=wide?bx/2:W/2,wy=wide?by+bh/2-10:by+bh+48,dir=Math.abs(u)<.0015;s+=`<g class="word" text-anchor="middle"><text class="word" x="${wx}" y="${wy}">المغناطيس ${still?'ساكن':I.v<0?'يدخل':'يخرج'}</text><text class="word" x="${wx}" y="${wy+38*fz}" style="fill:${dir?'var(--ink)':C.i}">الإبرة ${I.hide?'؟':dir?'على الصفر':'نحو ال'+side}</text></g>`}
 else{const X=z=>gx+gw*z/4,Y=v=>(gt+gb)/2-v/120*(gb-gt)/2,o=Math.max(0,I.time-4),pt=a=>a.length?'M'+a.filter(p=>p[0]>=(a===I.old?0:o)&&p[0]-(a===I.old?0:o)<=4).map(p=>X(p[0]-(a===I.old?0:o)).toFixed(1)+' '+Math.max(gt,Math.min(gb,Y(p[1]))).toFixed(1)).join('L'):'';let g='';for(let j=0;j<=8;j++)g+=`M${X(j/2)} ${gt}V${gb}`;for(let v=-120;v<=120;v+=40)g+=`M${gx} ${Y(v)}H${gx+gw}`;
  s+=`<path d="${g}" stroke="var(--g1)"/><path d="M${gx} ${gt-6}V${gb}M${gx} ${Y(0)}H${gx+gw}" stroke="var(--ink)" stroke-width="2"/>${[-80,0,80].map(v=>`<text x="${gx-7}" y="${Y(v)+5}" text-anchor="end">${fix(v,0)}</text>`).join('')}<text x="${gx+8}" y="${gt-1}" style="font-weight:600">u (mV)</text><text x="${gx+gw}" y="${gb-5}" text-anchor="end" style="font-weight:600">t (s)</text>`;
  if(I.old)s+=`<path d="${pt(I.old)}" fill="none" stroke="var(--soft)" stroke-width="2.6" stroke-dasharray="3 6"/>`;if(I.rec.length>1)s+=`<path d="${pt(I.rec)}" fill="none" stroke="${C.u}" stroke-width="3.4" stroke-linejoin="round"/>`;
  s+=MH.tag(gx+gw/2,gt+1,word,'var(--ink)')}
 svg.innerHTML=s}
const S2=v=>I.hide?'؟':v;

function induct(el,api){const{ctl:c,main:a}=MH.bench(el);
 const svg=MH.node(a,'<svg class="scene grab" style="height:340px" role="img" aria-label="قضيب مغناطيسي أمام وشيعة موصولة بغلفانومتر"></svg>');
 const lim=x=>Math.max(0,Math.min(FAR,x)),at=e=>(svg.dataset.cx-(e.clientX-svg.getBoundingClientRect().left))/svg.dataset.k;let grab=null;
 svg.onpointerdown=e=>{const x=at(e);if(Math.abs(x-I.d)>.06||e.clientY-svg.getBoundingClientRect().top>svg.clientHeight/2)return;svg.setPointerCapture(e.pointerId);grab=I.d-x};svg.onpointermove=e=>{if(grab!==null&&e.buttons)move(lim(at(e)+grab),SPEED[1])};svg.onpointerup=svg.onpointercancel=()=>{grab=null};
 const pr=MH.node(a,'<div class="row"></div>'),push=()=>I.fast?SPEED[1]:SPEED[0],bi=MH.button(pr,{label:'أدخل المغناطيس',main:1,on:()=>move(0,push())}),bo=MH.button(pr,{label:'أخرج المغناطيس',main:1,on:()=>move(FAR,push())});
 MH.button(pr,{label:'من جديد',on(){loop.stop();Object.assign(I,{d:FAR,to:FAR,v:0,rec:[],old:null,time:0,rest:9,peak:0,last:null});paint()}});
 const st=MH.strip(a),law=MH.laws(a,['مغناطيس يتحرك ← يظهر توتر وتيار','مغناطيس ساكن ← لا توتر ولا تيار','حركة أسرع أو لفات أكثر ← توتر أكبر','تغيير القطب أو جهة الحركة ← ينعكس التيار'].map(t=>['var(--ink)',t]));law.classList.add('say');law.setAttribute('aria-label','الخلاصة');
 const hide=MH.button(MH.tools(a),{label:'',on(){I.hide=!I.hide;paint()}});
 MH.line(c,'سرعة الحركة');MH.seg(c,{label:'سرعة الحركة',value:I.fast,options:[{v:false,label:'حركة بطيئة'},{v:true,label:'حركة سريعة'}],on:v=>{I.fast=v}});
 MH.line(c,'القطب المقابل للوشيعة');const pole=MH.seg(c,{label:'القطب المقابل للوشيعة',value:I.pol,options:[{v:1,label:'شمالي '+m('N')},{v:-1,label:'جنوبي '+m('S')}],on:v=>flip(v)});
 MH.button(c,{label:'اقلب المغناطيس',on:()=>{flip(-I.pol);pole.set(I.pol)}});
 const fn=MH.exactField(c,{label:'عدد لفات الوشيعة',sym:'N',unit:'',min:100,max:500,step:100,dec:0,lo:50,value:I.N,color:C.cu,on:v=>{I.N=Math.round(v);if(I.N!==v)fn.set(I.N);paint()}});
 MH.show(c,[['v','شعاع السرعة',C.u],['i','جهة التيار',C.i],['graph','المنحنى',C.u]],I.on,()=>paint());
 MH.button(c,{label:'القيم الأصلية',on(){I=start();api.refresh()}});
 // turning the magnet round is done far from the coil, so that it induces nothing here
 function flip(p){loop.stop();Object.assign(I,{pol:p,d:FAR,to:FAR,v:0,rest:9});paint()}
 function move(to,vmax){if(Math.abs(to-I.d)<1e-4&&!I.v)return;if(I.rest>.3){if(I.rec.length){I.old=I.rec;I.last=I.peak}I.rec=[];I.time=I.peak=0}I.rest=0;I.to=to;I.vmax=vmax;loop.start()}
 // the magnet follows the hand like a damped spring with a limited speed; fixed step 1/600 s
 let left=0;const loop=api.loop(dt=>{left+=dt;const h=1/600;while(left>=h){left-=h;I.v+=(400*(I.to-I.d)-40*I.v)*h;I.v=Math.max(-I.vmax,Math.min(I.vmax,I.v));I.d+=I.v*h;I.time+=h;I.peak=Math.max(I.peak,Math.abs(volts()))}
  const still=Math.abs(I.v)<.001&&Math.abs(I.to-I.d)<2e-4;if(still){I.v=0;I.d=I.to;I.rest+=dt}else I.rest=0;I.rec.push([I.time,volts()*1e3]);if(I.rec.length>1200)I.rec.shift();paint();return I.rest<.4});
 function paint(){bench(svg);st.set([[C.u,'v',fix(Math.abs(I.v),2)+' m/s'],[C.u,'u',S2(fix(volts()*1e3,0))+' mV'],[C.u,'<span dir="rtl">أكبر u</span>',S2(fix(I.peak*1e3,0))+' mV'],['var(--soft)','<span dir="rtl">سابقا</span>',I.last===null?'—':S2(fix(I.last*1e3,0))+' mV']]);
  bi.disabled=I.to===0;bo.disabled=I.to===FAR;hide.textContent=I.hide?'أظهر القيم':'أخفِ القيم'}
 const ro=new ResizeObserver(()=>bench(svg));ro.observe(svg);paint();if(I.rest<.4||I.v)loop.start();return()=>ro.disconnect()}

// ---------- equations ----------
function eqs(el){const R='√<span style="border-top:1.5px solid">2</span>',c=(k,s)=>`<span style="color:${k}">${s}</span>`;
 MH.equations(el,[{title:'الدور والتواتر',eq:c(C.T,`f = ${frac('1','T')}`),note:`الدور ${m('T')} بالثانية ${m('(s)')}، والتواتر ${m('f')} بالهرتز ${m('(Hz)')}. هنا يعطي المغناطيس دورا كاملا في كل دورة.`},
 {title:'القراءة على راسم الاهتزاز المهبطي',eq:c(C.u,`${UM} = n × ${SV}`)+'<br>'+c(C.T,`T = n′ × ${SH}`),note:`${m('n')}: عدد التدريجات العمودية من المحور إلى القمة. ${m('n′')}: عدد التدريجات الأفقية لدور كامل.`},
 {title:'التوتر المنتج (الفعال)',eq:c(C.e,`${UE} = ${frac(`<span style="display:block;padding-bottom:6px">${UM}</span>`,R)}`),note:`يقيسه الفولطمتر على وضع التوتر المتناوب ${m('(~)')}.`},
 {title:'توتر المأخذ في الجزائر',eq:c(C.e,`${UE} = 220 V`)+'<br>'+c(C.T,'f = 50 Hz'),note:`إذن ${m(`${UM} ≈ 311 V`)} و ${m('T = 0,02 s')}.`}]);
 MH.node(el,`<div class="safe"><h3 class="no">الأمن الكهربائي</h3><p>توتر المأخذ ${m('220 V')} قاتل. لا تلمس المأخذ، ولا توصل به وشيعة أو راسم الاهتزاز. في القسم نستعمل توترا ضعيفا فقط.</p></div>`);
 MH.node(el,`<p class="soft" style="margin-top:14px">في هذا المحاكي: كل لفة مرسومة تمثل نحو ${m('50')} لفة، ولا نرسم أكثر من ${m('12')} لفة. نهمل مقاومة الوشيعة. مساحة اللفة في المنوبة ${m('19,9 cm<sup>2</sup>')}.</p>`)}

MH.add({id:'ac',title:'المنوبة والتوتر المتناوب',physics:{AREA,G,amp,volt,wave,link,dlink,induced},pages:[{id:'lab',label:'التجربة',render:lab},{id:'induct',label:'التحريض',render:induct},{id:'eq',label:'المعادلات',render:eqs}]});
