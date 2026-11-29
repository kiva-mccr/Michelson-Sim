
const LN2=Math.log(2),KW=2*Math.sqrt(LN2),LMIN=380,LMAX=800,SMIN=1000/LMAX,SMAX=1000/LMIN,AMM=5;
const $=id=>document.getElementById(id);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const MX=[[3.2406,-1.5372,-0.4986],[-0.9689,1.8758,0.0415],[0.0557,-0.2040,1.0570]];
/* MS-27, the shown colour keeps the light's luminance: a colour with a negative linear channel gets just enough white (equal
   linear RGB) to clear it, which keeps its dominant wavelength, then is scaled back to its true Y (adding white alone showed
   420 nm 6.7× and 500 nm 2.9× too bright). Y ≤ 0 is black. LUM is the Y row of MX⁻¹, LS the luminance of linear white. */
const cross=(p,q)=>[p[1]*q[2]-p[2]*q[1],p[2]*q[0]-p[0]*q[2],p[0]*q[1]-p[1]*q[0]];
/* MX⁻¹ has columns b×c, c×a, a×b over det, for the rows a, b, c of MX; its Y row is their y components */
const LUM=(()=>{const[a,b,c]=MX,bc=cross(b,c),ca=cross(c,a),ab=cross(a,b),det=a[0]*bc[0]+a[1]*bc[1]+a[2]*bc[2];return[bc[1],ca[1],ab[1]].map(v=>v/det)})(),LS=LUM[0]+LUM[1]+LUM[2];
/* showLin(X, Y, Z, white): the linear sRGB shown for a colour, in the shared SHOW array (the one implementation for the plots,
   the CPU ring and the export; the GLSL and WGSL tone() follow it line for line). With white, a colour past the display's white
   keeps its luminance and blends toward the grey of that luminance until its largest channel is 1 (white once Y alone
   exceeds it), so an overexposed colour fades to white instead of clipping to another hue. */
const SHOW=new Float64Array(3);
function showLin(X,Y,Z,white){let r=MX[0][0]*X+MX[0][1]*Y+MX[0][2]*Z,g=MX[1][0]*X+MX[1][1]*Y+MX[1][2]*Z,b=MX[2][0]*X+MX[2][1]*Y+MX[2][2]*Z;
  const m=Math.min(r,g,b,0);if(m<0){const f=Y>0?Y/(Y-m*LS):0;r=(r-m)*f;g=(g-m)*f;b=(b-m)*f}
  const mx=Math.max(r,g,b);if(white&&mx>1){const G=Y/LS;if(G>=1)r=g=b=1;else{const k=(1-G)/(mx-G);r=G+(r-G)*k;g=G+(g-G)*k;b=G+(b-G)*k}}
  SHOW[0]=r;SHOW[1]=g;SHOW[2]=b;return SHOW}
const inGamut=x=>[...showLin(x[0],x[1],x[2],false)];
const gam=v=>{v=clamp(v,0,1);return v<=0.0031308?12.92*v:1.055*Math.pow(v,1/2.4)-0.055};
const hex=c=>'#'+c.map(v=>Math.round(255*gam(v)).toString(16).padStart(2,'0')).join('');
function cmf(l){if(!(l>=390&&l<=830))return null;const t=l-390,i=Math.min(439,Math.floor(t)),f=t-i;return[0,1,2].map(k=>CMF[3*i+k]*(1-f)+CMF[3*(i+1)+k]*f)}
/* Brightness (MS-27, revised MS-28): "Eye" shows each wavelength as the eye sees it, cmf(λ): it fades to black at both ends as
   the eye's sensitivity falls, and light outside 390–830 nm (or at σ ≤ 0) carries power but no colour. "Equal power" (EQB, Kiva)
   shows equal powers equally strong: a wavelength's XYZ divided by the largest channel of its own shown colour, faded toward the
   grey GREY (linear 0.25, D65 chromaticity) as the eye stops seeing it, by vis(ȳ): 1 where ȳ ≥ 1e-2 (411–688 nm), 0 where ȳ ≤ ȳ(390)
   (≤ 390 nm, ≥ 730 nm), smooth in log ȳ between. So the UV and IR sides behave alike and the change is gradual. A weighting
   applied before mixing, so mixtures and fringes stay exact for the weighted spectrum. */
