/* ===== V157 · MISIÓN 03B · CAÑÓN DE NEO ALBA (vóxeles 3D, cámara que cambia y gira) =====
   Tramo de prueba: avenida con cámara trasera y curvas (la cámara gira con la ruta) y paso a vista cenital
   sobre la zona industrial. Three.js se carga al entrar (assets/v157/three.min.js) y se dibuja a baja
   resolución ampliada en píxel. Todo va en coordenadas de raíl: s (avance), ox (lateral), oy (altura). */
(function(){
const BASE=(window.ORION_V157_BASE||'assets/v157/');
const F={on:false,root:null,cv:null,ren:null,sc:null,cam:null,k:3,raf:0,last:0,keys:{},drag:null,dodgeQ:0,misHeld:false,paused:false,bot:false,cb:null,hud:{},hudT:0};
let T=null,S=null,W=null;
const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,rnd=(a,b)=>a+Math.random()*(b-a),smooth=t=>t*t*(3-2*t);
const ALT0=11,OXR=12,OYMIN=-6,OYMAX=8,SPD=46;
/* ---------- ruta: tramos rectos y curvas ---------- */
const ROUTE=[['go',230],['turn',90],['go',200],['turn',-90],['go',170],['turn',-90],['go',380],['turn',90],['go',260],['turn',-90],['go',300],['turn',90],['go',200],['go',2800]];
const TUN0=1410,TUN1=2060,BOSS0=2160;
const MODES=[{s:0,m:'chase'},{s:640,m:'chase'},{s:700,m:'top'},{s:1290,m:'top'},{s:1340,m:'chase'},{s:1352,m:'chase'},{s:1398,m:'cock'},{s:2066,m:'cock'},{s:2120,m:'chase'}];
const inTun=s=>s>TUN0-4&&s<TUN1+4;
function buildPath(){const P=[];let x=0,z=0,h=0;const Rc=38;
 for(const [k,v] of ROUTE){if(k==='go'){for(let i=0;i<v;i++){P.push([x,z,h]);x+=Math.sin(h);z+=Math.cos(h);}}
  else{const a=v*Math.PI/180,n=Math.round(Math.abs(a)*Rc);for(let i=0;i<n;i++){P.push([x,z,h]);h+=a/n;x+=Math.sin(h);z+=Math.cos(h);}}}
 P.push([x,z,h]);return P;}
function fr(s){const P=W.path,i=clamp(Math.floor(s),0,P.length-2),t=clamp(s-i,0,1),a=P[i],b=P[i+1];
 let dh=b[2]-a[2];return{x:lerp(a[0],b[0],t),z:lerp(a[1],b[1],t),h:a[2]+dh*t};}
function toWorld(s,ox,y){const f=fr(s),sh=Math.sin(f.h),ch=Math.cos(f.h);return [f.x-ch*ox,y,f.z+sh*ox,f.h];}
/* ---------- texturas pixel ---------- */
function canvasTex(w,h,draw,rep){const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');draw(g,w,h);
 const t=new T.CanvasTexture(c);t.magFilter=T.NearestFilter;t.minFilter=T.NearestMipmapLinearFilter;t.generateMipmaps=true;if(rep){t.wrapS=t.wrapT=T.RepeatWrapping;}return t;}
function facadeTex(){return canvasTex(64,64,(g,w,h)=>{g.fillStyle='#55506e';g.fillRect(0,0,w,h);g.fillStyle='#47425e';for(let y=0;y<h;y+=16)g.fillRect(0,y,w,2);
 for(let x=0;x<w;x+=16)g.fillRect(x,0,1,h);
 const L=['#ffd27a','#ffb35c','#8fe8ff','#ff7ac0','#fff1c8'];for(let y=5;y<h;y+=16)for(let x=3;x<w;x+=8){const lit=Math.random()<.38;g.fillStyle=lit?L[Math.floor(Math.random()*L.length)]:'#272439';g.fillRect(x,y,4,6);if(lit){g.fillStyle='rgba(255,255,255,.35)';g.fillRect(x,y,4,1);}}},true);}
function streetTex(){return canvasTex(32,32,(g,w,h)=>{g.fillStyle='#2b2836';g.fillRect(0,0,w,h);g.fillStyle='#34303f';for(let i=0;i<40;i++)g.fillRect(Math.random()*w|0,Math.random()*h|0,1,1);
 g.fillStyle='#f0c84a';g.fillRect(15,0,2,14);g.fillStyle='#4b4558';g.fillRect(0,0,1,h);g.fillRect(31,0,1,h);},true);}
/* ---------- geometría fusionada ---------- */
function Merge(){this.p=[];this.c=[];this.u=[];}
Merge.prototype.quad=function(a,b,c,d,col,uv){const cs=Array.isArray(col[0])?col:[col,col,col,col];for(const [v,k] of [[a,0],[b,1],[c,2],[a,0],[c,2],[d,3]]){this.p.push(v[0],v[1],v[2]);const q=cs[k];this.c.push(q[0],q[1],q[2]);if(uv){const t=uv[k];this.u.push(t[0],t[1]);}}};
Merge.prototype.mesh=function(mat){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));g.setAttribute('color',new T.Float32BufferAttribute(this.c,3));
 if(this.u.length)g.setAttribute('uv',new T.Float32BufferAttribute(this.u,2));g.computeBoundingSphere();return new T.Mesh(g,mat);};
function hex(c,k=1){const x=new T.Color(c);return [x.r*k,x.g*k,x.b*k];}
/* caja orientada (centro cx,cz, ancho w a lo largo del rumbo h, fondo d, alto y0..y1) */
function obox(fac,roof,cx,cz,h,w,d,y0,y1,tint,roofCol,texScale){
 const sh=Math.sin(h),ch=Math.cos(h),fx=[sh,ch],rx=[-ch,sh];
 const P=(a,b,y)=>[cx+fx[0]*a+rx[0]*b,y,cz+fx[1]*a+rx[1]*b];
 const hw=w/2,hd=d/2,ts=texScale||.045;
 const sides=[[[ hw,-hd],[ hw, hd],.86],[[-hw, hd],[-hw,-hd],.78],[[-hw,-hd],[ hw,-hd],.92],[[ hw, hd],[-hw, hd],.7]];
 for(const [A,B,k] of sides){const len=Math.hypot(B[0]-A[0],B[1]-A[1]);const col=[tint[0]*k,tint[1]*k,tint[2]*k];
  fac.quad(P(A[0],A[1],y0),P(B[0],B[1],y0),P(B[0],B[1],y1),P(A[0],A[1],y1),col,[[0,y0*ts],[len*ts,y0*ts],[len*ts,y1*ts],[0,y1*ts]]);}
 roof.quad(P(-hw,-hd,y1),P(hw,-hd,y1),P(hw,hd,y1),P(-hw,hd,y1),roofCol);
 return [P(-hw,-hd,y1),P(hw,hd,y1)];}
function sbox(roof,cx,y0,cz,h,w,d,hgt,col){ /* caja sólida de color (detalles, chimeneas) */
 const sh=Math.sin(h),ch=Math.cos(h),fx=[sh,ch],rx=[-ch,sh];const P=(a,b,y)=>[cx+fx[0]*a+rx[0]*b,y,cz+fx[1]*a+rx[1]*b];const hw=w/2,hd=d/2,y1=y0+hgt;
 const S=[[[ hw,-hd],[ hw, hd],.86],[[-hw, hd],[-hw,-hd],.78],[[-hw,-hd],[ hw,-hd],.92],[[ hw, hd],[-hw, hd],.7]];
 for(const [A,B,k] of S)roof.quad(P(A[0],A[1],y0),P(B[0],B[1],y0),P(B[0],B[1],y1),P(A[0],A[1],y1),[col[0]*k,col[1]*k,col[2]*k]);
 roof.quad(P(-hw,-hd,y1),P(hw,-hd,y1),P(hw,hd,y1),P(-hw,hd,y1),col);}
/* ---------- V157b · gráficos: brillos, luces, cielo, lluvia, humo ---------- */
let GT=null,STX=null,SHT=null;
function linTex(t){t.magFilter=T.LinearFilter;t.minFilter=T.LinearFilter;t.generateMipmaps=false;return t;}
function radTex(k){return linTex(canvasTex(32,32,(g,w,h)=>{const r=g.createRadialGradient(16,16,0,16,16,16);
 const st=k==='glow'?[[0,1],[.16,.9],[.42,.25],[1,0]]:k==='smoke'?[[0,.9],[.55,.45],[1,0]]:[[0,1],[.5,.55],[1,0]];
 for(const [o,a] of st)r.addColorStop(o,'rgba(255,255,255,'+a+')');g.fillStyle=r;g.fillRect(0,0,w,h);}));}
function pointMat(add,far){return new T.ShaderMaterial({uniforms:{map:{value:add?GT:STX},sc:{value:240},far:{value:far}},
 vertexShader:'attribute float gs;attribute vec4 gc;varying vec4 vC;uniform float sc;uniform float far;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;float d=max(.5,-mv.z);gl_PointSize=min(180.,gs*sc/d);vC=gc;vC.a*=clamp((far-d)/(far*.5),0.,1.);}',
 fragmentShader:'uniform sampler2D map;varying vec4 vC;void main(){float a=texture2D(map,gl_PointCoord).a*vC.a;if(a<.004)discard;gl_FragColor=vec4(vC.rgb,a);}',
 transparent:true,depthWrite:false,blending:add?T.AdditiveBlending:T.NormalBlending});}
function Pool(n,add,far){const g=new T.BufferGeometry(),p=new Float32Array(n*3),c=new Float32Array(n*4),s=new Float32Array(n);
 g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('gc',new T.BufferAttribute(c,4));g.setAttribute('gs',new T.BufferAttribute(s,1));
 for(const k of ['position','gc','gs'])g.attributes[k].setUsage(T.DynamicDrawUsage);
 const m=new T.Points(g,pointMat(add,far||360));m.frustumCulled=false;m.renderOrder=add?6:5;F.sc.add(m);
 return{n,i:0,m,mat:m.material,add(x,y,z,col,a,sz){if(this.i>=n)return;const i=this.i++;p[i*3]=x;p[i*3+1]=y;p[i*3+2]=z;c[i*4]=col[0];c[i*4+1]=col[1];c[i*4+2]=col[2];c[i*4+3]=a;s[i]=sz;},
  flush(){g.setDrawRange(0,this.i);for(const k of ['position','gc','gs'])g.attributes[k].needsUpdate=true;}};}
/* posiciones locales de los vóxeles luminosos, con el mismo centrado que OVox.mesh */
function glowLocal(v,sc){let mnx=1e9,mny=1e9,mnz=1e9,mxx=-1e9,mxz=-1e9;for(const q of v.m.values()){mnx=Math.min(mnx,q.x);mxx=Math.max(mxx,q.x);mny=Math.min(mny,q.y);mnz=Math.min(mnz,q.z);mxz=Math.max(mxz,q.z);}
 const cx=(mnx+mxx)/2,cz=(mnz+mxz)/2,o=[];for(const q of v.m.values())if(q.g)o.push({p:new T.Vector3((q.x+.5-cx)*sc,(q.y+.5-mny)*sc,(q.z+.5-cz)*sc),c:hex(q.c),z:q.z});return o;}
/* texturas de ciudad */
function facadeTex2(kind){return canvasTex(64,64,(g,w,h)=>{
 if(kind==='glass'){g.fillStyle='#3c4a6e';g.fillRect(0,0,w,h);for(let y=0;y<h;y+=8){g.fillStyle='#2a3352';g.fillRect(0,y,w,2);const lit=Math.random();
   g.fillStyle=lit<.3?'#8fe8ff':lit<.45?'#ffd9a0':'#4d5d86';g.fillRect(0,y+3,w,3);if(lit<.3){g.fillStyle='#d8fbff';for(let x=0;x<w;x+=16)g.fillRect(x+Math.random()*10|0,y+3,3,1);}}
   g.fillStyle='#232a44';for(let x=0;x<w;x+=16)g.fillRect(x,0,1,h);return;}
 if(kind==='ind'){g.fillStyle='#5a4e4c';g.fillRect(0,0,w,h);for(let x=0;x<w;x+=3){g.fillStyle=x%6?'#514644':'#655856';g.fillRect(x,0,1,h);}
   g.fillStyle='#3a3032';g.fillRect(0,0,w,3);g.fillRect(0,32,w,2);for(let x=4;x<w;x+=20){const on=Math.random()<.5;g.fillStyle=on?'#ffb347':'#2c2426';g.fillRect(x,8,10,5);if(on){g.fillStyle='#ffe2a0';g.fillRect(x,8,10,1);}}
   g.fillStyle='#e8c040';for(let x=0;x<w;x+=8)g.fillRect(x,60,4,4);g.fillStyle='#2a2224';for(let x=4;x<w;x+=8)g.fillRect(x,60,4,4);return;}
 g.fillStyle='#4f4a68';g.fillRect(0,0,w,h);g.fillStyle='#433e5a';for(let y=0;y<h;y+=16)g.fillRect(0,y,w,3);g.fillStyle='#5d5878';for(let y=3;y<h;y+=16)g.fillRect(0,y,w,1);
 const L=['#ffd27a','#ffb35c','#8fe8ff','#ff7ac0','#fff1c8','#ffcf8a'];for(let y=5;y<h;y+=16){const fl=Math.random();for(let x=2;x<w;x+=8){const lit=Math.random()<(fl<.25?.08:.45);
  g.fillStyle='#3a3654';g.fillRect(x-1,y-1,6,9);g.fillStyle=lit?L[Math.floor(Math.random()*L.length)]:'#1f1c30';g.fillRect(x,y,4,7);
  if(lit){g.fillStyle='rgba(255,255,255,.4)';g.fillRect(x,y,4,1);if(Math.random()<.3){g.fillStyle='rgba(30,20,40,.55)';g.fillRect(x,y+3,4,4);}}else if(Math.random()<.3){g.fillStyle='#2d3a5a';g.fillRect(x,y,2,7);}}}
 },true);}
function roofTex(){return canvasTex(32,32,(g,w,h)=>{g.fillStyle='#bdb6cc';g.fillRect(0,0,w,h);for(let i=0;i<120;i++){g.fillStyle=Math.random()<.5?'#a49cb6':'#cfc8dc';g.fillRect(Math.random()*w|0,Math.random()*h|0,1,1);}
 g.fillStyle='#9890aa';g.fillRect(0,15,w,1);g.fillRect(15,0,1,h);},true);}
function streetTex2(ind){return canvasTex(32,32,(g,w,h)=>{g.fillStyle=ind?'#4a4248':'#24212e';g.fillRect(0,0,w,h);
 for(let i=0;i<60;i++){g.fillStyle=ind?(Math.random()<.5?'#3e373d':'#544b51'):(Math.random()<.5?'#2c2938':'#1c1a26');g.fillRect(Math.random()*w|0,Math.random()*h|0,1,1);}
 if(ind){for(let y=0;y<h;y+=8){g.fillStyle='#e8c040';g.fillRect(0,y,2,4);g.fillRect(30,y,2,4);g.fillStyle='#1d1a1e';g.fillRect(0,y+4,2,4);g.fillRect(30,y+4,2,4);}g.fillStyle='#d8d0c8';g.fillRect(15,2,2,10);}
 else{g.fillStyle='#3a3648';g.fillRect(0,0,2,h);g.fillRect(30,0,2,h);g.fillStyle='#f0c84a';g.fillRect(14,0,1,13);g.fillRect(17,0,1,13);g.fillStyle='#e8e4f0';g.fillRect(7,4,1,8);g.fillRect(24,4,1,8);
  g.fillStyle='rgba(120,150,255,.10)';g.fillRect(3,0,4,h);g.fillRect(25,0,4,h);}},true);}
function groundTex(){return canvasTex(32,32,(g,w,h)=>{g.fillStyle='#17141f';g.fillRect(0,0,w,h);g.fillStyle='#211d2c';g.fillRect(0,0,w,2);g.fillRect(0,0,2,h);
 for(let i=0;i<30;i++){g.fillStyle='#1c1926';g.fillRect(Math.random()*w|0,Math.random()*h|0,2,1);}},true);}
