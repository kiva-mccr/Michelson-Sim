/* ---------- ring colour and exposure (MS-27) ---------- */
/* The ring's pixels are XYZ (Σ ½·P·(1+fringe)·X̄ over the sub-bands), shown through showLin (physics.js) after one gain per
   pattern, the exposure. Two modes (Kiva): 'auto' exposes to the brightest point inside the field of view, 'peak' to the
   brightest the pattern can be, the zero-OPD bright fringe (the interferogram's peak). Either way the brightest point's
   largest linear channel is 1, so relative luminances inside a pattern are true. */
let EXMODE=SAVED&&SAVED.em==='peak'?'peak':'auto';
const chanMax=(X,Y,Z)=>{const c=showLin(X,Y,Z,false);return Math.max(c[0],c[1],c[2])};
/* the OPDs inside the view: δ(u, v) is continuous on the unit disc, so its values fill [lo, hi]; found on a 65² grid plus 256 rim points */
function viewOPD(M){let lo=Infinity,hi=-Infinity;const t=o=>{if(o<lo)lo=o;if(o>hi)hi=o};
  for(let j=0;j<=64;j++)for(let i=0;i<=64;i++){const u=-1+i/32,v=-1+j/32;if(u*u+v*v<=1)t(M.opd(u,v))}
  for(let k=0;k<256;k++){const a=2*Math.PI*k/256;t(M.opd(Math.cos(a),Math.sin(a)))}return[lo,hi]}
/* the brightest colour over [lo, hi] (largest shown linear channel of the exact XYZ, no footprint): sampled 24 times per
   period of the finest fringe (at most 50 000 samples), then refined by golden-section search around the best sample */
function brightest(pr,smax,lo,hi){const at=d=>{const v=pixVal(d,0,0,0,0,0,0,pr,false);return chanMax(v[0],v[1],v[2])};
  const n=Math.max(1,Math.min(50000,Math.ceil((hi-lo)*smax*24))),h=(hi-lo)/n;let bi=0,bv=-1;
  for(let k=0;k<=n;k++){const v=at(lo+h*k);if(v>bv){bv=v;bi=k}}
  if(h>0){let a=Math.max(lo,lo+h*(bi-1)),b=Math.min(hi,lo+h*(bi+1));const r=(Math.sqrt(5)-1)/2;
    for(let i=0;i<40;i++){const c=b-r*(b-a),d=a+r*(b-a);if(at(c)>at(d))b=d;else a=c}bv=Math.max(bv,at((a+b)/2))}
  return bv}
let expKey='',expVal=1;
function ringGain(SL,M=ringModel()){const key=JSON.stringify([slKey,EXMODE,M.d,M.T,M.kx,M.ky]);if(key===expKey&&SL===slVal)return expVal;
  let m;if(EXMODE==='peak'){let X=0,Y=0,Z=0;for(const o of SL){X+=o.p*o.X[0];Y+=o.p*o.X[1];Z+=o.p*o.X[2]}m=chanMax(X,Y,Z)}
  else{const[lo,hi]=viewOPD(M);m=brightest(prepSL(SL),Math.max(...SL.map(o=>o.s)),lo,hi)}
  expKey=key;return expVal=m>1e-30?1/m:1}
/* one ring pixel's colour (the CPU paths and the export): the exposure, showLin, then gamma-encoded */
function xyzRGB(D,o,X,Y,Z,gain){const c=showLin(X*gain,Y*gain,Z*gain,true);D[o]=enc(c[0]);D[o+1]=enc(c[1]);D[o+2]=enc(c[2]);D[o+3]=255}
