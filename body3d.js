'use strict';
/* Cos 3D giratori amb WebGL pur (sense llibreries).
   Geometria: BodyParts3D, © The Database Center for Life Science, CC BY 4.0
   (https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html), simplificada per a mòbil. */
const B3D={data:null,loading:null};
async function b3dLoad(){
  if(B3D.data)return B3D.data;
  if(!B3D.loading)B3D.loading=(async()=>{
    const [meta,bin]=await Promise.all([fetch('body3d.json').then(r=>r.json()),fetch('body3d.bin').then(r=>r.arrayBuffer())]);
    let off=0;const mn=meta.min,mx=meta.max;const sc=[mx[0]-mn[0],mx[1]-mn[1],mx[2]-mn[2]];
    const H=sc[2];const cx=(mn[0]+mx[0])/2,cy=(mn[1]+mx[1])/2,cz=(mn[2]+mx[2])/2;
    meta.parts.forEach(p=>{
      const q=new Int16Array(bin,off,p.v*3);off+=p.v*6;if(off%4)off+=2;
      const big=p.v>65535;const ix=big?new Uint32Array(bin,off,p.i):new Uint16Array(bin,off,p.i);off+=p.i*(big?4:2);if(off%4)off+=2;
      // a coordenades GL: X=x, Y=z (amunt), Z=-y (davant cap a la càmera), normalitzat a alçada 2
      const pos=new Float32Array(p.v*3);
      for(let i=0;i<p.v;i++){const x=(q[i*3]+32768)/65535*sc[0]+mn[0],y=(q[i*3+1]+32768)/65535*sc[1]+mn[1],z=(q[i*3+2]+32768)/65535*sc[2]+mn[2];
        pos[i*3]=(x-cx)/H*2;pos[i*3+1]=(z-cz)/H*2;pos[i*3+2]=-(y-cy)/H*2}
      const nor=new Float32Array(p.v*3);
      for(let t=0;t<p.i;t+=3){const a=ix[t]*3,b=ix[t+1]*3,c=ix[t+2]*3;
        const ux=pos[b]-pos[a],uy=pos[b+1]-pos[a+1],uz=pos[b+2]-pos[a+2],vx=pos[c]-pos[a],vy=pos[c+1]-pos[a+1],vz=pos[c+2]-pos[a+2];
        const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;for(const k of [a,b,c]){nor[k]+=nx;nor[k+1]+=ny;nor[k+2]+=nz}}
      p.pos=pos;p.nor=nor;p.ix=big?ix:ix;p.big=big;let sy=0;for(let i=1;i<pos.length;i+=3)sy+=pos[i];p._my=sy/p.v;
    });
    B3D.data=meta;return meta})();
  return B3D.loading;
}
/* ---- variant del cos: sense crani (cap de maniquí) i noi/noia segons el sexe triat ---- */
function b3dNormals(pos,ix){const nor=new Float32Array(pos.length);
  for(let t=0;t<ix.length;t+=3){const a=ix[t]*3,b=ix[t+1]*3,c=ix[t+2]*3;
    const ux=pos[b]-pos[a],uy=pos[b+1]-pos[a+1],uz=pos[b+2]-pos[a+2],vx=pos[c]-pos[a],vy=pos[c+1]-pos[a+1],vz=pos[c+2]-pos[a+2];
    const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;for(const k of [a,b,c]){nor[k]+=nx;nor[k+1]+=ny;nor[k+2]+=nz}}
  return nor}
/* esfera deformada: f(x,y,z) de la direcció unitària → radi multiplicador */
function b3dBlob(c,r,f,nu=48,nv=32){const pos=[],ix=[];
  for(let j=0;j<=nv;j++){const th=j/nv*Math.PI;for(let i=0;i<=nu;i++){const ph=i/nu*2*Math.PI;
    const x=Math.sin(th)*Math.sin(ph),y=Math.cos(th),z=Math.sin(th)*Math.cos(ph);const k=f?f(x,y,z):1;
    pos.push(c[0]+x*r[0]*k,c[1]+y*r[1]*k,c[2]+z*r[2]*k)}}
  for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=j*(nu+1)+i,b=a+nu+1;ix.push(a,a+1,b,a+1,b+1,b)}
  // ordre de vèrtexs: normals cap a fora
  const P=new Float32Array(pos),I=new Uint16Array(ix);return {pos:P,ix:I,i:I.length,big:false,nor:b3dNormals(P,I)}}