function neonAtlas(){return canvasTex(64,32,(g,w,h)=>{g.clearRect(0,0,w,h);for(let k=0;k<8;k++){const x0=k*8;g.fillStyle='#fff';g.fillRect(x0,0,8,1);g.fillRect(x0,31,8,1);g.fillRect(x0,0,1,32);g.fillRect(x0+7,0,1,32);
 for(let y=3;y<29;y+=6){const p=Math.floor(Math.random()*6);g.globalAlpha=.85;if(p===0){g.fillRect(x0+2,y,4,1);g.fillRect(x0+3,y,1,4);g.fillRect(x0+2,y+3,4,1);}
  else if(p===1){g.fillRect(x0+2,y,1,4);g.fillRect(x0+5,y,1,4);g.fillRect(x0+2,y+1,4,1);}else if(p===2){g.fillRect(x0+2,y,4,4);g.clearRect(x0+3,y+1,2,2);}
  else if(p===3){g.fillRect(x0+4,y,1,4);g.fillRect(x0+2,y+2,4,1);}else if(p===4){g.fillRect(x0+2,y,4,1);g.fillRect(x0+5,y,1,4);g.fillRect(x0+2,y+3,3,1);}else{g.fillRect(x0+2,y+1,1,3);g.fillRect(x0+3,y,2,1);g.fillRect(x0+5,y+1,1,3);}g.globalAlpha=1;}}});}
function screenTex(i){const t=canvasTex(128,32,(g,w,h)=>{g.fillStyle=i?'#1a0d22':'#0d1a2a';g.fillRect(0,0,w,h);g.font='bold 15px monospace';g.textBaseline='middle';
 g.fillStyle=i?'#ff5ab8':'#8fe8ff';g.fillText(i?'EL CORO TE ESCUCHA ·':'NEO ALBA · ORION ·',4,17);g.fillStyle='rgba(0,0,0,.35)';for(let y=0;y<h;y+=2)g.fillRect(0,y,w,1);},true);t.repeat.set(.5,1);return t;}
function moonTex(){return linTex(canvasTex(64,64,(g,w,h)=>{const r=g.createRadialGradient(32,32,8,32,32,32);r.addColorStop(0,'rgba(255,190,220,.55)');r.addColorStop(1,'rgba(255,120,180,0)');g.fillStyle=r;g.fillRect(0,0,w,h);
 g.fillStyle='#ffe6f0';g.beginPath();g.arc(32,32,12,0,7);g.fill();g.fillStyle='#e8bcd2';for(const [x,y,rr] of [[28,28,3],[36,35,2],[33,25,1.5],[26,37,2]]){g.beginPath();g.arc(x,y,rr,0,7);g.fill();}}));}
/* cilindro en un Merge (tanques industriales) */
function cyl(M,x,z,r,y0,y1,col,seg){seg=seg||10;for(let i=0;i<seg;i++){const a=i/seg*Math.PI*2,b=(i+1)/seg*Math.PI*2,k=.62+.38*Math.max(0,Math.cos(a-.8));
 const A=[x+Math.cos(a)*r,0,z+Math.sin(a)*r],B=[x+Math.cos(b)*r,0,z+Math.sin(b)*r];const lo=[col[0]*k*.6,col[1]*k*.6,col[2]*k*.6],hi=[col[0]*k,col[1]*k,col[2]*k];
 M.quad([A[0],y0,A[2]],[B[0],y0,B[2]],[B[0],y1,B[2]],[A[0],y1,A[2]],[lo,lo,hi,hi]);M.quad([x,y1,z],[A[0],y1,A[2]],[B[0],y1,B[2]],[B[0],y1,B[2]],col);}}
/* lámpara con charco de luz y reflejo en el asfalto mojado */
function lamp(G,s,side,col){const f=fr(s),[px,,pz]=toWorld(s,side*16.5,0),[ax,,az]=toWorld(s,side*13.8,0);
 sbox(G.roof,px,0,pz,f.h,.5,.5,9.4,hex('#3a3848'));sbox(G.roof,(px+ax)/2,9,(pz+az)/2,f.h,.35,2.9,.4,hex('#3a3848'));sbox(G.roof,ax,8.7,az,f.h,.8,.9,.4,hex('#fff4dc'));
 G.st.push([ax,8.5,az,col,.9,3.2]);
 const [lx,,lz]=toWorld(s,side*11.5,0);G.dec.push([lx,lz,f.h,6.5,6.5,col,.55]);const [rx,,rz]=toWorld(s-9,side*12.5,0);G.dec.push([rx,rz,f.h,2.2,14,col,.35]);}
function decalMesh(list,tex){const M=new Merge();for(const [x,z,h,w,l,col,a] of list){const sh=Math.sin(h),ch=Math.cos(h),f=[sh,ch],r=[-ch,sh],y=.05;const c=[col[0]*a,col[1]*a,col[2]*a];
 const P=(u,v)=>[x+f[0]*v+r[0]*u,y,z+f[1]*v+r[1]*u];M.quad(P(-w/2,-l/2),P(w/2,-l/2),P(w/2,l/2),P(-w/2,l/2),c,[[0,0],[1,0],[1,1],[0,1]]);}
 const m=M.mesh(new T.MeshBasicMaterial({map:tex,vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4}));m.renderOrder=2;return m;}
