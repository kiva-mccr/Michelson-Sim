/* ---------- colour checks (MS-27), run by verify() after the Ring pixels row ---------- */
/* CVRL lin2012xyz2e_1_7sf at four wavelengths, typed from the file (7 significant figures), against the embedded 4-figure table */
const CVRL7={450:[0.3224637,0.06472352,1.848545],555:[0.5280233,0.9994608,0.002327186],600:[1.151033,0.6918553,3.549661e-05],700:[0.01096778,0.004195941,0]};
const RPTS=[[0.5,0.5],[0.503,0.497],[0.508,0.512],[0.75,0.5],[0.675,0.325],[0.15,0.3],[0.972,0.475],[0.6,0.95]];  /* check pixels, all inside the circle */
/* the shown pixels of the ring as 8-bit RGBA, read from the canvas on screen (WebGPU: its XYZ readback toned here, since a
   WebGPU canvas can't be read back reliably) */
async function ringShown(N){if(RB.active==='webgpu'){const a=await gpuRead(RB.gpu),D=new Uint8ClampedArray(N*N*4);for(let k=0;k<N*N;k++)xyzRGB(D,4*k,a[4*k],a[4*k+1],a[4*k+2],ringGain(sublines()));return D}
  const cv=RB.active==='webgl2'?$('ringGL'):ring;if(cv===ring)return rctx.getImageData(0,0,N,N).data;
  const c=document.createElement('canvas');c.width=c.height=N;const g=c.getContext('2d');g.drawImage(cv,0,0);return g.getImageData(0,0,N,N).data}
const decode=e=>{e/=255;return e<=0.04045?e/12.92:((e+0.055)/1.055)**2.4};
/* the shown colour worked out independently of showLin, in XYZ: add the XYZ of linear white W = MX⁻¹(1, 1, 1) (Cramer's rule)
   in just the amount that clears the most negative channel, rescale to the true Y, and past white blend toward the grey of
   that Y; then to linear sRGB */
const solve3=(A,b)=>{const det=m=>m[0][0]*(m[1][1]*m[2][2]-m[1][2]*m[2][1])-m[0][1]*(m[1][0]*m[2][2]-m[1][2]*m[2][0])+m[0][2]*(m[1][0]*m[2][1]-m[1][1]*m[2][0]),D=det(A);
  return[0,1,2].map(c=>det(A.map((r,i)=>r.map((v,j)=>j===c?b[i]:v)))/D)};
const lin3=x=>MX.map(r=>r[0]*x[0]+r[1]*x[1]+r[2]*x[2]);
function showRef(x){const W=solve3(MX,[1,1,1]),Y=x[1],m=Math.min(0,...lin3(x));let y=x;
  if(m<0){const s=Y>0?Y/(Y-m*W[1]):0;y=x.map((v,k)=>s*(v-m*W[k]))}  /* in gamut, at luminance Y */
  const c=lin3(y),mx=Math.max(...c);if(!(mx>1))return c;const g=Y/W[1];if(g>=1)return[1,1,1];
  const k=(1-g)/(mx-g);return lin3(y.map((v,i)=>g*W[i]+(v-g*W[i])*k))}
async function colourChecks(row,M,cs,SL){
  /* table: spot values, and the CIE 2006 normalisation (∫x̄ = ∫ȳ = ∫z̄ for the equal-energy spectrum) */
  {let e=0;for(const l in CVRL7){const r=CVRL7[l],t=CMF.slice(3*(l-390),3*(l-390)+3),m=Math.max(...r);for(let k=0;k<3;k++)e=Math.max(e,Math.abs(t[k]-r[k])/m)}
    const S=[0,0,0];for(let i=0;i<441;i++)for(let k=0;k<3;k++)S[k]+=CMF[3*i+k];e=Math.max(e,(Math.max(...S)-Math.min(...S))/S[1]);
    row('Colour table','embedded CVRL CIE 2006 2° table vs the 7-figure file at 450, 555, 600, 700 nm, and Σx̄ = Σȳ = Σz̄ (relative)',e,6e-4)}
  /* shown colour: each check pixel's 8-bit colour, decoded to linear sRGB, vs showLin of the exposure times the pixel's XYZ
     computed here in float64 (its exact footprint average, as the Ring pixels row checks for I) */
  {const N=ring.width,D=await ringShown(N),pr=prepSL(SL),g=ringGain(SL),s2=(PIXSD*2/N)**2,hN=N/2;let e=0;
    for(const[fi,fj]of RPTS){const i=Math.floor(fi*N),j=Math.floor(fj*N),p=gridPix(M,pr,s2,(i+0.5-hN)/hN,-(j+0.5-hN)/hN),c=showRef([g*p[0],g*p[1],g*p[2]]),o=4*(j*N+i);
      for(let k=0;k<3;k++)e=Math.max(e,Math.abs(decode(D[o+k])-c[k]))}
    row('Ring colours',`shown pixel colour (${beName(RB.active)}${RB.active==='webgpu'?', toned from its XYZ readback':''}) decoded to linear sRGB vs the exposure and luminance-keeping gamut map of its exact XYZ, worked out separately in XYZ, 8 pixels`,e,6e-3)}
  /* exposure: the brightest colour it found vs an independent search, 4× denser and without refinement (Auto), or the δ = 0
     colour from direct quadrature (Peak); either must put the brightest point's largest channel at 1 */
  {const g=ringGain(SL);let m;
    if(EXMODE==='peak'){const q=[0,1,2].map(k=>quadSpec(sg=>visXYZ(1000/sg)[k],0));m=chanMax(...q)}
    else{const[lo,hi]=viewOPD(M),smax=Math.max(...SL.map(o=>o.s)),n=Math.max(1,Math.min(200000,Math.ceil((hi-lo)*smax*96))),pr=prepSL(SL);m=0;
      for(let k=0;k<=n;k++){const v=pixVal(lo+(hi-lo)*k/n,0,0,0,0,0,0,pr,false);m=Math.max(m,chanMax(v[0],v[1],v[2]))}}
    row('Exposure',EXMODE==='peak'?'Peak: largest shown channel of the δ = 0 colour by quadrature, times the exposure, vs 1':'Auto: brightest shown channel in the view by a 4× denser search, times the exposure, vs 1',Math.abs(m*g-1),EXMODE==='peak'?1e-2:2e-3)}}