const b3dG=(x,s)=>Math.exp(-(x*x)/(2*s*s));
function b3dVariant(D,sex){
  const key=sex==='f'?'f':'m';D.var=D.var||{};if(D.var[key])return D.var[key];
  const keep=D.parts.filter(p=>!(p.g===''&&p._my>0.795));
  // caixa del crani original → mida i lloc del cap
  let mn=[9,9,9],mx=[-9,-9,-9];D.parts.filter(p=>p.g===''&&p._my>0.795).forEach(p=>{for(let i=0;i<p.pos.length;i+=3)for(let k=0;k<3;k++){const v=p.pos[i+k];if(v<mn[k])mn[k]=v;if(v>mx[k])mx[k]=v}});
  if(mn[0]>mx[0]){mn=[-.087,.755,-.124];mx=[.087,1,.114]}
  const fem=key==='f';
  const hc=[0,(mn[1]+mx[1])/2+.005,(mn[2]+mx[2])/2-.004],hr=[(mx[0]-mn[0])/2*(fem?.95:1),(mx[1]-mn[1])/2*.98,(mx[2]-mn[2])/2*.96];
  const head=b3dBlob(hc,hr,(x,y,z)=>{let k=1;
    if(y<0){const t=Math.pow(-y,1.4);k*=1-.22*t*(1-Math.max(0,z)*.4)*(fem?1.15:1)}                 // mandíbula més estreta
    if(z<0)k*=1+.05*(-z)*(y>-.3?1:0);                                                                // clatell
    k+=.07*b3dG(x,.07)*b3dG(y+.1,.1)*Math.max(0,z)**6;                                             // nas
    k+=.04*b3dG(y-.2,.08)*Math.max(0,z)**3*(1-b3dG(x,.06)*.3);                                       // cella
    k-=.035*(b3dG(x-.36,.11)+b3dG(x+.36,.11))*b3dG(y-.08,.09)*Math.max(0,z)**2;                     // ulls
    k+=.04*b3dG(x,.12)*b3dG(y+.72,.12)*Math.max(0,z)**2;                                             // barbeta
    k+=.06*(b3dG(x-1,.12)+b3dG(x+1,.12))*b3dG(y,.18)*b3dG(z+.05,.25);                                // orelles
    return k});
  const extra=[{...head,g:'',n:'',skin:1}];
  if(fem){ // monyo
    extra.push({...b3dBlob([0,hc[1]+hr[1]*.3,hc[2]-hr[2]*.88],[hr[0]*.42,hr[1]*.32,hr[2]*.34],null,24,16),g:'',n:'',hair:1});
  }
  let parts=keep;
  if(fem){
    // malucs una mica més amples i cintura una mica més estreta (només tronc i cames, no els braços)
    const xf=(x,y)=>{const inner=1-Math.min(1,Math.max(0,(Math.abs(x)-.16)/.06));return 1+inner*(.07*b3dG(y+.06,.12)-.05*b3dG(y-.2,.07))};
    // pit: el pectoral s'infla suaument cap endavant (sense peces noves)
    const pec=keep.filter(p=>p.g==='chest');let a=[9,9,9],b=[-9,-9,-9];pec.forEach(p=>{for(let i=0;i<p.pos.length;i+=3)for(let k=0;k<3;k++){const v=p.pos[i+k];if(v<a[k])a[k]=v;if(v>b[k])b[k]=v}});
    const pw=(b[0]-a[0])/2,py=a[1]+(b[1]-a[1])*.3,pz=b[2]-.05;
    const bulge=(x,y,z)=>z<pz-.04?0:.042*(b3dG(x-pw*.5,pw*.22)+b3dG(x+pw*.5,pw*.22))*b3dG(y-py,pw*.24)*Math.min(1,Math.max(0,(z-(pz-.04))/.04));
    parts=keep.map(p=>{if(p.pos.length<3)return p;const pos=new Float32Array(p.pos);for(let i=0;i<pos.length;i+=3){const x=pos[i],y=pos[i+1],z=pos[i+2];pos[i]*=xf(x,y);pos[i+2]+=bulge(x,y,z);pos[i+1]-=bulge(x,y,z)*.35}return {...p,pos,nor:b3dNormals(pos,p.ix)}});
  }
  return D.var[key]=parts.concat(extra)}