/* ---------- mundo ---------- */
function buildWorld(){W={path:buildPath(),obs:[],turrets:[],beacons:[],chims:[],furn:[],scr:[]};const sc=F.sc;
 GT=radTex('glow');STX=radTex('smoke');SHT=radTex('soft');
 const texF=[facadeTex2('res'),facadeTex2('glass')],texI=facadeTex2('ind');
 const MF=[new Merge(),new Merge()],MI=new Merge(),roof=new Merge(),RT=new Merge(),st=new Merge(),st2=new Merge(),sign=new Merge();
 const G={roof,st:[],dec:[]};
 const P=W.path,N=P.length;
 const isInd=s=>s>=660&&s<1320;
 /* calle: tiras a lo largo de la ruta (asfalto mojado en la avenida, hormigón con franjas en la zona industrial) */
 for(let i=0;i<N-1;i+=2){const a=P[i],b=P[Math.min(N-1,i+2)];const wa=16,ra=[-Math.cos(a[2]),Math.sin(a[2])],rb=[-Math.cos(b[2]),Math.sin(b[2])];
  (isInd(i)?st2:st).quad([a[0]-ra[0]*wa,0,a[1]-ra[1]*wa],[a[0]+ra[0]*wa,0,a[1]+ra[1]*wa],[b[0]+rb[0]*wa,0,b[1]+rb[1]*wa],[b[0]-rb[0]*wa,0,b[1]-rb[1]*wa],[1,1,1],[[0,i/16],[1,i/16],[1,(i+2)/16],[0,(i+2)/16]]);}
 /* aceras */
 for(let i=0;i<N-1;i+=2){const a=P[i],b=P[Math.min(N-1,i+2)];for(const side of [-1,1]){const ra=[-Math.cos(a[2])*side,Math.sin(a[2])*side],rb=[-Math.cos(b[2])*side,Math.sin(b[2])*side];
  const c=isInd(i)?hex('#3c3436'):hex('#34304a'),c2=isInd(i)?hex('#5e5254'):hex('#6a6488');
  roof.quad([a[0]+ra[0]*16,.35,a[1]+ra[1]*16],[a[0]+ra[0]*21,.35,a[1]+ra[1]*21],[b[0]+rb[0]*21,.35,b[1]+rb[1]*21],[b[0]+rb[0]*16,.35,b[1]+rb[1]*16],c);
  roof.quad([a[0]+ra[0]*16,0,a[1]+ra[1]*16],[a[0]+ra[0]*16,.35,a[1]+ra[1]*16],[b[0]+rb[0]*16,.35,b[1]+rb[1]*16],[b[0]+rb[0]*16,0,b[1]+rb[1]*16],c2);}}
 const NEON=['#ff3fb0','#3ff6ff','#ffb347','#b46bff','#4dff9a','#ff5a5a'];
 const sideAt=(s,side,gap)=>{const f=fr(s),sh=Math.sin(f.h),ch=Math.cos(f.h);return [f.x-ch*side*gap,f.z+sh*side*gap,f.h];};
 const occupied=(x,z,r)=>{for(let i=0;i<N;i+=4){const p=P[i];if(Math.hypot(p[0]-x,p[1]-z)<r)return true;}return false;};
 const nearObs=s=>[150,300,395,470,560,600].some(o=>Math.abs(o-s)<7);
 /* caja con fachada texturizada, base en sombra y azotea con textura */
 const ob=(M,cx,cz,h,w,d,hgt,tint,roofCol)=>{const sh=Math.sin(h),ch=Math.cos(h),fx=[sh,ch],rx=[-ch,sh];const Pp=(a,b,y)=>[cx+fx[0]*a+rx[0]*b,y,cz+fx[1]*a+rx[1]*b];const hw=w/2,hd=d/2,ts=.045;
  for(const [A,B,k] of [[[ hw,-hd],[ hw, hd],.9],[[-hw, hd],[-hw,-hd],.82],[[-hw,-hd],[ hw,-hd],.96],[[ hw, hd],[-hw, hd],.74]]){const len=Math.hypot(B[0]-A[0],B[1]-A[1]);
   const hi=[tint[0]*k,tint[1]*k,tint[2]*k],lo=[tint[0]*k*.42,tint[1]*k*.4,tint[2]*k*.55];
   M.quad(Pp(A[0],A[1],0),Pp(B[0],B[1],0),Pp(B[0],B[1],hgt),Pp(A[0],A[1],hgt),[lo,lo,hi,hi],[[0,0],[len*ts,0],[len*ts,hgt*ts],[0,hgt*ts]]);}
  const q=[Pp(-hw,-hd,hgt),Pp(hw,-hd,hgt),Pp(hw,hd,hgt),Pp(-hw,hd,hgt)];RT.quad(q[0],q[1],q[2],q[3],roofCol,q.map(v=>[v[0]*.09,v[2]*.09]));
  /* pretil */
  for(const [A,B] of [[[-hw,-hd],[hw,-hd]],[[hw,-hd],[hw,hd]],[[hw,hd],[-hw,hd]],[[-hw,hd],[-hw,-hd]]]){roof.quad(Pp(A[0],A[1],hgt),Pp(B[0],B[1],hgt),Pp(B[0],B[1],hgt+.7),Pp(A[0],A[1],hgt+.7),[roofCol[0]*.8,roofCol[1]*.8,roofCol[2]*.8]);}};
 const tints=[hex('#ffffff'),hex('#e2e8ff'),hex('#f2e2ff'),hex('#e8e8f0'),hex('#dce6f2'),hex('#ffe8e0')];
 const pick=a=>a[Math.floor(Math.random()*a.length)];
 for(let s=6;s<N-10;s+=rnd(15,20)){const ind=isInd(s);
  for(const side of [-1,1]){const d=rnd(14,24),w=rnd(11,17),gap=17+d/2+rnd(1,3);const [cx,cz,h]=sideAt(s,side,gap);if(occupied(cx,cz,15+Math.min(d,w)/2))continue;
   const near=gap-d/2;
   if(ind){const hgt=rnd(8,16);ob(MI,cx,cz,h,w,d,hgt,tints[0],hex('#8a7c78'));
    /* horno: ranura naranja hacia la calle */
    if(Math.random()<.6){const [fx2,,fz2]=toWorld(s,side*(near-.1),0);sbox(roof,fx2,2.2,fz2,h,w*.7,.3,1.4,hex('#ffb347',1.25));W.furn.push([fx2,2.9,fz2,w*.7,h]);}
    for(let i=0;i<3;i++)sbox(roof,cx+rnd(-w/3,w/3),hgt,cz+rnd(-d/3,d/3),h,rnd(1.5,3),rnd(1.5,3),rnd(1,2.2),hex(pick(['#6c6470','#7a7078','#5a5460'])));
    if(Math.random()<.5){const [tx,,tz]=toWorld(s+rnd(-4,4),side*rnd(26,34),0);if(!occupied(tx,tz,20)){const r=rnd(3,5),hh=rnd(6,12);cyl(roof,tx,tz,r,0,hh,hex(pick(['#b8aca8','#8a9aa8','#c8b49a'])));cyl(roof,tx,tz,r+.15,hh*.45,hh*.45+.8,hex('#d23c3c'));}}}
   else{const glass=Math.random()<.35,hgt=rnd(22,64)*(Math.random()<.2?1.4:1);ob(MF[glass?1:0],cx,cz,h,w,d,hgt,pick(tints),hex('#8a84a0'));
    if(Math.random()<.6)sbox(roof,cx+rnd(-2,2),hgt,cz+rnd(-2,2),h,rnd(3,5),rnd(3,5),rnd(2,4),hex('#7c7890'));
    if(hgt>40){sbox(roof,cx,hgt,cz,h,.6,.6,6,hex('#b8b8c8'));W.beacons.push([cx,hgt+6.4,cz]);}
    /* corona de neón */
    if(Math.random()<.35){const nc=hex(pick(NEON),1.3);sbox(roof,cx,hgt-1.6,cz,h,w+.25,d+.25,.45,nc);const [kx,,kz]=toWorld(s,side*near,0);G.st.push([kx,hgt-1.4,kz,nc,.35,6]);}
    /* rótulos verticales en bandera, de cara a la cámara */
    if(Math.random()<.7&&!nearObs(s)){const nc=hex(pick(NEON),1.2),y0=rnd(10,Math.min(26,hgt-10)),sl=Math.floor(Math.random()*8),off=rnd(-w/3,w/3);
     const A=toWorld(s+off,side*(near-.2),0),B=toWorld(s+off,side*(near-3.2),0);
     sbox(roof,(A[0]+B[0])/2,y0-.3,(A[2]+B[2])/2,h,.25,3.4,8.6,hex('#16121e'));
     for(const dz of [-.16,.16]){const fx=Math.sin(h)*dz,fz=Math.cos(h)*dz;sign.quad([A[0]+fx,y0,A[2]+fz],[B[0]+fx,y0,B[2]+fz],[B[0]+fx,y0+8,B[2]+fz],[A[0]+fx,y0+8,A[2]+fz],nc,[[sl/8,0],[(sl+1)/8,0],[(sl+1)/8,1],[sl/8,1]]);}
     const mx=(A[0]+B[0])/2,mz=(A[2]+B[2])/2;for(const yy of [y0+1.5,y0+4,y0+6.5])G.st.push([mx,yy,mz,nc,.28,5.5]);
     const [rx,,rz]=toWorld(s+off-8,side*12.5,0);G.dec.push([rx,rz,h,2.4,15,nc,.3]);}
    /* pantalla gigante en la azotea */
    if(W.scr.length<5&&Math.random()<.12&&hgt<50){const f=fr(s),[bx,,bz]=toWorld(s,side*(near+4),0);W.scr.push({x:bx,y:hgt+1,z:bz,h:f.h,i:W.scr.length%2});sbox(roof,bx,hgt,bz,f.h,.6,.6,1.2,hex('#2a2634'));}}
   const [bx,bz]=sideAt(s,side,gap+d/2+14);if(!occupied(bx,bz,22)){const hh=ind?rnd(10,22):rnd(40,90);ob(ind?MI:MF[Math.random()<.4?1:0],bx,bz,h,rnd(12,18),rnd(14,22),hh,pick(tints).map(v=>v*.82),hex('#6e6886'));if(!ind&&hh>55)W.beacons.push([bx,hh+.8,bz]);}}}
 /* farolas */
 for(let s=10;s<N-10;s+=24){if(nearObs(s)||(s>TUN0-30&&s<TUN1+30))continue;for(const side of [-1,1])lamp(G,s+(side>0?12:0),side,hex(isInd(s)?'#ffb04a':pick(['#bfe6ff','#ffd6f0','#fff0c8'])));}
 /* obstáculos de la avenida */
 const sky=(s,y0,y1)=>{const f=fr(s);sbox(roof,f.x,y0,f.z,f.h,3,34,y1-y0,hex('#5f6a8c'));sbox(roof,f.x,y0-.3,f.z,f.h,3.2,34,.3,hex('#3ff6ff',1.2));
   const [lx,,lz]=toWorld(s-1.7,0,0);sbox(roof,lx,y1-.2,lz,f.h,.2,33,.4,hex('#ff3fb0',1.2));
   for(const o of [-15,15]){const [x,,z]=toWorld(s,o,0);sbox(roof,x,0,z,f.h,2,2,y0,hex('#46506c'));}
   for(let o=-12;o<=12;o+=6){const w=toWorld(s-1.6,o,y0-.3);G.st.push([w[0],w[1],w[2],hex('#3ff6ff'),.35,2.5]);}
   W.obs.push({s0:s-1.6,s1:s+1.6,ox0:-OXR-1,ox1:OXR+1,y0,y1,kind:'sky'});W.beacons.push([...toWorld(s,-14,y1+.4).slice(0,3)],[...toWorld(s,14,y1+.4).slice(0,3)]);};
 const wall=(s,ox0,ox1)=>{const f=fr(s),m=(ox0+ox1)/2,[x,,z]=toWorld(s,m,0);sbox(roof,x,0,z,f.h,1.4,ox1-ox0,30,hex('#5a2a42'));
   for(let y=4;y<28;y+=5){const [bx,,bz]=toWorld(s-.8,m,0);sbox(roof,bx,y,bz,f.h,.3,ox1-ox0-1,1.2,hex('#ff5aa8',1.25));for(let o=ox0+2;o<ox1-1;o+=4){const w=toWorld(s-1,o,y+.6);G.st.push([w[0],w[1],w[2],hex('#ff3fb0'),.3,3.2]);}}
   const [rx,,rz]=toWorld(s-9,m,0);G.dec.push([rx,rz,f.h,ox1-ox0,14,hex('#ff3fb0'),.4]);
   W.obs.push({s0:s-1.2,s1:s+1.2,ox0,ox1,y0:0,y1:30,kind:'wall'});};
 sky(150,ALT0-1,ALT0+4);wall(300,-OXR-2,1);sky(395,ALT0+3,ALT0+7);wall(470,-1,OXR+2);sky(560,ALT0-2,ALT0+3);wall(600,-OXR-2,-2);
 /* zona industrial: tuberías a los lados, chimeneas y torretas */
 for(let i=662;i<1318;i+=3){const f=fr(i);for(const side of [-1,1]){const [x,,z]=toWorld(i,side*17.2,0);sbox(roof,x,1.6,z,f.h,3.2,.9,.9,hex(side>0?'#8a9aa8':'#b07a50'));if(i%30<3)sbox(roof,x,0,z,f.h,.5,.5,1.6,hex('#4a4446'));}}
 for(let s=730;s<1290;s+=rnd(26,40)){const n=Math.random()<.5?1:2;for(let i=0;i<n;i++){const ox=rnd(-OXR+2,OXR-2);const [x,,z]=toWorld(s,ox,0);const f=fr(s),top=ALT0+OYMAX+10;
   cyl(roof,x,z,1.8,0,top,hex('#9a8a84'),8);for(let y=6;y<top-2;y+=7)cyl(roof,x,z,1.95,y,y+1,hex('#d8d0c8'),8);cyl(roof,x,z,2,top-4,top-2.6,hex('#d23c3c'),8);
   W.chims.push({s,ox,y:top,pt:rnd(0,1)});G.dec.push([x,z,f.h,9,9,hex('#ff8a3a'),.25]);
   W.obs.push({s0:s-1.9,s1:s+1.9,ox0:ox-1.9,ox1:ox+1.9,y0:0,y1:60,kind:'chim'});}
  if(Math.random()<.55){const ox=rnd(-OXR+1,OXR-1),[x,,z]=toWorld(s+14,ox,0),f=fr(s+14);sbox(roof,x,0,z,f.h,6,6,5,hex('#5a5260'));sbox(roof,x,4.6,z,f.h,6.2,6.2,.4,hex('#e8c040'));W.turrets.push({s:s+14,ox,oy:5-ALT0+1,hp:3,fire:rnd(1,2.5),dead:false});}}
 /* mallas fusionadas */
 const fm=(t,ds)=>new T.MeshBasicMaterial({map:t,vertexColors:true,side:ds?T.DoubleSide:T.FrontSide});
 const stA=streetTex2(false),stB=streetTex2(true),rT=roofTex();
 /* túnel del metro: paredes, techo, raíles, luces, bocas y obstáculos */
 {const TM=new Merge(),y1=ALT0+OYMAX+2.5,step=3;
  for(let s=TUN0;s<TUN1;s+=step){const s2=Math.min(TUN1,s+step);const L0=toWorld(s,-15,0),L1=toWorld(s2,-15,0),R0=toWorld(s,15,0),R1=toWorld(s2,15,0);const u0=s*.06,u1=s2*.06;
   TM.quad([L0[0],0,L0[2]],[L1[0],0,L1[2]],[L1[0],y1,L1[2]],[L0[0],y1,L0[2]],[[.55,.5,.7],[.55,.5,.7],[1,1,1],[1,1,1]],[[u0,0],[u1,0],[u1,1],[u0,1]]);
   TM.quad([R1[0],0,R1[2]],[R0[0],0,R0[2]],[R0[0],y1,R0[2]],[R1[0],y1,R1[2]],[[.55,.5,.7],[.55,.5,.7],[1,1,1],[1,1,1]],[[u1,0],[u0,0],[u0,1],[u1,1]]);
   TM.quad([L0[0],y1,L0[2]],[L1[0],y1,L1[2]],[R1[0],y1,R1[2]],[R0[0],y1,R0[2]],[[.6,.6,.7],[.6,.6,.7],[.6,.6,.7],[.6,.6,.7]],[[u0,.05],[u1,.05],[u1,.15],[u0,.15]]);
   for(const ox of [-7.5,-4.5,4.5,7.5]){const a=toWorld(s,ox-.2,0),b=toWorld(s2,ox-.2,0),c=toWorld(s2,ox+.2,0),d=toWorld(s,ox+.2,0);roof.quad([a[0],.12,a[2]],[d[0],.12,d[2]],[c[0],.12,c[2]],[b[0],.12,b[2]],hex('#9aa4bc'));}
   if(Math.round(s)%12<3){for(const sd of [-1,1]){const w=toWorld(s,sd*14.6,ALT0+6);G.st.push([w[0],w[1],w[2],hex(Math.round(s)%24<3?'#ffb347':'#57d9ff'),.45,3.2]);}
    const c=toWorld(s,0,y1-.4);G.st.push([c[0],c[1],c[2],hex('#dff6ff'),.35,4]);}}
  const tt=canvasTex(64,64,(g,w,h)=>{g.fillStyle='#3a3650';g.fillRect(0,0,w,h);g.fillStyle='#2c2840';for(let x=0;x<w;x+=16)g.fillRect(x,0,2,h);g.fillRect(0,40,w,2);
   g.fillStyle='#57d9ff';g.fillRect(0,22,w,2);g.fillStyle='#8cf0ff';for(let x=4;x<w;x+=16)g.fillRect(x,22,6,1);for(let x=0;x<w;x+=8){g.fillStyle=x%16?'#e8c040':'#1d1a22';g.fillRect(x,58,8,6);}
   for(let i=0;i<30;i++){g.fillStyle='#46425e';g.fillRect(Math.random()*w|0,Math.random()*40|0,2,1);}},true);
  sc.add(TM.mesh(new T.MeshBasicMaterial({map:tt,vertexColors:true,side:T.DoubleSide})));
  /* bocas del túnel: un edificio que cruza la avenida */
  for(const [s0,k] of [[TUN0,1],[TUN1,-1]]){const f=fr(s0+k*6);for(const sd of [-1,1]){const c=toWorld(s0+k*6,sd*33,0);ob(MF[0],c[0],c[2],f.h,12,36,64,tints[1],hex('#8a84a0'));}
   const c=toWorld(s0+k*6,0,0);sbox(roof,c[0],y1,c[2],f.h,12,31,42,hex('#3a3450'));sbox(roof,c[0],y1+1,c[2],f.h,12.4,22,2.2,hex('#ff3fb0',1.3));
   for(let ox=-10;ox<=10;ox+=4){const w=toWorld(s0+k*.2,ox,y1+2.1);G.st.push([w[0],w[1],w[2],hex('#ff3fb0'),.4,5]);}}
  /* obstáculos: columnas, barreras y puertas */
  const pillar=(s0,ox)=>{const f=fr(s0),c=toWorld(s0,ox,0);for(let y=0;y<y1;y+=2.4)sbox(roof,c[0],y,c[2],f.h,3.6,3.6,2.4,hex(Math.round(y/2.4)%2?'#e8c040':'#2a2630'));
   W.obs.push({s0:s0-2,s1:s0+2,ox0:ox-2,ox1:ox+2,y0:0,y1:y1,kind:'pillar'});const w=toWorld(s0-1.9,ox,ALT0+4);G.st.push([w[0],w[1],w[2],hex('#ff5a5a'),.4,3]);};
  const bar=(s0,low)=>{const f=fr(s0),c=toWorld(s0,0,0),y0=low?0:ALT0+1.5,ya=low?ALT0-1.5:y1;sbox(roof,c[0],y0,c[2],f.h,1.6,30,ya-y0,hex('#4a4460'));
   const ye=low?ya-.5:y0;sbox(roof,c[0],ye,c[2],f.h,1.8,30,.5,hex('#ff3048',1.3));for(let ox=-12;ox<=12;ox+=4){const w=toWorld(s0-1,ox,ye+.25);G.st.push([w[0],w[1],w[2],hex('#ff3048'),.4,2.6]);}
   W.obs.push({s0:s0-.9,s1:s0+.9,ox0:-16,ox1:16,y0,y1:ya,kind:'bar',low});};
  const door=(s0,gx)=>{const f=fr(s0);for(const [a,b] of [[-15,gx-4],[gx+4,15]]){if(b-a<.5)continue;const c=toWorld(s0,(a+b)/2,0);sbox(roof,c[0],0,c[2],f.h,1.4,b-a,y1,hex('#6a6480'));
    W.obs.push({s0:s0-.8,s1:s0+.8,ox0:a,ox1:b,y0:0,y1:y1,kind:'door',gx});}
   for(const e of [gx-4,gx+4]){const c=toWorld(s0-.8,e,0);sbox(roof,c[0],0,c[2],f.h,.4,.4,y1,hex('#57d9ff',1.4));for(let y=2;y<y1;y+=4){const w=toWorld(s0-1,e,y);G.st.push([w[0],w[1],w[2],hex('#57d9ff'),.35,2.4]);}}};
  pillar(1452,0);bar(1505,true);door(1585,-6);bar(1705,false);pillar(1765,-7.5);pillar(1765,7.5);door(1805,5);bar(1865,true);door(1985,0);bar(2025,false);}
 sc.add(st.mesh(fm(stA)),st2.mesh(fm(stB)),MF[0].mesh(fm(texF[0])),MF[1].mesh(fm(texF[1])),MI.mesh(fm(texI)),roof.mesh(new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})),RT.mesh(fm(rT,1)));
 const na=neonAtlas();const sm=sign.mesh(new T.MeshBasicMaterial({map:na,vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide}));sm.renderOrder=3;sc.add(sm);
 for(const f of W.furn){G.st.push([f[0],f[1],f[2],hex('#ff9a40'),.5,f[3]*.8]);}
 sc.add(decalMesh(G.dec,SHT));
 /* pantallas gigantes animadas */
 W.scrT=[screenTex(0),screenTex(1)];for(const q of W.scr){const m=new T.Mesh(new T.PlaneGeometry(16,6),new T.MeshBasicMaterial({map:W.scrT[q.i],side:T.DoubleSide}));m.position.set(q.x,q.y+3.5,q.z);m.rotation.y=q.h+Math.PI;sc.add(m);
  G.st.push([q.x,q.y+3.5,q.z,hex(q.i?'#ff5ab8':'#8fe8ff'),.35,14]);}
 /* suelo base */
 const gt=groundTex();gt.repeat.set(300,300);const g=new T.Mesh(new T.PlaneGeometry(7200,7200),new T.MeshBasicMaterial({map:gt}));g.rotation.x=-Math.PI/2;g.position.y=-.05;sc.add(g);
 /* cielo: degradado, estrellas, luna y skyline lejano (sigue a la cámara) */
 const sky2=new T.Mesh(new T.SphereGeometry(900,24,16),new T.MeshBasicMaterial({vertexColors:true,side:T.BackSide,fog:false,depthWrite:false}));sky2.renderOrder=-2;
 {const pos=sky2.geometry.attributes.position,cols=[];const K=[[-1,'#2c1230'],[0,'#5a2440'],[.06,'#c2506a'],[.14,'#5a2a5c'],[.32,'#1e1238'],[1,'#0a0818']].map(([y,c])=>[y,hex(c)]);
  for(let i=0;i<pos.count;i++){const y=pos.getY(i)/900;let j=0;while(j<K.length-2&&y>K[j+1][0])j++;const t=clamp((y-K[j][0])/(K[j+1][0]-K[j][0]),0,1);cols.push(lerp(K[j][1][0],K[j+1][1][0],t),lerp(K[j][1][1],K[j+1][1][1],t),lerp(K[j][1][2],K[j+1][1][2],t));}
  sky2.geometry.setAttribute('color',new T.Float32BufferAttribute(cols,3));}
 sc.add(sky2);W.sky=sky2;
 {const sp=[];for(let i=0;i<320;i++){const a=Math.random()*Math.PI*2,y=rnd(.2,1);const r=Math.sqrt(1-y*y);sp.push(Math.cos(a)*r*850,y*850,Math.sin(a)*r*850);}
  const sg=new T.BufferGeometry();sg.setAttribute('position',new T.Float32BufferAttribute(sp,3));const stars=new T.Points(sg,new T.PointsMaterial({color:'#ffe8ff',size:1,sizeAttenuation:false,fog:false,depthWrite:false}));stars.renderOrder=-1;sky2.add(stars);}
 {const mo=new T.Mesh(new T.PlaneGeometry(260,260),new T.MeshBasicMaterial({map:moonTex(),transparent:true,fog:false,depthWrite:false}));const d=new T.Vector3(.5,.42,.75).normalize().multiplyScalar(780);mo.position.copy(d);mo.lookAt(0,0,0);mo.renderOrder=-1;sky2.add(mo);}
 {const M=new Merge();for(let a=0;a<Math.PI*2;a+=rnd(.035,.07)){const r=rnd(640,760),w=rnd(25,60),hh=rnd(110,240),x=Math.cos(a)*r,z=Math.sin(a)*r,h=Math.atan2(x,z);
   const c=hex(pick(['#2a1838','#301a3c','#26163a']));const lit=hex('#5a3a6a');const sh=Math.sin(h),ch=Math.cos(h);const P1=[x-ch*w/2,0,z+sh*w/2],P2=[x+ch*w/2,0,z-sh*w/2];
   M.quad([P1[0],-150,P1[2]],[P2[0],-150,P2[2]],[P2[0],hh-150,P2[2]],[P1[0],hh-150,P1[2]],[c,c,lit,lit],[[0,0],[w*.04,0],[w*.04,hh*.04],[0,hh*.04]]);}
  const sk=M.mesh(new T.MeshBasicMaterial({map:texF[0],vertexColors:true,fog:false,depthWrite:false,side:T.DoubleSide,transparent:true,opacity:.92}));sk.renderOrder=-1;sky2.add(sk);}
 /* focos que barren el cielo */
 W.beams=[];{const cg=new T.ConeGeometry(9,260,12,1,true);cg.rotateX(Math.PI);cg.translate(0,130,0);const pos=cg.attributes.position,c=[];for(let i=0;i<pos.count;i++){const t=pos.getY(i)/260;c.push(.75,.85,1,.22*(1-t)*(1-t));}
  cg.setAttribute('color',new T.Float32BufferAttribute(c,4));const bm=new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,fog:false});
  for(const s of [60,260,420,560,820,1050,1250]){for(const side of [-1,1]){if(Math.random()<.45)continue;const [x,,z]=toWorld(s,side*rnd(40,70),0);const m=new T.Mesh(cg,bm);m.position.set(x,0,z);m.renderOrder=4;sc.add(m);W.beams.push({m,ph:rnd(0,6),sp:rnd(.3,.6)});}}}
 /* balizas */
 const bg=new T.BoxGeometry(.9,.9,.9);W.beac=new T.InstancedMesh(bg,new T.MeshBasicMaterial({color:'#ff3048'}),W.beacons.length);const m=new T.Matrix4();
 W.beacons.forEach((b,i)=>{m.makeTranslation(b[0],b[1],b[2]);W.beac.setMatrixAt(i,m);});sc.add(W.beac);
 /* brillos fijos (farolas, neones, hornos) y brillos de balizas (parpadean juntos) */
 W.gStat=Pool(G.st.length+4,true,330);for(const q of G.st)W.gStat.add(q[0],q[1],q[2],q[3],q[4],q[5]);W.gStat.flush();
 W.gBeac=Pool(W.beacons.length+2,true,420);for(const b of W.beacons)W.gBeac.add(b[0],b[1],b[2],hex('#ff3048'),.8,5);W.gBeac.flush();
 /* torretas */
 const tv=new OVox();tv.box(-3,0,-3,3,2,3,'#6a3a48');tv.box(-2,3,-2,2,5,2,'#b03a48');tv.box(-1,4,2,1,4,6,'#3a3a48');tv.set(0,4,7,'#ff9a50',true);
 const tg=tv.mesh(T,.42);W.turretGeo=tg;W.turretGlow=glowLocal(tv,.42);for(const t of W.turrets){t.mesh=new T.Mesh(tg,new T.MeshBasicMaterial({vertexColors:true}));sc.add(t.mesh);}
 /* lluvia */
 {const n=260,pos=new Float32Array(n*6);W.rain={n,d:[],g:new T.BufferGeometry()};for(let i=0;i<n;i++)W.rain.d.push([rnd(-40,40),rnd(-10,40),rnd(-40,40)]);
  W.rain.g.setAttribute('position',new T.BufferAttribute(pos,3));W.rain.g.attributes.position.setUsage(T.DynamicDrawUsage);
  W.rain.m=new T.LineSegments(W.rain.g,new T.LineBasicMaterial({color:'#a8b8ff',transparent:true,opacity:.3,depthWrite:false,fog:false}));W.rain.m.frustumCulled=false;sc.add(W.rain.m);}
 /* brillos y humo dinámicos */
 W.gDyn=Pool(900,true,360);W.gSmk=Pool(420,false,300);
}
function gpart(L,s,ox,oy,o){if(L.length>700)return;L.push(Object.assign({s,ox,oy,vs:0,vx:0,vy:0,t:0,d:.5,s0:2,s1:4,c:[1,1,1],a:1,w:0},o));}
const FIRE=['#fff2b0','#ffd070','#ff9a3a','#ff5a2a'].map(c=>null);
function gfxInit(){const pal=['#fff2b0','#ffd070','#ff9a3a','#ff5a2a'];for(let i=0;i<4;i++)FIRE[i]=hex(pal[i]);
 const ov=OVoxOrion();const gl=glowLocal(ov,.26);const mz=Math.min(...gl.map(g=>g.z));S.noz=gl.filter(g=>g.z<=mz+1);
 const sg=new T.PlaneGeometry(1,1);sg.rotateX(-Math.PI/2);const shm=new T.MeshBasicMaterial({map:SHT,color:'#05020a',transparent:true,opacity:.6,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-6});
 S.shadow=new T.Mesh(sg,shm);S.shadow.renderOrder=1;F.sc.add(S.shadow);S.dsh=new T.InstancedMesh(sg,shm,30);S.dsh.count=0;S.dsh.renderOrder=1;F.sc.add(S.dsh);
 S.trail=[];S.gl=[];S.sm=[];W.pools=[W.gStat,W.gBeac,W.gDyn,W.gSmk];size();}