const GREY=[0.95047*0.25,0.25,1.08883*0.25],ZERO3=[0,0,0];let EQB=false;
const colKey=()=>EQB?1:0;  /* in the cache keys of everything drawn with visXYZ or barHex */
const YLO=Math.log(CMF[1]),YHI=Math.log(1e-2);
const vis=y=>{const t=y>0?clamp((Math.log(y)-YLO)/(YHI-YLO),0,1):0;return t*t*(3-2*t)};
/* the equal-power colour of one wavelength (also the hue of markers and the interferogram trace, below) */
const eqXYZ=l=>{if(!(l>0))return ZERO3;const x=cmf(l),v=x?vis(x[1]):0;if(!v)return GREY;
  const c=showLin(x[0],x[1],x[2],false),m=Math.max(c[0],c[1],c[2]);return x.map((u,k)=>v*u/m+(1-v)*GREY[k])};
const visXYZ=l=>EQB?eqXYZ(l):cmf(l)||ZERO3;
/* a line marker: its equal-power colour, so a hue at full brightness that fades to the mid grey of GREY (#898989) as the eye
   sees less of it; the interferogram trace mixes the same colours by power (hueAt in plots-range.js) */
const markHex=l=>hex(inGamut(eqXYZ(l)));
/* the wavelength bar: Eye, an equal-energy spectrum at its true relative luminance (Kiva chose option A, MS-27), scaled so the
   brightest channel anywhere on the bar is 1; Equal power, each wavelength's equal-power colour */
let BARMAX=0;for(let l=390;l<=830;l++){const x=cmf(l);BARMAX=Math.max(BARMAX,...inGamut(x))}
const barHex=l=>{const x=visXYZ(l),m=EQB?1:BARMAX;return hex(inGamut(x).map(v=>v/m))};

const presets={
  hene:[{s:1000/632.8,a:0.85,f:0}],
  na:[{s:1000/588.995,a:0.9,f:0},{s:1000/589.592,a:0.6,f:0}],
  led:[{s:1000/450,a:1.0,f:20*1000/450**2},{s:1000/555,a:0.58,f:100*1000/555**2},{s:1000/610,a:0.25,f:90*1000/610**2}],
  two:[{s:1.55,a:0.8,f:0.06},{s:1.85,a:0.6,f:0.06}]
};
let comps=[{s:1000/632.8,a:0.6,f:0,on:true},{s:1000/540,a:0.8,f:0.06,on:true}],sel=-1,drag=null;
/* the saved state (save() below), read once */
const STORE='mich-sim-v2',SAVED=(()=>{try{return JSON.parse(localStorage.getItem(STORE)||'null')}catch(e){return null}})();
try{const v=SAVED;
  if(v&&Array.isArray(v.c)){comps=v.c;$('d').value=v.d;if(v.fov)$('fov').value=v.fov;if(v.tx!=null){$('tx').value=v.tx;$('ty').value=v.ty}if(v.ra===false)$('rAuto').checked=false;if(v.env===false)$('envOn').checked=false}}catch(e){}
comps.forEach(c=>{if(c.on===undefined)c.on=true});
const save=()=>{try{localStorage.setItem(STORE,JSON.stringify({c:comps,d:$('d').value,fov:$('fov').value,tx:$('tx').value,ty:$('ty').value,ra:$('rAuto').checked,rm:Rman,env:$('envOn').checked,swt:SWT,em:EXMODE,eqb:EQB}))}catch(e){}};
/* Reading computed styles or box sizes after a DOM write forces the browser to recompute style or layout, and the draw loop
   alternates reads and writes. So theme colours and plot box sizes are read once and cached: colours until the theme changes
   (CSSC, cleared in ui-loop.js), sizes until a ResizeObserver or window resize reports a change (SZC). Same values, read once. */