function b3dSupported(){try{const c=document.createElement('canvas');return !!(c.getContext('webgl')||c.getContext('experimental-webgl'))}catch(e){return false}}
const b3dHex=c=>{if(!c)return[.5,.5,.5,1];if(c.startsWith('#')){const n=parseInt(c.slice(1),16);return[(n>>16&255)/255,(n>>8&255)/255,(n&255)/255,1]}
  const m=c.match(/rgba?\(([^)]+)\)/);if(m){const v=m[1].split(',').map(Number);return[v[0]/255,v[1]/255,v[2]/255,v[3]??1]}return[.5,.5,.5,1]};
function b3dVar(name,el){return getComputedStyle(el||document.documentElement).getPropertyValue(name).trim()}
/* opts: {fill:m=>css color|null, info:{m:text}, tip:element} */
async function body3dMount(wrap,opts){
  const cv=document.createElement('canvas');cv.className='b3d';wrap.prepend(cv);
  const gl=cv.getContext('webgl',{antialias:true,preserveDrawingBuffer:!!opts.preserve});if(!gl)throw new Error('no webgl');
  const D=await b3dLoad();
  const vs=`attribute vec3 p;attribute vec3 n;uniform mat4 M;uniform mat4 P;varying vec3 vn;varying vec3 vp;void main(){vec4 w=M*vec4(p,1.);vp=w.xyz;vn=mat3(M)*n;gl_Position=P*w;}`;
  const fs=`precision mediump float;uniform vec4 C;uniform float pick;varying vec3 vn;varying vec3 vp;void main(){if(pick>.5){gl_FragColor=C;return;}
    vec3 N=normalize(vn);if(!gl_FrontFacing)N=-N;vec3 L=normalize(vec3(.35,.55,1.));vec3 L2=normalize(vec3(-.6,.2,-.7));
    float d=max(dot(N,L),0.)*.75+max(dot(N,L2),0.)*.22+.28;float rim=pow(1.-max(N.z,0.),2.)*.18;
    vec3 V=normalize(vec3(0.,0.,4.)-vp);float sp=pow(max(dot(reflect(-L,N),V),0.),24.)*.18;
    gl_FragColor=vec4(C.rgb*d+sp+rim*C.rgb,1.);}`;
  const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);return o};
  const pr=gl.createProgram();gl.attachShader(pr,sh(gl.VERTEX_SHADER,vs));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,fs));gl.linkProgram(pr);gl.useProgram(pr);
  const ext=gl.getExtension('OES_element_index_uint');
  const A={p:gl.getAttribLocation(pr,'p'),n:gl.getAttribLocation(pr,'n')},U={M:gl.getUniformLocation(pr,'M'),P:gl.getUniformLocation(pr,'P'),C:gl.getUniformLocation(pr,'C'),pick:gl.getUniformLocation(pr,'pick')};
  const parts=b3dVariant(D,S.settings.sex).map((p,k)=>{const pb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,pb);gl.bufferData(gl.ARRAY_BUFFER,p.pos,gl.STATIC_DRAW);
    const nb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,nb);gl.bufferData(gl.ARRAY_BUFFER,p.nor,gl.STATIC_DRAW);
    const ib=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,p.ix,gl.STATIC_DRAW);
    return {pb,nb,ib,cnt:p.i,type:p.big&&ext?gl.UNSIGNED_INT:gl.UNSIGNED_SHORT,g:p.g,n:p.n,k,skin:p.skin,hair:p.hair}});
  gl.enable(gl.DEPTH_TEST);
  // colors
  let cols=[];let sel=-1;
  function recolor(){const base=b3dHex(b3dVar('--b3d-muscle')||'#8a5a55'),bone=b3dHex(b3dVar('--b3d-bone')||'#d8d2c4');
    const skin=b3dHex(b3dVar('--b3d-skin')||'#b9a99c'),hair=b3dHex(b3dVar('--b3d-hair')||'#3b2f2a');
    cols=parts.map(p=>{if(p.skin)return skin;if(p.hair)return hair;if(!p.g)return bone;const c=opts.fill(p.g);return c?b3dHex(c):base})}
  recolor();
  const st={yaw:opts.yaw||0,pitch:0.05,zoom:1,ty:0,auto:true};
  function persp(f,a,n,fa){const t=1/Math.tan(f/2);return new Float32Array([t/a,0,0,0,0,t,0,0,0,0,(fa+n)/(n-fa),-1,0,0,2*fa*n/(n-fa),0])}
  function model(){const cy=Math.cos(st.yaw),sy=Math.sin(st.yaw),cp=Math.cos(st.pitch),sp=Math.sin(st.pitch);
    // R = Rx(pitch)*Ry(yaw), després translació
    return new Float32Array([cy,sp*sy,-cp*sy,0, 0,cp,sp,0, sy,-sp*cy,cp*cy,0, 0,-st.ty,-3.45/st.zoom,1])}
  function size(){const r=cv.getBoundingClientRect(),dpr=Math.min(2,devicePixelRatio||1);const w=Math.round(r.width*dpr),h=Math.round(r.height*dpr);if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}}
  function draw(pick){size();gl.viewport(0,0,cv.width,cv.height);
    if(pick)gl.clearColor(0,0,0,0);else{gl.clearColor(0,0,0,0)}
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.uniformMatrix4fv(U.P,false,persp(0.62,cv.width/cv.height,0.1,20));gl.uniformMatrix4fv(U.M,false,model());gl.uniform1f(U.pick,pick?1:0);
    gl.enableVertexAttribArray(A.p);gl.enableVertexAttribArray(A.n);
    parts.forEach((p,i)=>{
      if(pick){const id=i+1;gl.uniform4f(U.C,(id&255)/255,(id>>8&255)/255,p.g?1:0,1)}
      else{let c=cols[i];if(sel>=0&&parts[sel].g&&p.g===parts[sel].g&&p.n===parts[sel].n)c=[Math.min(1,c[0]*1.25+.12),Math.min(1,c[1]*1.25+.12),Math.min(1,c[2]*1.25+.12),1];gl.uniform4fv(U.C,c)}
      gl.bindBuffer(gl.ARRAY_BUFFER,p.pb);gl.vertexAttribPointer(A.p,3,gl.FLOAT,false,0,0);
      gl.bindBuffer(gl.ARRAY_BUFFER,p.nb);gl.vertexAttribPointer(A.n,3,gl.FLOAT,false,0,0);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,p.ib);gl.drawElements(gl.TRIANGLES,p.cnt,p.type,0)});
  }
  let raf=0,last=0;
  function loop(t){raf=0;if(!cv.isConnected)return;if(st.auto){st.yaw+=Math.min(50,t-last||16)*0.00025;}last=t;draw(false);if(st.auto)raf=requestAnimationFrame(loop)}
  const redraw=()=>{if(!raf)raf=requestAnimationFrame(loop)};
  // picking amb radi generós
  let fbo=null,fw=0,fh=0;
  function pickAt(px,py){size();
    if(!fbo||fw!==cv.width||fh!==cv.height){fw=cv.width;fh=cv.height;fbo=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);
      const tx=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tx);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,fw,fh,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
      gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tx,0);
      const rb=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,rb);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,fw,fh);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,rb)}
    gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);draw(true);const dpr=cv.width/cv.getBoundingClientRect().width;const R=Math.round(14*dpr);
    const x=Math.round(px*dpr),y=cv.height-Math.round(py*dpr);const x0=Math.max(0,x-R),y0=Math.max(0,y-R),w=Math.min(cv.width,x+R)-x0,h=Math.min(cv.height,y+R)-y0;
    const buf=new Uint8Array(w*h*4);gl.readPixels(x0,y0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,buf);
    let best=-1,bd=1e9,center=-1;
    for(let j=0;j<h;j++)for(let i=0;i<w;i++){const o=(j*w+i)*4;if(!buf[o+3])continue;const id=buf[o]+(buf[o+1]<<8)-1;const d=(x0+i-x)**2+(y0+j-y)**2;
      if(d===0)center=id;if(buf[o+2]>128&&d<bd){bd=d;best=id}}
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    // si el toc cau sobre un múscul, aquest; si cau sobre os o buit, el múscul més proper
    if(center>=0&&parts[center]&&parts[center].g)return center;return best}
  function showTip(i){sel=i;const p=parts[i];if(!opts.tip)return;
    if(!p){opts.tip.innerHTML='Toca un múscul per veure\'n el nom';opts.tip.classList.add('muted');return}
    const info=opts.info||{};opts.tip.classList.remove('muted');
    opts.tip.innerHTML=`<b>${esc(p.n)}</b> · ${MUSCLES[p.g]}${info[p.g]?` <span class="muted">(${info[p.g]})</span>`:''}`}
  // gestos
  const pts=new Map();let moved=0,pinch0=0,zoom0=1,downT=0;
  cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);pts.set(e.pointerId,{x:e.clientX,y:e.clientY});st.auto=false;moved=0;downT=Date.now();
    if(pts.size===2){const [a,b]=[...pts.values()];pinch0=Math.hypot(a.x-b.x,a.y-b.y);zoom0=st.zoom}});
  cv.addEventListener('pointermove',e=>{const p=pts.get(e.pointerId);if(!p)return;const dx=e.clientX-p.x,dy=e.clientY-p.y;
    if(pts.size===1){st.yaw+=dx*0.012;st.pitch=Math.max(-0.6,Math.min(0.6,st.pitch+dy*0.006));moved+=Math.abs(dx)+Math.abs(dy)}
    p.x=e.clientX;p.y=e.clientY;
    if(pts.size===2){const [a,b]=[...pts.values()];const d=Math.hypot(a.x-b.x,a.y-b.y);st.zoom=Math.max(.8,Math.min(3.2,zoom0*d/pinch0));moved=99}
    redraw()});
  const up=e=>{const had=pts.has(e.pointerId);pts.delete(e.pointerId);
    if(had&&moved<8&&Date.now()-downT<500&&pts.size===0){const r=cv.getBoundingClientRect();const i=pickAt(e.clientX-r.left,e.clientY-r.top);showTip(i);redraw()}};
  cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',e=>pts.delete(e.pointerId));
  cv.addEventListener('wheel',e=>{e.preventDefault();st.zoom=Math.max(.8,Math.min(3.2,st.zoom*(e.deltaY<0?1.1:.9)));st.auto=false;redraw()},{passive:false});
  wrap.querySelectorAll('[data-b3d]').forEach(b=>b.onclick=()=>{st.auto=false;const v=b.dataset.b3d;
    if(v==='f')st.yaw=0;else if(v==='b')st.yaw=Math.PI;else if(v==='r'){st.yaw=0;st.pitch=.05;st.zoom=1.12;st.ty=0}
    else if(v==='up')st.ty=Math.min(.7,st.ty+.35);else if(v==='dn')st.ty=Math.max(-.7,st.ty-.35);redraw()});
  cv.__b3d={redraw,recolor:()=>{recolor();redraw()},st,pickAt,parts,showTip};
  redraw();
  return cv.__b3d;
}