function gfxBoom(s,ox,oy,big){gpart(S.gl,s,ox,oy,{d:.22,s0:big?30:16,s1:big?40:22,c:hex('#fff0c8'),a:1});
 for(let i=0;i<(big?16:9);i++)gpart(S.gl,s,ox,oy,{vs:rnd(-9,9),vx:rnd(-9,9),vy:rnd(-3,10),d:rnd(.3,.65),s0:rnd(4,8),s1:1,c:FIRE[Math.floor(Math.random()*4)],a:.95});
 for(let i=0;i<(big?10:6);i++)gpart(S.sm,s,ox,oy,{vs:rnd(-3,3),vx:rnd(-3,3),vy:rnd(1,4),d:rnd(.9,1.7),s0:3,s1:rnd(8,12),c:hex(pick2(['#3a3040','#4a3a44','#2a2230'])),a:.7});}
function pick2(a){return a[Math.floor(Math.random()*a.length)];}
function gfxUpdate(dt,ss){
 for(const L of [S.gl,S.sm]){for(const p of L){p.t+=dt;p.s+=p.vs*dt+(p.w?0:S.v*dt*.6);p.ox+=p.vx*dt;p.oy+=p.vy*dt;if(!p.w)p.vy-=(L===S.gl?6:-1)*dt;}}
 S.gl=S.gl.filter(p=>p.t<p.d);S.sm=S.sm.filter(p=>p.t<p.d);
 for(const c of W.chims){if(c.s<ss-15||c.s>ss+170)continue;c.pt-=dt;if(c.pt<=0){c.pt=.16;gpart(S.sm,c.s,c.ox,c.y-ALT0+.5,{w:1,vs:rnd(1,4),vx:rnd(1,3),vy:rnd(3,5),d:rnd(2,3),s0:3,s1:rnd(10,14),c:hex(pick2(['#4a3e4a','#5a4a52','#3a3040'])),a:.42});}}
 for(const m of S.mis)gpart(S.sm,m.s,m.ox,m.oy,{d:.6,s0:1.4,s1:4,c:hex('#8a8090'),a:.5});}
let tmpV=null;
function gfxRender(dt,ss,sx,sy,sz,h){if(!tmpV)tmpV=new T.Vector3();const D=W.gDyn,M=W.gSmk;D.i=0;M.i=0;const t=S.t,top=S.top;
 W.gBeac.m.visible=W.beac.visible;
 /* sombras */
 S.shadow.position.set(sx,.06,sz);S.shadow.rotation.y=h;const hs=1+(sy-5)*.025;S.shadow.scale.set(5.5*hs,1,7*hs);S.shadow.material.opacity=.55;
 let n=0;for(const d of S.D){if(!d.mesh||n>=30)continue;const w=toWorld(d.s,d.ox,0);tmpM.makeScale(5,1,5);tmpM.setPosition(w[0],.06,w[2]);S.dsh.setMatrixAt(n++,tmpM);}
 for(const q of W.turrets){}S.dsh.count=n;S.dsh.instanceMatrix.needsUpdate=true;
 /* motor y estela */
 S.shipMesh.updateMatrixWorld(true);const fl=.85+Math.random()*.3,cur=[];
 for(const z of S.noz){tmpV.copy(z.p);S.shipMesh.localToWorld(tmpV);cur.push([tmpV.x,tmpV.y,tmpV.z]);}
 S.trail.unshift(cur);if(S.trail.length>14)S.trail.pop();
 if(S.shipMesh.visible){for(let k=S.trail.length-1;k>=0;k--){const f=1-k/14;for(const p of S.trail[k])D.add(p[0],p[1],p[2],k<2?[1,.9,.75]:[1,.5+.3*f,.25],.45*f*f+.06,(k<1?1.5*fl:1.1*f+.3));}
  for(const p of cur){D.add(p[0],p[1],p[2],[1,.65,.3],.45,1.7*fl);}}
 /* proyectiles */
 for(const b of S.bolts){const w=toWorld(b.s,b.ox,b.y);D.add(w[0],w[1],w[2],[.55,.95,1],.75,2.4);if(b.life<.05)D.add(w[0],w[1],w[2],[.85,1,1],.9,5);}
 for(const m of S.mis){const w=toWorld(m.s,m.ox,ALT0+m.oy);D.add(w[0],w[1],w[2],[1,.6,.25],1,4.5);}
 for(const b of S.kb){const w=toWorld(b.s,b.ox,top>.5?ALT0+S.oy:ALT0+b.oy);D.add(w[0],w[1],w[2],[1,.25,.75],.9,5.5);D.add(w[0],w[1],w[2],[1,.85,.95],.9,1.8);}
 /* ojos de drones, torretas, transporte guía */
 for(const d of S.D){if(!d.mesh)continue;d.mesh.updateMatrixWorld(true);for(const g of S.droneGlow){tmpV.copy(g.p);d.mesh.localToWorld(tmpV);D.add(tmpV.x,tmpV.y,tmpV.z,[1,.2,.3],.7+.3*Math.sin(t*12+d.ph),2.4);}}
 for(const q of W.turrets){if(q.dead||Math.abs(q.s-ss)>160)continue;q.mesh.updateMatrixWorld(true);const g=W.turretGlow[0];if(g){tmpV.copy(g.p);q.mesh.localToWorld(tmpV);D.add(tmpV.x,tmpV.y,tmpV.z,[1,.6,.3],.6+.4*Math.sin(t*8+q.s),3);}}
 if(S.guide.visible){S.guide.updateMatrixWorld(true);let i=0;for(const g of S.guideGlow){tmpV.copy(g.p);S.guide.localToWorld(tmpV);const ph=Math.sin(t*9-i*.7)*.5+.5;D.add(tmpV.x,tmpV.y,tmpV.z,g.c,.35+.5*ph,g.z<-11?4:2.4);i++;}}
 /* fuego en las chimeneas */
 for(const c of W.chims){if(c.s<ss-15||c.s>ss+200)continue;const w=toWorld(c.s,c.ox,c.y+.6);D.add(w[0],w[1],w[2],[1,.55,.2],.75+.25*Math.sin(t*17+c.s),6);D.add(w[0],w[1]+1,w[2],[1,.85,.5],.8,2.5);}
 /* partículas de explosión y humo */
 for(const p of S.gl){const w=toWorld(p.s,p.ox,ALT0+p.oy),k=p.t/p.d;D.add(w[0],w[1],w[2],p.c,p.a*(1-k),lerp(p.s0,p.s1,k));}
 for(const p of S.sm){const w=toWorld(p.s,p.ox,ALT0+p.oy),k=p.t/p.d;M.add(w[0],w[1],w[2],p.c,p.a*(1-k)*Math.min(1,k*6)*(top>.5?.75:1),lerp(p.s0,p.s1,k));}
 extraGlow(D);cityRender(D);D.flush();M.flush();
 /* focos, pantallas */
 for(const b of W.beams){b.m.rotation.z=Math.sin(t*b.sp+b.ph)*.5;b.m.rotation.x=Math.cos(t*b.sp*.8+b.ph)*.32;}
 for(let i=0;i<W.scrT.length;i++)W.scrT[i].offset.x=(t*.07+i*.3)%1;
 /* lluvia */
 const R=W.rain,cp=F.cam.position,a=R.g.attributes.position.array,fall=75*dt,yl=-Math.min(cp.y,70),B=45;
 for(let i=0;i<R.n;i++){const d=R.d[i];d[1]-=fall;let rx=d[0]-cp.x,ry=d[1]-cp.y,rz=d[2]-cp.z;
  if(rx<-B)d[0]+=2*B;else if(rx>B)d[0]-=2*B;if(rz<-B)d[2]+=2*B;else if(rz>B)d[2]-=2*B;if(ry<yl){d[1]=cp.y+rnd(0,12);}else if(ry>14)d[1]=cp.y+yl+rnd(0,8);
  a[i*6]=d[0];a[i*6+1]=d[1];a[i*6+2]=d[2];a[i*6+3]=d[0]+.25;a[i*6+4]=d[1]+2.6;a[i*6+5]=d[2]+.1;}
 R.g.attributes.position.needsUpdate=true;R.m.material.opacity=top>.5?.16:.28;}
/* ---------- nave, drones y proyectiles ---------- */
function buildActors(){const plainM=new T.MeshBasicMaterial({vertexColors:true});
 S.ship=new T.Group();const sm=new T.Mesh(OVoxOrion().mesh(T,.26),plainM);sm.position.y=-.7;S.ship.add(sm);S.shipMesh=sm;
 F.sc.add(S.ship);
 const dv=new OVox();for(let x=-3;x<=3;x++)for(let z=-3;z<=3;z++)if(x*x+z*z<=10)dv.box(x,1,z,x,2,z,'#2e2838');dv.box(-1,3,-1,1,3,1,'#4a3e5c');
 for(const [x,z] of [[-5,-5],[5,-5],[-5,5],[5,5]]){dv.box(x-1,2,z-1,x+1,2,z+1,'#55506a');dv.set(Math.sign(x)*3,2,Math.sign(z)*3,'#55506a');dv.set(Math.sign(x)*4,2,Math.sign(z)*4,'#55506a');}
 dv.box(-1,1,3,1,2,4,'#ff2a5c',true);S.droneGeo=dv.mesh(T,.34);S.droneGlow=glowLocal(dv,.34).slice(0,2);
 S.boltMesh=new T.InstancedMesh(new T.BoxGeometry(.35,.35,2.6),new T.MeshBasicMaterial({color:'#9ff6ff'}),160);S.boltMesh.count=0;F.sc.add(S.boltMesh);
 S.kbMesh=new T.InstancedMesh(new T.BoxGeometry(1,1,1),new T.MeshBasicMaterial({color:'#ff3fb0'}),120);S.kbMesh.count=0;F.sc.add(S.kbMesh);
 S.fxMesh=new T.InstancedMesh(new T.BoxGeometry(1,1,1),new T.MeshBasicMaterial({vertexColors:false,color:'#ffffff'}),300);S.fxMesh.instanceColor=new T.InstancedBufferAttribute(new Float32Array(900),3);S.fxMesh.count=0;F.sc.add(S.fxMesh);
 S.plainM=plainM;
 const tv=new OVox();for(let z=-12;z<=12;z++){const hw=z>8?Math.max(1,12-z):5;for(let x=-hw;x<=hw;x++)for(let y=0;y<=3;y++)tv.set(x,y,z,y===3?'#5c4e78':'#3a3050');}
 for(let x=-12;x<=12;x++)for(let z=-6;z<=2;z++)if(Math.abs(x)>5&&z<=2-Math.floor((Math.abs(x)-5)*.4))tv.set(x,1,z,'#433860');
 for(let z=-10;z<=8;z+=3){tv.set(-5,2,z,'#ff3fb0',true);tv.set(5,2,z,'#ff3fb0',true);}tv.box(-2,4,-4,2,6,2,'#6e5e94');tv.box(-1,5,2,1,5,2,'#ff7ad0',true);
 for(const x of [-3,0,3]){tv.box(x-1,1,-13,x+1,2,-13,'#ffb347',true);}
 S.guide=new T.Mesh(tv.mesh(T,.5),plainM);F.sc.add(S.guide);S.guideGlow=glowLocal(tv,.5);}
/* ---------- estado ---------- */
function fresh(){return{t:0,s:2,v:SPD,ox:0,oy:0,tox:0,toy:0,ds:0,vox:0,hull:100,inv:1.5,roll:0,rollCd:0,rollDir:1,fireT:0,misCd:0,locks:[],lockT:0,od:0,odT:0,slow:0,trauma:0,
 D:[],bolts:[],kb:[],mis:[],parts:[],kills:0,dodges:0,hits:0,retries:2,done:false,endT:0,fail:false,score:0,modeK:0,mode:'chase',banner:'',bannerSub:'',bannerT:0,talk:null,talkT:0,queue:[],said:{},spawnT:2,trains:[],rings:[],boss:null,cock:0};}