const CSSC=new Map(),SZC=new Map();
const css=n=>{let v=CSSC.get(n);if(v===undefined){v=getComputedStyle(document.documentElement).getPropertyValue(n).trim();CSSC.set(n,v)}return v};
/* device pixels per CSS pixel for the plot canvases; an export sets XDPR to its scale for one synchronous redraw */
let XDPR=0;const DPR=()=>XDPR||window.devicePixelRatio||1;
const box=el=>{let v=SZC.get(el);if(!v){v=[el.clientWidth,el.clientHeight];if(v[0])SZC.set(el,v)}return v};
const F=(x,n=3)=>{if(!isFinite(x))return'\\infty';if(x===0)return'0';return String(Number(x.toPrecision(n)))};
const wOf=c=>c.f/KW;
/* Heights are what you see: a Gaussian's height a_n is its peak spectral density, so its power is the area under its curve,
   I_n = a_n·√π·w_n. A line's height a_n is drawn as if spread over the narrowest Gaussian the editor allows
   (FWHM 0.008 µm⁻¹, where dragging snaps back to a line), I_n = a_n·√π·w_0, so the power is continuous when a line widens into a Gaussian. */
const F0=0.008,W0=F0/KW,P=c=>c.a*Math.sqrt(Math.PI)*(c.f?wOf(c):W0);
const act=()=>comps.filter(c=>c.on);
const Itot=cs=>cs.reduce((t,c)=>t+P(c),0);  /* total power I_tot */
const D0=()=>2*(+$('d').value);
let Rauto=50,Rman=91;  /* interferogram half-range (µm): automatic, or manual once the user zooms */
const RANGE=()=>$('rAuto').checked?Rauto:Rman;
let SWT=8;  /* sweep: seconds for one pass from −range to +range (MS-14), 0.5–600 s */
const SWTset=t=>{if(t>0)SWT=clamp(t,0.5,600)};
if(SAVED){if(SAVED.rm)Rman=SAVED.rm;if(SAVED.swt)SWTset(+SAVED.swt);EQB=!!SAVED.eqb}
const col=c=>markHex(1000/c.s);
function gamma(d,cs=act()){let re=0,im=0,A=0;for(const c of cs){const w=wOf(c),pc=P(c),e=w?pc*Math.exp(-((Math.PI*w*d)**2)):pc,p=2*Math.PI*c.s*d;re+=e*Math.cos(p);im+=e*Math.sin(p);A+=pc}  /* a line (w = 0) has e^0 = 1 exactly */
  return A?[re/A,im/A]:[0,0]}
/* gamma for many OPDs of one spectrum (the range plots): the per-component constants are taken out of the loop and no array is
   allocated. Each term is the same expression as in gamma(), in the same order (Math.PI*w*d = (Math.PI*w)*d and
   2*Math.PI*c.s*d = (2*Math.PI*c.s)*d), so re() and mag() equal gamma()[0] and |gamma()| bit for bit. re() skips the sines. */
function gammaOf(cs){const n=cs.length,W=new Float64Array(n),PC=new Float64Array(n),PW=new Float64Array(n),TS=new Float64Array(n);let A=0;
  cs.forEach((c,i)=>{W[i]=wOf(c);PC[i]=P(c);PW[i]=Math.PI*W[i];TS[i]=2*Math.PI*c.s;A+=PC[i]});
  const e=(i,d)=>W[i]?PC[i]*Math.exp(-((PW[i]*d)**2)):PC[i];
  return{re(d){if(!A)return 0;let re=0;for(let i=0;i<n;i++)re+=e(i,d)*Math.cos(TS[i]*d);return re/A},
    mag(d){if(!A)return 0;let re=0,im=0;for(let i=0;i<n;i++){const ei=e(i,d),p=TS[i]*d;re+=ei*Math.cos(p);im+=ei*Math.sin(p)}return Math.hypot(re/A,im/A)}}}