/* Muntatge automàtic: qualsevol .b3dwrap que aparegui a la pàgina */
function b3dFillFrom(w){
  if(w.dataset.heat){const map=JSON.parse(w.dataset.heat);const mx=Math.max(1,...Object.values(map));return m=>{const v=map[m]||0;return v?`rgba(255,107,44,${(0.3+0.7*v/mx).toFixed(2)})`:null}}
  const pri=w.dataset.pri,sec=(w.dataset.sec||'').split(',');return m=>m===pri?b3dVar('--ac')||'#ff6b2c':sec.includes(m)?'#f5a070':null}
function b3dScan(root){
  (root||document).querySelectorAll('.b3dwrap:not([data-on])').forEach(w=>{w.dataset.on=1;
    if(!b3dSupported()||localStorage.getItem('ferro-2d')==='1'){w.classList.add('off');return}
    const tip=w.parentNode.querySelector('.bodytip');
    body3dMount(w,{fill:b3dFillFrom(w),info:w.dataset.info?JSON.parse(w.dataset.info):{},tip,yaw:w.dataset.yaw?+w.dataset.yaw:0})
      .then(()=>{w.classList.add('ready');w.parentNode.classList.add('has3d')}).catch(e=>{console.warn('3D',e);w.classList.add('off')})})}
new MutationObserver(()=>b3dScan()).observe(document.documentElement,{childList:true,subtree:true});