function say(w,t,d=3.6){S.queue.push([w,t,d]);}
function banner(t,sub,d=2.2){S.banner=t;S.bannerSub=sub||'';S.bannerT=d;}
function kick(tr){S.trauma=Math.min(1,S.trauma+tr);if(tr>.4)try{(!window.ORIONFX||window.ORIONFX.vibOn())&&navigator.vibrate&&navigator.vibrate(30);}catch(e){}}
function burst(s,ox,oy,n,col,sp){for(let i=0;i<n;i++)S.parts.push({s,ox,oy,vs:rnd(-sp,sp),vx:rnd(-sp,sp),vy:rnd(-sp*.6,sp),t:0,d:rnd(.35,.8),c:new T.Color(col[Math.floor(Math.random()*col.length)]),z:rnd(.5,1.4)});}
function boom(s,ox,oy,big){gfxBoom(s,ox,oy,big);burst(s,ox,oy,big?40:16,['#fff2b0','#ffb347','#ff6a3a','#5a4a5a'],big?14:8);sfx(big?'explodeBig':'explode',big?.9:.6);kick(big?.5:.2);}
/* ---------- audio ---------- */
let AC=null;const BUF={},REQ={},lastS={};
function acInit(){try{if(!AC)AC=new (window.AudioContext||window.webkitAudioContext)();if(AC.state!=='running')AC.resume();}catch(e){AC=null;}
 if(AC)for(const n of ['gun','hit','explode','explodeBig','missile','lock','dash','parry','radio','power','klaxon','bossWarn'])if(!REQ[n]){REQ[n]=1;fetch('assets/sfx/'+n+'.mp3').then(r=>r.ok?r.arrayBuffer():null).then(x=>{if(x)AC.decodeAudioData(x,b=>{BUF[n]=b;},()=>{});}).catch(()=>{});}}
function sfx(n,v=.6,gap=45){const now=performance.now();if(now-(lastS[n]||0)<gap)return;lastS[n]=now;if(!AC||!BUF[n])return;try{const s=AC.createBufferSource(),g=AC.createGain();s.buffer=BUF[n];g.gain.value=v;s.connect(g);g.connect(AC.destination);s.start();}catch(e){}}
let MUS=null;function music(k){try{if(MUS){MUS.pause();MUS=null;}if(!k)return;MUS=new Audio('assets/music/'+k+'.mp3');MUS.loop=true;MUS.volume=.45;MUS.play().catch(()=>{});}catch(e){}}
/* ---------- entrada ---------- */
function onKey(e,d){if(!F.on)return;const c=e.code;if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(c))e.preventDefault();F.keys[c]=d;
 if(d&&(c==='Space'||c==='ShiftLeft'))F.dodgeQ=.2;if(c==='KeyX'||c==='KeyK')F.misHeld=d;if(d&&(c==='KeyP'||c==='Escape'))F.paused=!F.paused;}
addEventListener('keydown',e=>onKey(e,true));addEventListener('keyup',e=>onKey(e,false));
/* ---------- DOM ---------- */
const CSS=`#v157 .q7-btns button{border-radius:50%!important;clip-path:none!important}#v157 .q7-btns .q7-big{background:radial-gradient(circle at 40% 35%,#ff8a4c,#a9281b)!important;box-shadow:0 0 0 3px #ffe0a8!important}#v157 .q7-post{position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse at center,rgba(0,0,0,0) 58%,rgba(12,4,22,.5) 100%),repeating-linear-gradient(0deg,rgba(0,0,0,.07) 0 1px,transparent 1px 3px)}#v157{position:fixed;inset:0;z-index:9500;background:#0b0912;touch-action:none;user-select:none;-webkit-user-select:none;font-family:OrionUI,Arial,sans-serif}#v157[hidden]{display:none}
#v157 canvas{position:absolute;inset:0;width:100%!important;height:100%!important;image-rendering:pixelated;display:block}
#v157 .q7-hud{position:absolute;left:max(10px,env(safe-area-inset-left));top:max(8px,env(safe-area-inset-top));background:rgba(6,10,24,.72);padding:6px 10px;font:700 11px OrionUI,Arial;color:#8dffb0;min-width:190px;pointer-events:none}
#v157 .q7-bar{height:7px;background:#2b3550;margin:3px 0 5px}#v157 .q7-bar i{display:block;height:100%;background:#8dffb0}#v157 .q7-bar.q7-o i{background:#57d9ff}
#v157 .q7-prog{position:absolute;left:50%;top:max(8px,env(safe-area-inset-top));transform:translateX(-50%);width:min(40vw,360px);background:rgba(6,10,24,.72);padding:5px 10px;text-align:center;font:italic 900 12px OrionDisplay,Impact;color:#ffd76a;pointer-events:none}
#v157 .q7-prog .q7-bar i{background:#ffd76a}
#v157 .q7-top{position:absolute;top:max(8px,env(safe-area-inset-top));right:max(10px,env(safe-area-inset-right));display:flex;gap:8px}
#v157 button{font:800 13px OrionUI,Arial,sans-serif;color:#f6efe0;background:linear-gradient(166deg,#33456a,#0f182b);border:0;min-width:44px;min-height:44px;padding:8px 12px;touch-action:none;clip-path:polygon(8px 0,100% 0,100% calc(100% - 8px),calc(100% - 8px) 100%,0 100%,0 8px)}
#v157 .q7-btns{position:absolute;right:max(14px,env(safe-area-inset-right));bottom:max(14px,env(safe-area-inset-bottom));display:flex;gap:12px;align-items:flex-end}
#v157 .q7-btns .q7-big{min-width:96px;min-height:96px;border-radius:50%;clip-path:none;background:radial-gradient(circle at 40% 35%,#ff8a4c,#a9281b);font:italic 900 15px OrionDisplay,Impact,sans-serif;box-shadow:0 0 0 3px #ffe0a8}
#v157 .q7-btns [data-a=mis]{min-width:68px;min-height:68px;border-radius:50%;clip-path:none;opacity:.88}
body:not(.v73-touch) #v157 .q7-btns{display:none}
#v157 .q7-radio{position:absolute;left:max(10px,env(safe-area-inset-left));bottom:max(10px,env(safe-area-inset-bottom));width:min(38vw,360px);display:flex;gap:7px;background:rgba(8,12,26,.8);border-left:3px solid #ffb45e;padding:4px 7px;color:#fff;font:500 12px/1.25 OrionUI,Arial;pointer-events:none}
#v157 .q7-radio[hidden]{display:none}#v157 .q7-radio img{width:34px;height:34px;object-fit:cover}#v157 .q7-radio b{display:block;color:#ffd76a;font-size:12px}
#v157 .q7-ban{position:absolute;left:0;right:0;top:30%;text-align:center;pointer-events:none;color:#fff3dc;font:italic 900 clamp(26px,6vw,46px)/1.05 OrionDisplay,Impact,sans-serif;text-shadow:0 3px 0 #0a0612,0 0 12px rgba(0,0,0,.6)}
#v157 .q7-ban small{display:block;font:700 clamp(12px,2.4vw,17px) OrionUI,Arial;color:#8dffd8;margin-top:6px}
#v157 .q7-hint{position:absolute;right:12px;bottom:8px;color:rgba(220,235,255,.7);font:600 11px OrionUI,Arial;pointer-events:none}body.v73-touch #v157 .q7-hint{display:none}
#v157 .q7-pausa{position:absolute;inset:0;background:rgba(4,6,14,.72);display:grid;place-content:center;gap:12px;text-align:center}#v157 .q7-pausa[hidden]{display:none}#v157 .q7-pausa b{font:italic 900 44px OrionDisplay,Impact;color:#fff3dc}
#v157 .q7-ld{position:absolute;inset:0;display:grid;place-content:center;text-align:center;gap:8px;background:#0b0912;color:#f6efe0}#v157 .q7-ld[hidden]{display:none}#v157 .q7-ld b{font:italic 900 30px OrionDisplay,Impact;color:#ffd76a}
#v157 .q7-flash{position:absolute;inset:0;pointer-events:none;background:#ff4060;opacity:0}
#v157 .cock{pointer-events:none;opacity:0}#v157 .q7-boss{position:absolute;left:50%;top:calc(max(8px,env(safe-area-inset-top)) + 44px);transform:translateX(-50%);width:min(52vw,420px);background:rgba(20,6,18,.74);padding:4px 10px;text-align:center;font:italic 900 11px OrionDisplay,Impact;color:#ff7ab8;pointer-events:none}#v157 .q7-boss[hidden]{display:none}#v157 .q7-boss .q7-bar i{background:#ff4a8a}`;
function dom(){if(F.root)return;const r=document.createElement('section');r.id='v157';r.hidden=true;
 r.innerHTML='<canvas class="cock"></canvas><div class="q7-post"></div><div class="q7-hud"><span>CASCO</span><div class="q7-bar"><i data-h="hull"></i></div><span data-h="odl">SOBRECARGA</span><div class="q7-bar q7-o"><i data-h="od"></i></div></div>'
 +'<div class="q7-prog"><span data-h="ptxt">AVENIDA</span><div class="q7-bar"><i data-h="prog"></i></div></div>'
 +'<div class="q7-top"><button type="button" data-a="pause" aria-label="Pausa">❚❚</button><button type="button" data-a="exit" aria-label="Salir">✕</button></div>'
 +'<div class="q7-btns"><button type="button" data-a="mis">MISIL</button><button type="button" data-a="dodge" class="q7-big">ESQUIVA</button></div>'
 +'<div class="q7-radio" hidden><img alt=""><div><b></b><span></span></div></div><div class="q7-ban" hidden></div><div class="q7-flash"></div><div class="q7-boss" hidden><b data-h="bname">TRANSMISOR DEL CORO</b><div class="q7-bar"><i data-h="bhp"></i></div></div>'
 +'<div class="q7-hint">Mover WASD o flechas · ESQUIVA espacio · MISIL mantén X · P pausa</div>'
 +'<div class="q7-pausa" hidden><b>PAUSA</b><button type="button" data-a="resume">Continuar</button><button type="button" data-a="quit">Abandonar</button></div>'
 +'<div class="q7-ld"><small>MISIÓN 03B</small><b>CAÑÓN DE NEO ALBA</b><span>Levantando la ciudad…</span></div>';
 document.body.appendChild(r);F.root=r;const st=document.createElement('style');st.textContent=CSS;document.head.appendChild(st);
 for(const e of r.querySelectorAll('[data-h]'))F.hud[e.dataset.h]=e;F.hud.radio=r.querySelector('.q7-radio');F.hud.ban=r.querySelector('.q7-ban');F.hud.flash=r.querySelector('.q7-flash');F.hud.boss=r.querySelector('.q7-boss');F.cockC=r.querySelector('.cock');
 /* arrastre relativo: la nave sigue al dedo, sin inercia */
 r.addEventListener('pointerdown',e=>{const b=e.target.closest('button');if(b){e.preventDefault();const a=b.dataset.a;
   if(a==='dodge')F.dodgeQ=.2;else if(a==='mis')F.misHeld=true;else if(a==='pause'||a==='resume')F.paused=!F.paused;else if(a==='exit'||a==='quit')end(false);return;}
  if(!S)return;F.drag={id:e.pointerId,x:e.clientX,y:e.clientY,ox:S.tox,oy:S.toy};try{r.setPointerCapture(e.pointerId);}catch(_){}});
 r.addEventListener('pointermove',e=>{const d=F.drag;if(!d||d.id!==e.pointerId||!S)return;const k=(2*OXR)/(Math.min(innerWidth,innerHeight*1.6)*.55);
  S.tox=clamp(d.ox+(e.clientX-d.x)*k,-OXR,OXR);S.toy=clamp(d.oy-(e.clientY-d.y)*k,OYMIN,OYMAX);});
 const up=e=>{if(F.drag&&F.drag.id===e.pointerId)F.drag=null;const b=e.target.closest&&e.target.closest('button');if(b&&b.dataset.a==='mis')F.misHeld=false;};
 r.addEventListener('pointerup',up);r.addEventListener('pointercancel',up);addEventListener('resize',size);}
function drawCock(){const c=F.cockC;if(!c)return;const w=Math.max(160,Math.round(innerWidth/4)),h=Math.max(90,Math.round(innerHeight/4));c.width=w;c.height=h;const g=c.getContext('2d');g.clearRect(0,0,w,h);
 const poly=(pts,col)=>{g.fillStyle=col;g.beginPath();g.moveTo(pts[0][0]*w,pts[0][1]*h);for(const p of pts.slice(1))g.lineTo(p[0]*w,p[1]*h);g.closePath();g.fill();};
 poly([[0,0],[1,0],[1,.06],[.7,.1],[.3,.1],[0,.06]],'#1c1828');poly([[0,.06],[.3,.1],[.7,.1],[1,.06],[1,.075],[.7,.115],[.3,.115],[0,.075]],'#3a3450');
 for(const sd of [0,1]){const X=x=>sd?1-x:x;poly([[X(0),.06],[X(.06),.06],[X(.24),1],[X(0),1]],'#1c1828');poly([[X(.06),.06],[X(.075),.06],[X(.255),1],[X(.24),1]],'#3a3450');}
 poly([[0,1],[1,1],[1,.86],[.72,.8],[.28,.8],[0,.86]],'#15121f');poly([[.28,.8],[.72,.8],[.72,.815],[.28,.815]],'#4a4466');
 g.fillStyle='#0e2a2e';g.fillRect(w*.33,h*.84,w*.1,h*.1);g.fillRect(w*.57,h*.84,w*.1,h*.1);g.fillStyle='#39f2d4';for(let i=0;i<5;i++)g.fillRect(w*.34+i*w*.018,h*.9-i*h*.008,w*.01,h*.03+i*h*.008);
 g.strokeStyle='#57d9ff';g.lineWidth=1;g.beginPath();g.arc(w*.62,h*.89,h*.04,0,7);g.stroke();g.fillStyle='#ff4a5a';g.fillRect(w*.63,h*.875,2,2);
 for(let i=0;i<8;i++){g.fillStyle=i%3?'#ffb347':'#8dffb0';g.fillRect(w*.45+i*w*.014,h*.86,2,2);}
 g.strokeStyle='rgba(141,255,216,.8)';g.beginPath();g.moveTo(w*.5-6,h*.5);g.lineTo(w*.5-2,h*.5);g.moveTo(w*.5+2,h*.5);g.lineTo(w*.5+6,h*.5);g.moveTo(w*.5,h*.5-6);g.lineTo(w*.5,h*.5-2);g.moveTo(w*.5,h*.5+2);g.lineTo(w*.5,h*.5+6);g.stroke();}
function size(){if(!F.ren)return;drawCock();const w=innerWidth,h=innerHeight;F.k=Math.max(1.25,h/(F.tgtH||260));F.ren.setPixelRatio(1);F.ren.setSize(Math.ceil(w/F.k),Math.ceil(h/F.k),false);postSize(Math.ceil(w/F.k),Math.ceil(h/F.k));F.cam.aspect=w/h;F.cam.updateProjectionMatrix();F.psc=(Math.ceil(h/F.k)/2)/Math.tan(29*Math.PI/180);if(W&&W.pools)for(const q of W.pools)q.mat.uniforms.sc.value=F.psc;}
function glOK(){try{const c=document.createElement('canvas');return !!(c.getContext('webgl2')||c.getContext('webgl'));}catch(e){return false;}}
function ldBack(txt){const ld=F.root.querySelector('.q7-ld');ld.hidden=false;let b=ld.querySelector('[data-back]');if(!b){b=document.createElement('button');b.type='button';b.dataset.back='1';b.style.cssText='margin:14px auto 0;padding:12px 22px;font:700 15px OrionUI,Arial,sans-serif;background:#e0572f;color:#fff;border:0;border-radius:10px;cursor:pointer;pointer-events:auto';b.addEventListener('pointerdown',ev=>ev.stopPropagation());b.onclick=()=>end(false,true);ld.appendChild(b);}b.textContent=txt;}
function failGL(e){if(!F.on)return;try{console.warn('ORION 3D',e);}catch(_){}F.err=true;cancelAnimationFrame(F.raf);const sp=F.root.querySelector('.q7-ld').querySelector('span');if(sp)sp.textContent='Este navegador no ha podido arrancar los gráficos 3D (WebGL). Activa la aceleración por hardware o prueba otro navegador.';ldBack('Volver al menú');}
addEventListener('keydown',e=>{if(e.code==='Escape'&&F.on&&F.root&&!F.root.querySelector('.q7-ld').hidden){e.preventDefault();end(false,true);}});
function needThree(cb){F.err=false;{const ld=F.root.querySelector('.q7-ld'),b=ld.querySelector('[data-back]');if(b)b.remove();}clearTimeout(F.ldT);F.ldT=setTimeout(()=>{if(F.on&&!F.err&&!F.root.querySelector('.q7-ld').hidden)ldBack('Tarda demasiado · volver al menú');},15000);
 const run=()=>{if(!F.on)return;if(!glOK()){failGL('sin WebGL');return;}try{cb();}catch(e){failGL(e);}};if(window.THREE){T=window.THREE;run();return;}const s=document.createElement('script');s.src=BASE+'three.min.js';s.onload=()=>{T=window.THREE;run();};s.onerror=()=>failGL('three.min.js');document.head.appendChild(s);}