const shape=(c,s)=>c.f?c.a*Math.exp(-4*LN2*(s-c.s)**2/(c.f*c.f)):0;
const dens=(c,s)=>c.f?c.a*Math.exp(-(((s-c.s)/wOf(c))**2)):0;
/* combined continuous spectrum: the sum of the Gaussian outlines exactly as drawn (no rescaling) */
function trueShape(){const g=act().filter(c=>c.f);if(!g.length)return null;return s=>g.reduce((t,c)=>t+shape(c,s),0)}
/* vertical scale of the spectrum plots: 0–1, extended (in steps of 0.25, just above the combined peak) only when overlapping components add more than 5% above 1; frozen while dragging */
let YM=1;function calcYM(){if(drag)return YM;const ts=trueShape();let m=Math.max(1,...act().map(c=>c.a));
  if(ts)for(let i=0;i<=1400;i++)m=Math.max(m,ts(1000/(LMIN+(LMAX-LMIN)*i/1400)));return YM=m>1.05?Math.ceil(m*1.04/0.25)*0.25:1}
/* sub-bands: each Gaussian is split into K narrower Gaussians (width = their spacing; 15 ≤ K ≤ 241, see below) so colour mixing across its band is physical.
   Giving each sub-band its own coherence envelope keeps the sum equal to the analytic Gaussian (error < 1e-4) at every OPD;
   bare delta-function sub-lines would falsely "revive" interference at delta ~ 1/spacing. */
const SPAN=2.8;let slKey='',slVal=null;
function sublines(){const key=JSON.stringify([EQB,act().map(c=>[c.s,c.a,c.f])]);if(key===slKey)return slVal;slKey=key;return slVal=splitBands(act())}
/* the sub-bands of any component list (the startup speed test uses a fixed one) */
function splitBands(cs){const out=[];let gi=0;for(const c of cs){gi++;if(!c.f){out.push({s:c.s,p:P(c),w:0,g:gi,pka:0});continue}
  /* sub-band count: at least 15, and fine enough that each sub-band is ≤ 0.012 µm⁻¹ wide (≈ 3.5 nm at 550 nm), max 241; spans ±2.8w */
  const w=wOf(c),K=clamp(Math.ceil(2*SPAN*w/0.012)+1,15,241),dx=2*SPAN/(K-1),wc=Math.sqrt(1-dx*dx),pka=(Math.PI*w)**2;let ws=[],t=0;
  for(let k=0;k<K;k++){const x=-SPAN+dx*k,g=Math.exp(-((x/wc)**2));ws.push([c.s+x*w,g]);t+=g}
  for(const[s,g]of ws)out.push({s,p:P(c)*g/t,w:dx*w,g:gi,pka})}
  for(const o of out){o.X=bandXYZ(o.s,o.w);o.ka=(Math.PI*o.w)**2;o.kb=2*Math.PI*o.s}return out}
/* XYZ of one sub-band: its own Gaussian shape integrated against the CVRL functions (Simpson, 41 points over ±3.5 w_s) */
function bandXYZ(s,ws,f=visXYZ){if(!ws)return f(1000/s);const n=40,a=s-3.5*ws,h=7*ws/n,X=[0,0,0];let tw=0;
  for(let i=0;i<=n;i++){const sg=a+i*h,wt=(i===0||i===n?1:(i%2?4:2))*Math.exp(-(((sg-s)/ws)**2)),x=f(1000/sg);X[0]+=wt*x[0];X[1]+=wt*x[1];X[2]+=wt*x[2];tw+=wt}return X.map(v=>v/tw)}