/* ---------- ciclo ---------- */
function launch(opt,cb){dom();F.cb=cb||null;F.on=true;F.paused=false;F.keys={};F.drag=null;F.misHeld=false;F.root.hidden=false;F.root.querySelector('.q7-ld').hidden=false;acInit();
 needThree(()=>{if(!F.on)return;
  if(!F.ren){F.ren=new T.WebGLRenderer({antialias:false,powerPreference:'high-performance'});F.cv=F.ren.domElement;F.root.insertBefore(F.cv,F.root.firstChild);postInit();}
  F.sc=new T.Scene();F.sc.fog=new T.Fog('#4e2140',60,310);F.cam=new T.PerspectiveCamera(58,innerWidth/innerHeight,.3,1200);size();
  S=fresh();buildWorld();buildActors();gfxInit();cityInit();
  F.root.querySelector('.q7-ld').hidden=true;music('city');banner('MISIÓN 03B','CAÑÓN DE NEO ALBA',2.6);
  say('mara','El transmisor del Coro huye por la avenida. Síguelo, Orion.');
  say('nilo','Arrastra el dedo y la ORION lo sigue. Pasarelas: pasa por debajo o por encima. Vallas rosas: cambia de lado.',4.6);
  F.last=0;cancelAnimationFrame(F.raf);F.raf=requestAnimationFrame(loop);});return true;}
function loop(t){if(!F.on)return;F.raf=requestAnimationFrame(loop);let dt=F.last?Math.min(.05,(t-F.last)/1000):1/60;F.last=t;
 if(document.body.classList.contains('v154Need'))F.paused=true;F.root.querySelector('.q7-pausa').hidden=!F.paused;
 if(!F.paused){const sl=S.slow>0?.35:1;S.slow=Math.max(0,S.slow-dt);update(dt*sl,dt);}
 render(dt);hud(dt);
 /* resolución adaptativa: si el móvil no llega a 60 fps baja el detalle, y lo recupera si va sobrado */
 F.ft=F.ft?lerp(F.ft,dt,.06):dt;F.qT=(F.qT||0)+dt;
 if(F.qT>1.2){if(F.ft>.021&&(F.tgtH||260)>176){F.tgtH=(F.tgtH||260)-28;F.qT=0;size();}else if(F.ft<.0172&&(F.tgtH||260)<260&&F.qT>4){F.tgtH+=14;F.qT=0;size();}}}
function modeAt(s){let a=MODES[0],b=MODES[MODES.length-1];for(let i=0;i<MODES.length-1;i++)if(s>=MODES[i].s&&s<MODES[i+1].s){a=MODES[i];b=MODES[i+1];break;}
 if(a.m===b.m)return[a.m,a.m,0];return[a.m,b.m,smooth(clamp((s-a.s)/(b.s-a.s),0,1))];}
function update(dt,raw){S.t+=dt;S.bannerT-=raw;S.talkT-=raw;S.trauma=Math.max(0,S.trauma-raw*1.8);S.inv=Math.max(0,S.inv-dt);S.roll=Math.max(0,S.roll-dt);S.rollCd=Math.max(0,S.rollCd-dt);S.misCd=Math.max(0,S.misCd-dt);S.odT=Math.max(0,S.odT-dt);F.dodgeQ=Math.max(0,F.dodgeQ-raw);
 if(S.talkT<=0&&S.queue.length){const q=S.queue.shift();S.talk={who:q[0],text:q[1]};S.talkT=q[2];sfx('radio',.3,300);}
 if(F.bot)bot();
 const [m0,m1,mk]=modeAt(S.s);const top=(m0==='top'?1-mk:0)+(m1==='top'?mk:0);S.top=top;
 if(m1==='top'&&!S.said.top&&mk>0){S.said.top=1;banner('ZONA INDUSTRIAL','vista cenital',2.2);say('mara','Chimeneas en tu ruta y torretas en los tejados. Desde arriba se ve todo: esquiva y dispara.');}
 if(S.s>1330&&!S.said.tun0){S.said.tun0=1;say('mara','El transmisor se mete en el túnel del metro. Entra tras él: desde la cabina verás mejor.',4);}
 if(S.s>TUN0&&!S.said.tun){S.said.tun=1;banner('TÚNEL DEL METRO','vista de cabina',2.2);say('nilo','Columnas, barreras y puertas: busca el hueco. Si suena la bocina, cambia de carril.',4.6);}
 for(const ts of [1660,1945])if(S.s>ts-290&&!S.said['tr'+ts]){S.said['tr'+ts]=1;const side=ts===1660?1:-1;S.trains.push({s:ts+40,side,len:40});sfx('klaxon',.5,200);banner('¡TREN!','cambia de carril',1.4);}
 if(S.s>BOSS0&&!S.said.boss){S.said.boss=1;spawnBoss();}
 S.cock=(m0==='cock'?1-mk:0)+(m1==='cock'?mk:0);
 /* teclado */
 const k=F.keys;let kx=0,ky=0;if(k.ArrowLeft||k.KeyA)kx-=1;if(k.ArrowRight||k.KeyD)kx+=1;if(k.ArrowUp||k.KeyW)ky+=1;if(k.ArrowDown||k.KeyS)ky-=1;
 if(kx||ky){S.tox=clamp(S.tox+kx*28*raw,-OXR,OXR);S.toy=clamp(S.toy+ky*20*raw,OYMIN,OYMAX);}
 /* trenes en sentido contrario */
 for(const tr of S.trains){tr.s-=55*dt;const d=tr.s-(S.s+S.ds);if(Math.abs(d)<tr.len/2+1.5&&S.ox*tr.side>-2.5&&ALT0+S.oy<15&&S.inv<=0){hurt(25,'¡TREN!');S.inv=1.2;}if(d<-60)tr.dead=true;}
 S.trains=S.trains.filter(t=>!t.dead);
 /* avance y posición: en cenital, «arriba» adelanta en vez de subir */
 S.v=lerp(S.v,SPD*(S.odT>0?1.2:1),dt*2);S.s+=S.v*dt;
 const px=S.ox,py=S.oy;S.ox=lerp(S.ox,S.tox,Math.min(1,dt*14));
 const wantOy=lerp(S.toy,0,top),wantDs=lerp(0,S.toy*1.6,top);S.oy=lerp(S.oy,wantOy,Math.min(1,dt*14));S.ds=lerp(S.ds,wantDs,Math.min(1,dt*10));
 S.vox=(S.ox-px)/Math.max(.001,dt);
 if(F.dodgeQ>0&&S.roll<=0&&S.rollCd<=0)dodge();
 const ss=S.s+S.ds,sy=ALT0+S.oy;
 /* choques */
 if(S.roll<=0&&S.inv<=0)for(const o of W.obs){if(ss>o.s0-1&&ss<o.s1+1&&S.ox>o.ox0-1.2&&S.ox<o.ox1+1.2&&sy>o.y0-.8&&sy<o.y1+.8){hurt(20,{sky:'¡PASARELA!',wall:'¡VALLA!',chim:'¡CHIMENEA!',pillar:'¡COLUMNA!',bar:'¡BARRERA!',door:'¡PUERTA!'}[o.kind]||'¡CHOQUE!');S.inv=1.1;break;}}
 /* disparo automático */
 S.fireT-=dt;if(S.fireT<=0&&S.roll<=0){S.fireT=S.odT>0?.07:.12;for(const o of [-1.4,1.4])S.bolts.push({s:ss+3,ox:S.ox+o,oy:S.oy,y:sy,life:0});sfx('gun',.13,70);}
 for(const b of S.bolts){b.life+=dt;b.s+=190*dt;if(b.life>1.4)b.dead=true;
  for(const d of S.D)if(!b.dead&&d.hp>0&&Math.abs(b.s-d.s)<2.4&&Math.abs(b.ox-d.ox)<2.4&&(top>.5||Math.abs(b.y-(ALT0+d.oy))<2.6)){b.dead=true;d.hp--;d.hit=.08;gpart(S.gl,b.s,b.ox,b.y-ALT0,{d:.12,s0:6,s1:1,c:[.85,1,1],a:1});if(d.hp<=0)kill(d);}
  for(const q of W.turrets)if(!b.dead&&!q.dead&&top>.5&&Math.abs(b.s-q.s)<2.6&&Math.abs(b.ox-q.ox)<3){b.dead=true;q.hp--;if(q.hp<=0){q.dead=true;q.mesh.visible=false;kill(q,true);}}
  for(const o of W.obs)if(!b.dead&&b.s>o.s0&&b.s<o.s1&&b.ox>o.ox0&&b.ox<o.ox1&&b.y>o.y0&&b.y<o.y1){b.dead=true;}
  const B=S.boss;if(B&&!B.dead&&!b.dead){for(const p of B.parts){if(p.gone)continue;if(Math.abs(b.s-p.s)<3&&Math.abs(b.ox-p.ox)<p.r&&Math.abs(b.y-(ALT0+p.oy))<p.r){b.dead=true;partHit(p,1);break;}}
   if(!b.dead&&Math.abs(b.s-B.s)<20&&Math.abs(b.ox-B.ox)<15&&Math.abs(b.y-(ALT0+B.oy+3.4))<4.5){b.dead=true;gpart(S.gl,b.s,b.ox,b.y-ALT0,{d:.1,s0:4,s1:1,c:[1.4,1.3,1.6],a:.8});}}}
 S.bolts=S.bolts.filter(b=>!b.dead);
 /* misiles */
 if(F.misHeld&&S.misCd<=0){S.lockT-=dt;if(S.lockT<=0&&S.locks.length<3){S.lockT=.22;const c=[...S.D.filter(d=>d.hp>0),...W.turrets.filter(q=>!q.dead&&q.s>ss&&q.s<ss+90),...(S.boss&&!S.boss.dead?S.boss.parts.filter(p=>!p.gone&&!p.shield):[])].filter(q=>!S.locks.includes(q)).sort((a,b)=>Math.abs(a.s-ss)-Math.abs(b.s-ss))[0];if(c){S.locks.push(c);sfx('lock',.4,60);}}}
 if(!F.misHeld&&S.locks.length){for(const q of S.locks)S.mis.push({s:ss,ox:S.ox,oy:S.oy,q,t:0});S.locks=[];S.misCd=2;sfx('missile',.6);}
 for(const m of S.mis){m.t+=dt;const q=m.q,k2=Math.min(1,dt*5);m.s=lerp(m.s,q.s,k2)+S.v*dt;m.ox=lerp(m.ox,q.ox,k2);m.oy=lerp(m.oy,q.oy,k2);
  if(Math.abs(m.s-q.s)<2.5||m.t>1.6){m.dead=true;if(q.isPart){partHit(q,5);}else if(q.hp>0){q.hp=0;if(q.mesh&&q.fire!==undefined&&q.ox!==undefined&&W.turrets.includes(q)){q.dead=true;q.mesh.visible=false;kill(q,true);}else kill(q);}}}
 S.mis=S.mis.filter(m=>!m.dead);
 /* drones */
 S.spawnT-=dt;if(S.spawnT<=0&&!S.done&&!S.boss){S.spawnT=top>.5?rnd(1.6,2.6):rnd(1.3,2.2);const n=Math.random()<.4?2:1;for(let i=0;i<n;i++)S.D.push({s:ss+(top>.5?60:95),ox:rnd(-OXR+2,OXR-2),oy:top>.5?0:rnd(OYMIN+2,OYMAX-1),hp:3,ph:rnd(0,6),fire:rnd(1,1.8),hit:0,vs:S.v*rnd(.45,.6)});}
 for(const d of S.D){d.ph+=dt;d.s+=d.vs*dt;d.ox=clamp(d.ox+Math.sin(d.ph*1.5)*7*dt,-OXR,OXR);d.hit=Math.max(0,d.hit-dt);d.fire-=dt;
  if(d.fire<=0&&d.s>ss+16){d.fire=rnd(1.6,2.4);const dist=d.s-ss,tt=dist/(S.v*0.2+40);S.kb.push({s:d.s,ox:d.ox,oy:d.oy,vs:-40+S.v,vox:(S.ox-d.ox)/tt,voy:(S.oy-d.oy)/tt,t:0});sfx('gun',.2,80);}
  if(!d.mesh){d.mesh=new T.Mesh(S.droneGeo,S.plainM);F.sc.add(d.mesh);}}
 for(const d of S.D)if(d.hp<=0||d.s<ss-12){if(d.mesh){F.sc.remove(d.mesh);d.mesh=null;}d.gone=true;}S.D=S.D.filter(d=>!d.gone);
 /* torretas */
 for(const q of W.turrets){if(q.dead||top<.5)continue;q.fire-=dt;if(q.fire<=0&&q.s>ss+14&&q.s<ss+80){q.fire=rnd(1.8,2.8);const tt=(q.s-ss)/40;S.kb.push({s:q.s,ox:q.ox,oy:S.oy,vs:-40+S.v,vox:(S.ox-q.ox)/tt,voy:0,t:0});}}
 /* balas enemigas */
 for(const b of S.kb){b.t+=dt;b.s+=b.vs*dt;b.ox+=b.vox*dt;b.oy+=b.voy*dt;if(b.t>4||b.s<ss-8)b.dead=true;
  if(!b.dead&&S.roll<=0&&S.inv<=0&&Math.abs(b.s-ss)<1.6&&Math.abs(b.ox-S.ox)<1.5&&(top>.5||Math.abs(b.oy-S.oy)<1.5)){b.dead=true;hurt(9);}}
 S.kb=S.kb.filter(b=>!b.dead);
 for(const p of S.parts){p.t+=dt;p.s+=p.vs*dt+S.v*dt*.6;p.ox+=p.vx*dt;p.oy+=p.vy*dt;p.vy-=12*dt;}S.parts=S.parts.filter(p=>p.t<p.d);
 gfxUpdate(dt,ss);updateBoss(dt,ss);cityUpdate(dt);
 if(S.od>=100&&S.odT<=0){S.od=0;S.odT=6;banner('OVERDRIVE','cadencia doble',1.3);sfx('power',.6);}
 if(S.done){S.endT-=raw;if(S.endT<=0)end(!S.fail);}}
function kill(e,ground){S.kills++;S.score+=ground?150:120;boom(e.s,e.ox,ground?(5-ALT0):e.oy,false);S.od=Math.min(100,S.od+8);}
function dodge(){S.roll=.45;S.rollCd=.65;S.rollDir=S.vox>=0?1:-1;sfx('dash',.5,80);const ss=S.s+S.ds;let p=false;for(const b of S.kb)if(Math.abs(b.s-ss)<7&&Math.abs(b.ox-S.ox)<4)p=true;for(const r of S.rings)if(r.s-ss<10&&r.s-ss>-1)p=true;
 if(p){S.dodges++;S.slow=.55;S.od=Math.min(100,S.od+25);banner('¡ESQUIVA PERFECTA!','',1);sfx('parry',.7);}}
function hurt(n,label){if(S.inv>0)return;S.hull-=n;S.hits++;S.inv=.9;kick(.7);sfx('hit',.8);if(label)banner(label,'',.9);F.hud.flash.style.opacity=.45;setTimeout(()=>{if(F.hud.flash)F.hud.flash.style.opacity=0;},90);
 if(S.hull<=0){S.hull=0;if(S.retries>0){S.retries--;S.hull=100;S.inv=2.5;S.kb=[];banner('CASCO CRÍTICO','reintento · quedan '+S.retries,2);}else{S.fail=true;S.done=true;S.endT=1.5;}}}
function bot(){const ss=S.s+S.ds;let tx=0,ty=0;
 const B=S.boss;if(B&&!B.dead&&!B.gone){const p=B.parts.find(q=>q.kind==='dish'&&!q.gone)||(!B.core.shield?B.core:null);if(p){tx=p.ox;ty=p.oy;}}
 for(const o of W.obs){if(o.s0>ss-2&&o.s0<ss+28){if(o.kind==='sky'){ty=o.y0>ALT0+1?-4:6;}else if(o.kind==='bar'){ty=o.low?5:-4;}else if(o.kind==='door'){tx=o.gx;}
  else{const l=o.ox0+OXR+1,r=OXR+1-o.ox1;tx=l>r?(o.ox0-OXR)/2-1:(o.ox1+OXR)/2+1;if(o.kind==='chim')tx=S.ox<(o.ox0+o.ox1)/2?clamp(o.ox0-4,-OXR,OXR):clamp(o.ox1+4,-OXR,OXR);}}}
 for(const tr of S.trains){const d=tr.s-ss;if(d<tr.len/2+110&&d>-tr.len/2-2)tx=-tr.side*8;}
 for(const r of S.rings){const d=r.s-ss;if(d<50&&d>0){tx=r.cx;ty=r.cy;if(d<6&&Math.hypot(S.ox-r.cx,S.oy-r.cy)>3.4&&S.rollCd<=0)F.dodgeQ=.2;}}
 S.tox=lerp(S.tox,clamp(tx,-OXR,OXR),.25);S.toy=lerp(S.toy,clamp(ty,OYMIN,OYMAX),.25);for(const b of S.kb)if(Math.abs(b.s-ss)<6&&Math.abs(b.ox-S.ox)<3)F.dodgeQ=.2;F.misHeld=(S.t%3)<.5;}
/* ---------- jefe: el transmisor del Coro con tres antenas y núcleo ---------- */
function dishVox(){const v=new OVox();for(let x=-4;x<=4;x++)for(let y=-4;y<=4;y++){const r=x*x+y*y;if(r<=17){v.set(x,y,0,r>12?'#c8c0e0':'#8a80a8');if(r<=9&&r>4)v.set(x,y,1,'#6a6088');}}
 v.box(-1,-1,1,1,1,2,'#4a4060');v.box(0,0,3,0,0,4,'#5a5070');v.set(0,0,5,'#ff3050',true);v.box(-1,-7,-1,1,-5,0,'#3a3450');return v;}
function spawnBoss(){const B={s:S.s+160,dist:160,ox:0,oy:2,t:0,phase:1,ringT:3,swT:6,spT:0,spA:0,dead:0,gone:false,parts:[]};S.boss=B;const g=S.guide;g.scale.setScalar(BK);
 const dg=dishVox().mesh(T,.22);for(const [x,y,z] of [[-5.2,2.4,-1.5],[5.2,2.4,-1.5],[0,4.8,-.5]]){const m=new T.Mesh(dg,S.plainM);m.position.set(x,y,z);m.rotation.y=Math.PI;g.add(m);
  const bm=new T.Mesh(new T.CylinderGeometry(.18,.45,26,8,1,true),new T.MeshBasicMaterial({color:'#ff4ab8',transparent:true,opacity:.55,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide}));bm.position.set(x,y+13.5,z);g.add(bm);
  B.parts.push({kind:'dish',mesh:m,beam:bm,lx:x,ly:y,lz:z,r:3,hp:12,max:12,isPart:1,fire:rnd(1,2),hit:0,s:0,ox:0,oy:0});}
 {const rv=new OVox();for(let a=0;a<64;a++){const an=a/64*Math.PI*2;rv.set(Math.round(Math.cos(an)*14),0,Math.round(Math.sin(an)*14),a%8<2?'#ff4ab8':'#6e5e94',a%8<2);}const ring=new T.Mesh(rv.mesh(T,.5),S.plainM);ring.position.set(0,1.6,-1);g.add(ring);B.ring=ring;}
 const core=new T.Mesh(new T.SphereGeometry(.9,10,8),new T.MeshBasicMaterial({color:'#ff7ad0'}));core.position.set(0,1.2,-7);g.add(core);
 const sh=new T.Mesh(new T.SphereGeometry(1.7,12,10),new T.MeshBasicMaterial({color:'#57d9ff',transparent:true,opacity:.35,blending:T.AdditiveBlending,depthWrite:false}));sh.position.copy(core.position);g.add(sh);
 B.core={kind:'core',mesh:core,sh,lx:0,ly:1.2,lz:-7,r:3,hp:45,max:45,isPart:1,shield:true,hit:0,s:0,ox:0,oy:0};B.parts.push(B.core);for(const p of B.parts)partPos(B,p);
 banner('EL TRANSMISOR','despliega sus antenas',2.6);sfx('bossWarn',.7,300);music('boss');say('mara','Ha desplegado sus antenas. Tumba las tres y su núcleo quedará al descubierto.',4.6);}
const BK=3;
function partPos(B,p){const k=BK;p.s=B.s+p.lz*k;p.ox=B.ox-p.lx*k;p.oy=B.oy+p.ly*k;}
function partHit(p,n){const B=S.boss;if(!B||p.gone||B.dead)return;if(p.shield){gpart(S.gl,p.s,p.ox,p.oy,{d:.15,s0:5,s1:1,c:[.5,1,1.2],a:.9});return;}
 p.hp-=n;p.hit=.08;gpart(S.gl,p.s,p.ox,p.oy,{d:.12,s0:6,s1:1,c:[1.2,1,.8],a:1});
 if(p.hp<=0){p.gone=true;p.mesh.visible=false;if(p.beam)p.beam.visible=false;boom(p.s,p.ox,p.oy,true);S.kills++;S.score+=400;
  if(p.kind==='dish'){if(B.parts.every(q=>q.kind==='core'||q.gone)){B.core.shield=false;B.core.sh.visible=false;B.phase=2;banner('¡NÚCLEO EXPUESTO!','',1.8);say('sora','Sin antenas no puede transmitir. ¡Al núcleo, Orion!',3.4);sfx('power',.6);}}
  else{B.dead=3;banner('TRANSMISOR DERRIBADO','',2.4);S.score+=2000;sfx('explodeBig',1);kick(1);S.rings.forEach(r=>{if(r.mesh)F.sc.remove(r.mesh);});S.rings=[];S.kb=[];}}}
function updateBoss(dt,ss){for(const r of S.rings){r.s+=r.vs*dt;const d=r.s-ss;if(!r.done&&d<0){r.done=true;if(Math.hypot(S.ox-r.cx,S.oy-r.cy)>4.3&&S.roll<=0&&S.inv<=0)hurt(14,'¡ONDA!');}
  if(d<-25){r.dead=true;if(r.mesh)F.sc.remove(r.mesh);}}S.rings=S.rings.filter(r=>!r.dead);
 const B=S.boss;if(!B||B.gone)return;B.t+=dt;for(const p of B.parts)p.hit=Math.max(0,p.hit-dt);
 B.dist=lerp(B.dist,B.phase===2?50:58,Math.min(1,dt*.8));B.s=S.s+B.dist;B.ox=Math.sin(B.t*.4)*4;B.oy=-1+Math.sin(B.t*.6)*1.5;for(const p of B.parts)partPos(B,p);
 if(B.dead){B.dead-=dt;if(Math.random()<dt*9){const p=B.parts[Math.floor(Math.random()*B.parts.length)];boom(p.s+rnd(-6,6),p.ox+rnd(-6,6),p.oy+rnd(-2,3),Math.random()<.4);}
  if(B.dead<=0){B.gone=true;S.guide.visible=false;boom(B.s,B.ox,B.oy+2,true);banner('MISIÓN 03B COMPLETADA','el Coro se queda sin voz',4);say('mara','Transmisor abatido sobre Neo Alba. El Coro se queda sin voz en la ciudad.',4);music('victory');S.done=true;S.endT=4.5;}return;}
 for(const p of B.parts)if(p.kind==='dish'&&!p.gone){p.fire-=dt;if(p.fire<=0){p.fire=rnd(1.6,2.3);const dist=Math.max(10,p.s-ss),tt=Math.max(.5,dist/(S.v*.2+40));S.kb.push({s:p.s,ox:p.ox,oy:p.oy,vs:-40+S.v,vox:(S.ox-p.ox)/tt,voy:(S.oy-p.oy)/tt,t:0});sfx('gun',.2,80);}}
 B.ringT-=dt;if(B.ringT<=0){B.ringT=B.phase===2?2.4:3.4;S.rings.push({s:B.s-12,cx:clamp(B.ox+rnd(-5,5),-OXR+3,OXR-3),cy:clamp(B.oy+rnd(-3,3),OYMIN+2,OYMAX-2),vs:-30});sfx('charged',.4,200);
  if(!S.said.ring){S.said.ring=1;say('nilo','Ondas de choque: métete en el hueco del centro o haz un tonel al cruzarla.',4.2);}}
 B.swT-=dt;if(B.swT<=0){B.swT=9;for(let i=0;i<3;i++)S.D.push({s:B.s-10,ox:clamp(B.ox+rnd(-8,8),-OXR,OXR),oy:clamp(B.oy+rnd(-3,3),OYMIN,OYMAX),hp:3,ph:rnd(0,6),fire:rnd(1,1.8),hit:0,vs:S.v*.55});}
 if(B.phase===2){B.spT-=dt;if(B.spT<=0){B.spT=.3;B.spA+=.6;const c=B.core;S.kb.push({s:c.s,ox:c.ox,oy:c.oy,vs:-55+S.v,vox:Math.cos(B.spA)*8,voy:Math.sin(B.spA)*6,t:0});}}
 if(S.s>4850&&!S.done){banner('EL TRANSMISOR ESCAPA','',2.4);S.fail=true;S.done=true;S.endT=2.5;}}
/* brillos extra: trenes, antenas, núcleo */
function extraGlow(D){const t=S.t;for(const tr of S.trains){for(const dx of [-3,3]){const w=toWorld(tr.s-tr.len/2-.3,tr.side*7+dx,4);D.add(w[0],w[1],w[2],[1,.95,.8],1,7);}
  const r=toWorld(tr.s-tr.len/2-.3,tr.side*7,12.5);D.add(r[0],r[1],r[2],[1,.2,.2],.5+.5*Math.sin(t*12),4);}
 const B=S.boss;if(B&&!B.gone){for(const p of B.parts){if(p.gone)continue;const w=toWorld(p.s,p.ox,ALT0+p.oy);if(p.kind==='dish')D.add(w[0],w[1],w[2],[1,.25,.3],.6+.3*Math.sin(t*9+p.lx),4);
   else D.add(w[0],w[1],w[2],p.shield?[.4,.9,1]:[1,.45,.85],.8,p.shield?7:6+Math.sin(t*14));
   if(S.locks.includes(p))for(let i=0;i<8;i++){const a=i/8*Math.PI*2+t*3,l=toWorld(p.s,p.ox+Math.cos(a)*3.4,ALT0+p.oy+Math.sin(a)*3.4);D.add(l[0],l[1],l[2],[1,.3,.3],.9,1.2);}}}}
/* ---------- V161 · resplandor de neón (bloom a baja resolución) ---------- */
const FSV='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
function postInit(){const P={};F.P=P;P.cam=new T.OrthographicCamera(-1,1,1,-1,0,1);P.sc=new T.Scene();P.q=new T.Mesh(new T.PlaneGeometry(2,2));P.sc.add(P.q);
 P.bright=new T.ShaderMaterial({uniforms:{t:{value:null},th:{value:.74}},vertexShader:FSV,fragmentShader:'uniform sampler2D t;uniform float th;varying vec2 vUv;void main(){vec3 c=texture2D(t,vUv).rgb;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(th,th+.3,l),1.);}'});
 P.blur=new T.ShaderMaterial({uniforms:{t:{value:null},d:{value:new T.Vector2()}},vertexShader:FSV,fragmentShader:'uniform sampler2D t;uniform vec2 d;varying vec2 vUv;void main(){vec3 c=texture2D(t,vUv).rgb*.227;c+=(texture2D(t,vUv+d*1.385).rgb+texture2D(t,vUv-d*1.385).rgb)*.316;c+=(texture2D(t,vUv+d*3.231).rgb+texture2D(t,vUv-d*3.231).rgb)*.07;gl_FragColor=vec4(c,1.);}'});
 P.comp=new T.ShaderMaterial({uniforms:{t:{value:null},b1:{value:null},b2:{value:null},k:{value:1},flash:{value:0},sat:{value:1.12}},vertexShader:FSV,
  fragmentShader:'uniform sampler2D t,b1,b2;uniform float k,flash,sat;varying vec2 vUv;void main(){vec3 c=texture2D(t,vUv).rgb;vec3 b=texture2D(b1,vUv).rgb*.55+texture2D(b2,vUv).rgb*.8;c+=b*k;c+=vec3(.75,.8,1.)*flash;float l=dot(c,vec3(.299,.587,.114));c=mix(vec3(l),c,sat);gl_FragColor=vec4(c,1.);}'});
 P.rt=[];}
function postSize(w,h){const P=F.P;if(!P)return;for(const r of P.rt)r.dispose();P.main=new T.WebGLRenderTarget(w,h,{depthBuffer:true});P.main.texture.magFilter=P.main.texture.minFilter=T.NearestFilter;
 const hw=Math.max(8,w>>1),hh=Math.max(8,h>>1),qw=Math.max(8,w>>2),qh=Math.max(8,h>>2);P.a=new T.WebGLRenderTarget(hw,hh);P.b=new T.WebGLRenderTarget(hw,hh);P.c=new T.WebGLRenderTarget(qw,qh);P.d=new T.WebGLRenderTarget(qw,qh);P.rt=[P.main,P.a,P.b,P.c,P.d];}
function pass(m,dst){const P=F.P;P.q.material=m;F.ren.setRenderTarget(dst);F.ren.render(P.sc,P.cam);}
function postRender(){const P=F.P,R=F.ren;if(!P||!P.main){R.setRenderTarget(null);R.render(F.sc,F.cam);return;}R.setRenderTarget(P.main);R.render(F.sc,F.cam);
 P.bright.uniforms.t.value=P.main.texture;pass(P.bright,P.a);P.blur.uniforms.t.value=P.a.texture;P.blur.uniforms.d.value.set(1/P.a.width,0);pass(P.blur,P.b);P.blur.uniforms.t.value=P.b.texture;P.blur.uniforms.d.value.set(0,1/P.a.height);pass(P.blur,P.a);
 P.blur.uniforms.t.value=P.a.texture;P.blur.uniforms.d.value.set(1/P.c.width,0);pass(P.blur,P.c);P.blur.uniforms.t.value=P.c.texture;P.blur.uniforms.d.value.set(0,1/P.c.height);pass(P.blur,P.d);
 const c=P.comp.uniforms;c.t.value=P.main.texture;c.b1.value=P.a.texture;c.b2.value=P.d.texture;c.flash.value=S?S.lflash||0:0;c.k.value=S&&S.cock>.5?.5:.62;pass(P.comp,null);}
/* ---------- V161 · vida en la ciudad: tráfico aéreo, vapor, rayos ---------- */
const trafficOK=s=>!(s>640&&s<1330)&&!inTun(s);
function cityInit(){const g=new T.BoxGeometry(2,1,4.2);S.carM=new T.InstancedMesh(g,new T.MeshBasicMaterial({vertexColors:false,color:'#ffffff'}),70);S.carM.instanceColor=new T.InstancedBufferAttribute(new Float32Array(210),3);S.carM.count=0;S.carM.frustumCulled=false;F.sc.add(S.carM);
 S.cars=[];S.vents=[];for(let s=40;s<4800;s+=rnd(30,55)){if(!trafficOK(s)||(s>600&&s<1400))continue;S.vents.push({s,ox:rnd(-13,13),pt:rnd(0,1)});}
 S.boltT=rnd(5,9);S.lflash=0;S.lbolt=null;}
function carSpawn(){const dir=Math.random()<.5?1:-1;const lane=pick2([[-11,30],[-6,36],[6,33],[11,40],[-9,46],[9,44]]);return{s:S.s+(dir>0?rnd(-40,0):rnd(220,420)),ox:lane[0]+rnd(-1.5,1.5),y:lane[1]+rnd(-2,2),v:dir*rnd(25,55),c:new T.Color(pick2(['#d8d4e8','#ff5aa8','#57d9ff','#ffd27a','#9a90b0'])),dir};}
function cityUpdate(dt){if(!S.cars)return;const ok=trafficOK(S.s);
 if(ok&&S.cars.length<22&&Math.random()<dt*6)S.cars.push(carSpawn());
 for(const c of S.cars){c.s+=c.v*dt;if(c.s<S.s-60||c.s>S.s+520||!trafficOK(c.s))c.dead=true;}S.cars=S.cars.filter(c=>!c.dead);
 for(const v of S.vents){if(v.s<S.s-10||v.s>S.s+180)continue;v.pt-=dt;if(v.pt<=0){v.pt=.22;gpart(S.sm,v.s,v.ox,-ALT0+.6,{w:1,vs:rnd(-.5,.5),vx:rnd(-.6,.6),vy:rnd(2.5,4.5),d:rnd(1.6,2.6),s0:2,s1:rnd(6,9),c:hex(pick2(['#9a8aac','#b8a8c8','#8a7a9a'])),a:.28});}}
 S.lflash=Math.max(0,S.lflash-dt*2.2);if(S.lbolt){S.lbolt.t+=dt;if(S.lbolt.t>.35)S.lbolt=null;}
 if(ok&&S.top<.5&&S.cock<.3){S.boltT-=dt;if(S.boltT<=0){S.boltT=rnd(7,13);const side=Math.random()<.5?-1:1;S.lbolt={s:S.s+rnd(150,320),ox:side*rnd(40,120),t:0,seed:Math.random()*99};S.lflash=.32;setTimeout(()=>sfx('explodeBig',.25,500),rnd(300,900));}}}
function cityRender(D){if(!S.cars)return;let n=0;const m=tmpM;for(const c of S.cars){if(n>=70)break;const w=toWorld(c.s,c.ox,c.y);m.makeRotationY(w[3]+(c.dir<0?Math.PI:0));m.setPosition(w[0],w[1],w[2]);S.carM.setMatrixAt(n,m);S.carM.setColorAt(n++,c.c);
  const f=toWorld(c.s+c.dir*2.3,c.ox,c.y),b=toWorld(c.s-c.dir*2.3,c.ox,c.y);D.add(f[0],f[1],f[2],[1,.95,.8],.8,2.2);D.add(b[0],b[1],b[2],[1,.15,.2],.75,1.8);}
 S.carM.count=n;S.carM.instanceMatrix.needsUpdate=true;if(S.carM.instanceColor)S.carM.instanceColor.needsUpdate=true;
 const L=S.lbolt;if(L){let x=L.ox,prev=toWorld(L.s,x,160);let k=L.seed;for(let y=150;y>20;y-=10){k=(k*9301+49297)%233280;x+=(k/233280-.5)*14;const cur=toWorld(L.s,x,y);for(let i=0;i<4;i++){const q=i/4;D.add(lerp(prev[0],cur[0],q),lerp(prev[1],cur[1],q),lerp(prev[2],cur[2],q),[.85,.85,1],1-L.t*2.4,3.2);}prev=cur;}}}
/* ---------- dibujo ---------- */
const M=new (function(){})();let tmpM=null,tmpC=null;
function render(dt){if(!tmpM){tmpM=new T.Matrix4();tmpC=new T.Color();}
 const ss=S.s+S.ds,[sx,sy,sz,h]=toWorld(ss,S.ox,ALT0+S.oy);
 /* nave: rumbo, alabeo por velocidad lateral, tonel */
 S.ship.position.set(sx,sy,sz);S.ship.rotation.set(0,h,0);let bank=clamp(-S.vox*.035,-.7,.7);if(S.roll>0)bank=(1-S.roll/.45)*Math.PI*2*S.rollDir;
 S.shipMesh.rotation.z=bank;S.shipMesh.rotation.x=clamp(-(S.oy-S.toy)*.05,-.3,.3)*(1-S.top);S.shipMesh.visible=S.cock<.5&&!(S.inv>0&&S.roll<=0&&Math.floor(S.t*18)%2);
 /* cámara: mezcla de modos según el tramo */
 const [m0,m1,mk]=modeAt(S.s);const cpos=m=>{const b=toWorld(S.s,0,0),f=fr(S.s),fx=Math.sin(f.h),fz=Math.cos(f.h);
  if(m==='cock'){const fq=fr(ss),cx=Math.sin(fq.h),cz=Math.cos(fq.h);return{p:[sx+cx*1.6,sy+.85,sz+cz*1.6],l:[sx+cx*40,sy+.3,sz+cz*40],u:[0,1,0]};}
  if(m==='top'||m==='end')return{p:[b[0]-fx*10+(sx-b[0])*.35,ALT0+78,b[2]-fz*10+(sz-b[2])*.35],l:[b[0]+fx*14+(sx-b[0])*.35,0,b[2]+fz*14+(sz-b[2])*.35],u:[fx,0,fz]};
  return{p:[sx-fx*20-(sx-b[0])*.45,sy+6.5,sz-fz*20-(sz-b[2])*.45],l:[sx+fx*24-(sx-b[0])*.2,sy+1.2,sz+fz*24-(sz-b[2])*.2],u:[0,1,0]};};
 const A=cpos(m0),B=cpos(m1),L3=(a,b)=>[lerp(a[0],b[0],mk),lerp(a[1],b[1],mk),lerp(a[2],b[2],mk)];
 const p=L3(A.p,B.p),l=L3(A.l,B.l),u=L3(A.u,B.u);const tr=S.trauma*S.trauma*1.2;
 F.cam.position.set(p[0]+Math.sin(S.t*47)*tr,p[1]+Math.sin(S.t*53)*tr,p[2]);F.cam.up.set(u[0],u[1],u[2]).normalize();F.cam.lookAt(l[0],l[1],l[2]);if(S.cock>0)F.cam.rotateZ(S.cock*clamp(-S.vox*.012,-.35,.35)+(S.roll>0?S.cock*(1-S.roll/.45)*Math.PI*2*S.rollDir:0));
 W.sky.position.copy(F.cam.position);
 /* drones */
 for(const d of S.D){if(!d.mesh)continue;const w=toWorld(d.s,d.ox,ALT0+d.oy);d.mesh.position.set(w[0],w[1]+Math.sin(d.ph*3)*.3,w[2]);d.mesh.rotation.y=w[3]+Math.PI+Math.sin(d.ph)*.3;d.mesh.scale.setScalar(d.hit>0?1.25:1);}
 for(const q of W.turrets){if(q.dead)continue;const w=toWorld(q.s,q.ox,5);q.mesh.position.set(w[0],w[1],w[2]);q.mesh.rotation.y=w[3]+Math.PI;}
 /* proyectiles instanciados */
 let n=0;for(const b of S.bolts){if(n>=160)break;const w=toWorld(b.s,b.ox,b.y);tmpM.makeRotationY(w[3]);tmpM.setPosition(w[0],w[1],w[2]);S.boltMesh.setMatrixAt(n++,tmpM);}
 for(const m of S.mis){if(n>=160)break;const w=toWorld(m.s,m.ox,ALT0+m.oy);tmpM.makeRotationY(w[3]);tmpM.setPosition(w[0],w[1],w[2]);S.boltMesh.setMatrixAt(n++,tmpM);}
 S.boltMesh.count=n;S.boltMesh.instanceMatrix.needsUpdate=true;
 n=0;for(const b of S.kb){if(n>=120)break;const w=toWorld(b.s,b.ox,S.top>.5?ALT0+S.oy:ALT0+b.oy);const sc2=1+Math.sin(S.t*30+b.t*10)*.2;tmpM.makeScale(sc2,sc2,sc2);tmpM.setPosition(w[0],w[1],w[2]);S.kbMesh.setMatrixAt(n++,tmpM);}
 S.kbMesh.count=n;S.kbMesh.instanceMatrix.needsUpdate=true;
 n=0;for(const q of S.parts){if(n>=300)break;const w=toWorld(q.s,q.ox,ALT0+q.oy);const k=(1-q.t/q.d)*q.z;tmpM.makeScale(k,k,k);tmpM.setPosition(w[0],w[1],w[2]);S.fxMesh.setMatrixAt(n,tmpM);S.fxMesh.setColorAt(n++,q.c);}
 S.fxMesh.count=n;S.fxMesh.instanceMatrix.needsUpdate=true;if(S.fxMesh.instanceColor)S.fxMesh.instanceColor.needsUpdate=true;
 W.beac.visible=Math.sin(S.t*6)>-.2;
 for(const tr of S.trains){if(!tr.mesh){const g=new T.Group();const mb=c=>new T.MeshBasicMaterial({color:c});const b=new T.Mesh(new T.BoxGeometry(11,13,tr.len),mb('#8a90a8'));b.position.y=6.5;g.add(b);
   const st=new T.Mesh(new T.BoxGeometry(11.2,1.2,tr.len+.2),mb('#d23040'));st.position.y=4;g.add(st);const wi=new T.Mesh(new T.BoxGeometry(11.3,2.2,tr.len-4),mb('#ffe6a0'));wi.position.y=8.5;g.add(wi);
   const fr2=new T.Mesh(new T.BoxGeometry(10,9,.4),mb('#2a2a3a'));fr2.position.set(0,7,-tr.len/2-.1);g.add(fr2);g.userData.train=1;tr.mesh=g;F.sc.add(g);}
  const w=toWorld(tr.s,tr.side*7,0);tr.mesh.position.set(w[0],0,w[2]);tr.mesh.rotation.set(0,w[3],0);}
 for(const o of [...F.sc.children])if(o.userData.train&&!S.trains.some(t=>t.mesh===o))F.sc.remove(o);
 for(const r of S.rings){if(!r.mesh){const g=new T.Group();g.add(new T.Mesh(new T.RingGeometry(4.4,26,40),new T.MeshBasicMaterial({color:'#ff3fb0',transparent:true,opacity:.24,blending:T.AdditiveBlending,side:T.DoubleSide,depthWrite:false})));
   g.add(new T.Mesh(new T.RingGeometry(4,4.4,40),new T.MeshBasicMaterial({color:'#8dffff',side:T.DoubleSide})));r.mesh=g;F.sc.add(g);}
  const w=toWorld(r.s,r.cx,ALT0+r.cy);r.mesh.position.set(w[0],w[1],w[2]);r.mesh.rotation.set(0,w[3],S.t*2);}
 if(F.cockC){const o=String(Math.round(S.cock*100)/100);if(F.cockC.style.opacity!==o)F.cockC.style.opacity=o;}
 if(S.boss&&!S.boss.gone){const B=S.boss,w=toWorld(B.s,B.ox,ALT0+B.oy);S.guide.position.set(w[0],w[1],w[2]);S.guide.rotation.set(0,w[3],Math.sin(B.t*.8)*.08);
  for(const p of B.parts){if(!p.gone&&p.mesh)p.mesh.scale.setScalar(p.hit>0?1.2:1);if(p.beam&&!p.gone){p.beam.material.opacity=.35+.3*Math.sin(S.t*14+p.lx);p.beam.scale.x=p.beam.scale.z=1+.25*Math.sin(S.t*20+p.lx);}}
  if(B.ring)B.ring.rotation.y=S.t*.9;}
 else if(!S.boss){const gs=S.s+70+Math.sin(S.t*.7)*8,gw=toWorld(gs,Math.sin(S.t*.5)*6,ALT0+(inTun(gs)?3:10)+Math.sin(S.t*1.3)*1.5);S.guide.position.set(gw[0],gw[1],gw[2]);S.guide.rotation.set(0,gw[3],Math.sin(S.t*.9)*.15);S.guide.visible=S.top<.5||S.s>0;}
 gfxRender(dt,ss,sx,sy,sz,h);
 postRender();}
function hud(dt){F.hudT-=dt;const H=F.hud;
 if(F.hudT<=0){F.hudT=.1;H.hull.style.width=Math.max(0,S.hull)+'%';H.hull.style.background=S.hull>30?'#8dffb0':'#ff5a5a';H.od.style.width=(S.odT>0?S.odT/6*100:S.od)+'%';H.odl.textContent=S.odT>0?'OVERDRIVE':'SOBRECARGA';
  const pr=S.boss&&S.boss.gone?1:Math.min(.96,S.s/BOSS0*.96);H.prog.style.width=(pr*100)+'%';H.ptxt.textContent=(S.boss?'TRANSMISOR':S.s>TUN0-10&&S.s<TUN1+40?'TÚNEL DEL METRO':S.top>.5?'ZONA INDUSTRIAL':'AVENIDA')+' · '+Math.round(pr*100)+' %';
  const B=S.boss;if(B&&!B.gone){H.boss.hidden=false;let hp=0,mx=0;for(const p of B.parts){hp+=p.gone?0:Math.max(0,p.hp);mx+=p.max;}H.bhp.style.width=(hp/mx*100)+'%';H.bname.textContent=B.phase===2?'TRANSMISOR DEL CORO · NÚCLEO':'TRANSMISOR DEL CORO · ANTENAS '+B.parts.filter(p=>p.kind==='dish'&&!p.gone).length;}else if(!H.boss.hidden)H.boss.hidden=true;}
 if(S.talkT>0&&S.talk){if(H.radio.hidden||H.radio.dataset.t!==S.talk.text){H.radio.dataset.t=S.talk.text;H.radio.hidden=false;const P={mara:'assets/v91_assets/mara.webp',nilo:'assets/v91_assets/nilo.webp',sora:'assets/v91_assets/sora.webp'};
  H.radio.querySelector('img').src=P[S.talk.who]||'';H.radio.querySelector('b').textContent={mara:'Mara Venn',nilo:'Nilo',sora:'Sora'}[S.talk.who]||'';H.radio.querySelector('span').textContent=S.talk.text;}}else if(!H.radio.hidden)H.radio.hidden=true;
 if(S.bannerT>0){if(H.ban.hidden||H.ban.dataset.t!==S.banner+S.bannerSub){H.ban.dataset.t=S.banner+S.bannerSub;H.ban.hidden=false;H.ban.textContent=S.banner;if(S.bannerSub){const s=document.createElement('small');s.textContent=S.bannerSub.toUpperCase();H.ban.appendChild(s);}}H.ban.style.opacity=Math.min(1,S.bannerT*2.5);}else if(!H.ban.hidden)H.ban.hidden=true;}
/* ---------- fin ---------- */
function end(win,ab){clearTimeout(F.ldT);if(!F.on)return;F.on=false;cancelAnimationFrame(F.raf);music(null);F.root.hidden=true;
 const st={aborted:!!ab,win:!ab&&!!win&&S&&!S.fail,time:Math.round(S?S.t:0),kills:S?S.kills:0,dodges:S?S.dodges:0,hits:S?S.hits:0,score:S?S.score:0,hull:S?Math.max(0,Math.round(S.hull)):0};
 try{if(F.sc){F.sc.traverse(o=>{if(o.geometry)o.geometry.dispose();});}}catch(e){}
 const cb=F.cb;F.cb=null;try{cb&&cb(st);}catch(e){console.warn('V157',e);}}
window.V157={launch,state:()=>S,get on(){return F.on;},set bot(v){F.bot=!!v;},pause(){if(F.on)F.paused=true;},end,jump(s){if(S)S.s=s;}};
})();
