/* ===== V158 · MISIÓN 06B · MÁS ALLÁ DEL CIELO =====
   Vuelo cinematográfico sin cortes: mar al atardecer, cañón de las cascadas y ascenso por las nubes
   (prueba 1). Imagen suave con resplandor real, fondos panorámicos pintados (Magnific), mar con reflejos,
   terreno generado y nubes por capas. Todo el juego va en coordenadas de raíl: s (avance), ox (lateral), oy (altura). */
(function(){
const BASE=(window.ORION_V158_BASE||'assets/v158/');
const F={on:false,root:null,cv:null,ren:null,sc:null,cam:null,raf:0,last:0,keys:{},drag:null,dodgeQ:0,misHeld:false,paused:false,bot:false,cb:null,hud:{},hudT:0,q:1,ft:0,qT:0};
let T=null,S=null,W=null;
const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,rnd=(a,b)=>a+Math.random()*(b-a),smooth=t=>t*t*(3-2*t),pick=a=>a[Math.floor(Math.random()*a.length)];
const SPD=64,OXR=15,OYR=9;
/* ---------- ruta: rumbo h, cabeceo p ---------- */
const ROUTE=[['go',520],['turn',35,420],['go',420],['turn',-45,380],['go',885],          /* mar: 0 → ~2400 */
 ['turn',70,110],['go',140],['turn',-85,120],['go',120],['turn',75,120],['go',180],['turn',-60,140],['go',140],['turn',40,160],['go',932], /* cañón */
 ['pitch',26,180],['go',820],['pitch',-26,220],['go',1160],                                 /* nubes */
 ['pitch',24,260],['go',420],['pitch',-24,260],['go',9200]];                                /* órbita, cinturón y fragata */
const SEC=[{s:0,id:'sea',name:'MAR DE VESPER'},{s:2380,id:'canyon',name:'CAÑÓN DE LAS CASCADAS'},{s:4620,id:'climb',name:'ASCENSO'},{s:5800,id:'above',name:'SOBRE LAS NUBES'},{s:7000,id:'exit',name:'SALIDA A LA ÓRBITA'},{s:7900,id:'orbit',name:'ÓRBITA'},{s:9100,id:'belt',name:'CINTURÓN DE ASTEROIDES'},{s:11300,id:'boss',name:'FRAGATA DEL CORO'},{s:17000,id:'end',name:''}];
const SPACE0=7150,BELT0=9100,BOSS0=11300;
const CANYON0=2380,CANYON1=4700,FALLS=4500;
function buildPath(){const P=[];let x=0,y=8,z=0,h=0,p=0;const push=()=>P.push({x,y,z,h,p});push();
 const step=(dh,dp)=>{h+=dh;p+=dp;x+=Math.sin(h)*Math.cos(p);y+=Math.sin(p);z+=Math.cos(h)*Math.cos(p);push();};
 for(const c of ROUTE){if(c[0]==='go')for(let i=0;i<c[1];i++)step(0,0);
  else if(c[0]==='turn'){const a=c[1]*Math.PI/180,len=Math.abs(a)*c[2];const n=Math.round(len);for(let i=0;i<n;i++)step(a/n,0);}
  else if(c[0]==='pitch'){const a=c[1]*Math.PI/180,n=c[2];for(let i=0;i<n;i++)step(0,a/n);}}
 return P;}
function fr(s){const P=W.path,i=clamp(Math.floor(s),0,P.length-2),t=clamp(s-i,0,1),a=P[i],b=P[i+1];return{x:lerp(a.x,b.x,t),y:lerp(a.y,b.y,t),z:lerp(a.z,b.z,t),h:lerp(a.h,b.h,t),p:lerp(a.p,b.p,t)};}
/* marco del raíl: f adelante, r derecha (pantalla), u arriba */
function frame(s){const q=fr(s),sh=Math.sin(q.h),ch=Math.cos(q.h),sp=Math.sin(q.p),cp=Math.cos(q.p);
 const f=[sh*cp,sp,ch*cp],r=[-ch,0,sh],u=[r[1]*f[2]-r[2]*f[1],r[2]*f[0]-r[0]*f[2],r[0]*f[1]-r[1]*f[0]];return{q,f,r,u};}
function toWorld(s,ox,oy,out){const F2=frame(s);const o=out||[0,0,0];o[0]=F2.q.x+F2.r[0]*ox+F2.u[0]*oy;o[1]=F2.q.y+F2.r[1]*ox+F2.u[1]*oy;o[2]=F2.q.z+F2.r[2]*ox+F2.u[2]*oy;return o;}
function secAt(s){let a=SEC[0];for(const q of SEC)if(s>=q.s)a=q;return a;}
function hexC(c,k=1){const x=new T.Color(c);return [x.r*k,x.g*k,x.b*k];}
/* ---------- ruido ---------- */
function hash(x,y){let h=Math.sin(x*127.1+y*311.7)*43758.5453;return h-Math.floor(h);}
function vnoise(x,y){const ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy,ux=fx*fx*(3-2*fx),uy=fy*fy*(3-2*fy);
 return lerp(lerp(hash(ix,iy),hash(ix+1,iy),ux),lerp(hash(ix,iy+1),hash(ix+1,iy+1),ux),uy);}
function fbm(x,y,o){let a=0,w=.5,f=1;for(let i=0;i<(o||4);i++){a+=w*vnoise(x*f,y*f);f*=2.03;w*=.5;}return a;}
function canvasTex(w,h,draw,rep,srgb){const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');draw(g,w,h);
 const t=new T.CanvasTexture(c);if(rep){t.wrapS=t.wrapT=T.RepeatWrapping;}if(srgb)t.encoding=T.sRGBEncoding;t.anisotropy=2;return t;}

/* ---------- cielo panorámico (dos texturas que se funden) ---------- */
const SKYGLSL=`
uniform sampler2D tA,tB;uniform float mAB,yA,yB;uniform vec3 topA,botA,topB,botB,sunDir,sunCol;
vec3 skyS(sampler2D t,vec3 d,float yaw,vec3 top,vec3 bot){float lon=atan(d.x,d.z)+yaw;lon=mod(lon+3.14159265,6.2831853)-3.14159265;float tt=lon/3.14159265;
 float u=tt>.5?1.5-tt:(tt<-.5?-.5-tt:tt+.5);float lat=asin(clamp(d.y,-1.,1.));float v=.5+lat/1.765;
 vec3 c=texture2D(t,vec2(u,clamp(v,.004,.996))).rgb;c=pow(c,vec3(2.2));float o=v>1.?v-1.:(v<0.?-v:0.);return mix(c,v>.5?top:bot,smoothstep(0.,.2,o));}
vec3 skyC(vec3 d){vec3 a=skyS(tA,d,yA,topA,botA);vec3 c=a;if(mAB>.002){vec3 b=skyS(tB,d,yB,topB,botB);c=mix(a,b,mAB);}
 float sd=max(dot(d,sunDir),0.);c+=sunCol*(pow(sd,1400.)*10.+pow(sd,80.)*.18);return c;}`;
const SKYU=()=>({tA:{value:null},tB:{value:null},mAB:{value:0},yA:{value:0},yB:{value:0},topA:{value:new T.Vector3()},botA:{value:new T.Vector3()},topB:{value:new T.Vector3()},botB:{value:new T.Vector3()},
 sunDir:{value:new T.Vector3(0,.1,1)},sunCol:{value:new T.Vector3(1,.8,.6)}});
/* datos de cada panorama: giro para alinear el sol y colores de los bordes (lineales) */
const SKIES={sunset:{yaw:0,top:[68,74,122],bot:[87,72,100]},clouds:{yaw:.503,top:[20,22,41],bot:[123,94,98]},orbit:{yaw:.753,top:[0,1,1],bot:[27,47,67]},nebula:{yaw:1.3,top:[9,9,10],bot:[9,9,11]}};
const lin=c=>new T.Vector3(...c.map(v=>Math.pow(v/255,2.2)));
function skyTex(n,cb){F.tc=F.tc||{};if(F.tc[n]){if(cb)cb();return F.tc[n];}const t=new T.TextureLoader().load(BASE+'sky-'+n+'.jpg',()=>{t.ok=1;cb&&cb();},undefined,()=>{cb&&cb();});t.minFilter=T.LinearFilter;t.generateMipmaps=false;F.tc[n]=t;return t;}
function preload(names,cb){let n=names.length;for(const k of names)skyTex(k,()=>{if(--n===0)cb();});}
/* aplica el par de cielos a todos los materiales que lo usan */
function setSky(a,b,m){for(const u of W.skyU){u.tA.value=skyTex(a);u.yA.value=SKIES[a].yaw;u.topA.value.copy(lin(SKIES[a].top));u.botA.value.copy(lin(SKIES[a].bot));
 u.tB.value=skyTex(b);u.yB.value=SKIES[b].yaw;u.topB.value.copy(lin(SKIES[b].top));u.botB.value.copy(lin(SKIES[b].bot));u.mAB.value=m;}}
function skyMat(){const u=SKYU();W.skyU.push(u);return new T.ShaderMaterial({uniforms:u,side:T.BackSide,depthWrite:false,fog:false,
 vertexShader:'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:SKYGLSL+'varying vec3 vD;void main(){gl_FragColor=vec4(skyC(normalize(vD)),1.);}'});}
/* ---------- mar con reflejo del cielo y brillo del sol ---------- */
function pn(x,y,P){const ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy,ux=fx*fx*(3-2*fx),uy=fy*fy*(3-2*fy),m=v=>((v%P)+P)%P;
 return lerp(lerp(hash(m(ix),m(iy)),hash(m(ix+1),m(iy)),ux),lerp(hash(m(ix),m(iy+1)),hash(m(ix+1),m(iy+1)),ux),uy);}
function normalTex(){const N=256,d=new Uint8Array(N*N*4),H=new Float32Array(N*N);
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){let h=0,a=.5,P=8;for(let o=0;o<5;o++){h+=a*pn(x/N*P,y/N*P*.6+o*3.7,P);a*=.5;P*=2;}H[y*N+x]=h;}
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){const hx=H[y*N+(x+1)%N]-H[y*N+(x+N-1)%N],hy=H[((y+1)%N)*N+x]-H[((y+N-1)%N)*N+x];
  let nx=-hx*9,ny=-hy*9,nz=1;const l=Math.hypot(nx,ny,nz);nx/=l;ny/=l;nz/=l;const i=(y*N+x)*4;d[i]=(nx*.5+.5)*255;d[i+1]=(ny*.5+.5)*255;d[i+2]=(nz*.5+.5)*255;d[i+3]=255;}
 const t=new T.DataTexture(d,N,N);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t;}
function waterMat(){const u=SKYU();W.skyU.push(u);Object.assign(u,{nrm:{value:W.nrm},time:{value:0},nStr:{value:.42},camP:{value:new T.Vector3()},deep:{value:new T.Vector3(.02,.02,.06)},shal:{value:new T.Vector3(.08,.06,.14)},fogD:{value:.0016},glit:{value:1}});
 return new T.ShaderMaterial({uniforms:u,fog:false,
  vertexShader:'varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
  fragmentShader:SKYGLSL+`uniform sampler2D nrm;uniform float time,nStr,fogD,glit;uniform vec3 camP,deep,shal;varying vec3 vW;
void main(){vec2 uv=vW.xz*.016;vec3 a=texture2D(nrm,uv+vec2(time*.011,time*.019)).xyz*2.-1.;vec3 b=texture2D(nrm,uv*2.9+vec2(-time*.027,time*.015)).xyz*2.-1.;
 vec3 v=vW-camP;float dist=length(v);v/=dist;float k=nStr*clamp(1.-dist/1400.,.12,1.);
 vec3 n=normalize(vec3((a.x+b.x*.6)*k,1.,(a.y+b.y*.6)*k));vec3 r=reflect(v,n);r.y=max(abs(r.y),.015);
 float fres=.02+.98*pow(1.-max(dot(-v,n),0.),5.);vec3 sk=skyC(r);
 vec3 col=mix(mix(deep,shal,clamp(.5+n.x*2.,0.,1.)),sk,fres);
 col+=sunCol*pow(max(dot(r,sunDir),0.),1100.)*12.*glit;
 vec3 hz=skyC(normalize(vec3(v.x,.02,v.z)));col=mix(col,hz,1.-exp(-dist*fogD));gl_FragColor=vec4(col,1.);}`});}
/* ---------- capa de nubes vista desde arriba ---------- */
function cloudFloorTex(){return canvasTex(256,256,(g,w,h)=>{const id=g.createImageData(w,h);for(let y=0;y<h;y++)for(let x=0;x<w;x++){
 let v=0,a=.5,f=4;for(let o=0;o<5;o++){const u=x/w*f,vv=y/h*f;/* tileable: muestreo en un toro */const n=(vnoise(u%f,vv%f)+vnoise((u+f*.5)%f,(vv+f*.5)%f))*.5;v+=a*n;a*=.5;f*=2;}
 v=clamp((v-.38)*2.2,0,1);const i=(y*w+x)*4;id.data[i]=id.data[i+1]=id.data[i+2]=v*255;id.data[i+3]=255;}g.putImageData(id,0,0);},true);}
function cloudFloorMat(){const u=SKYU();W.skyU.push(u);Object.assign(u,{tx:{value:W.cfTex},time:{value:0},camP:{value:new T.Vector3()},lit:{value:new T.Vector3(1.6,1.25,1.05)},shd:{value:new T.Vector3(.38,.3,.42)},fogD:{value:.0014},alpha:{value:1}});
 return new T.ShaderMaterial({uniforms:u,fog:false,transparent:true,depthWrite:false,
  vertexShader:'varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
  fragmentShader:SKYGLSL+`uniform sampler2D tx;uniform float time,fogD,alpha;uniform vec3 camP,lit,shd;varying vec3 vW;
void main(){float a=texture2D(tx,vW.xz*.0021+vec2(time*.002,0.)).r,b=texture2D(tx,vW.xz*.0057+vec2(0.,time*.004)).r;float c=clamp(a*.7+b*.5,0.,1.);
 vec3 col=mix(shd,lit,smoothstep(.15,.9,c));vec3 v=vW-camP;float dist=length(v);v/=dist;vec3 hz=skyC(normalize(vec3(v.x,.01,v.z)));
 col=mix(col,hz,1.-exp(-dist*fogD));gl_FragColor=vec4(col,alpha);}`});}
/* ---------- nubes sueltas (billboards instanciados) ---------- */
function puffTex(){return canvasTex(128,128,(g,w,h)=>{const id=g.createImageData(w,h);const ox=Math.random()*50;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const dx=(x-64)/64,dy=(y-64)/64,d=Math.sqrt(dx*dx+dy*dy*1.25);const n=fbm(x/22+ox,y/22,5);
  const a=clamp((n*1.35-d*1.05)*2.6,0,1);const lit=clamp(.55+(64-y)/64*.5+(n-.5)*.6,0,1);const i=(y*w+x)*4;id.data[i]=lit*255;id.data[i+1]=lit*255;id.data[i+2]=lit*255;id.data[i+3]=a*255;}
 g.putImageData(id,0,0);});}
function puffSystem(list,far){const n=list.length,g=new T.InstancedBufferGeometry();const base=new T.PlaneGeometry(1,1);g.index=base.index;g.attributes.position=base.attributes.position;g.attributes.uv=base.attributes.uv;
 const ip=new Float32Array(n*4),it=new Float32Array(n*4);list.forEach((q,i)=>{ip.set([q[0],q[1],q[2],q[3]],i*4);it.set([q[4],q[5],q[6],q[7]||0],i*4);});
 g.setAttribute('ip',new T.InstancedBufferAttribute(ip,4));g.setAttribute('it',new T.InstancedBufferAttribute(it,4));g.instanceCount=n;
 const u={pt:{value:0},tx:{value:W.puff},cR:{value:new T.Vector3()},cU:{value:new T.Vector3()},camP:{value:new T.Vector3()},far:{value:far||900},lit:{value:new T.Vector3(1.5,1.2,1)},shd:{value:new T.Vector3(.42,.34,.46)},fogC:{value:new T.Vector3(.6,.45,.45)},fogD:{value:.0015}};
 const m=new T.Mesh(g,new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,fog:false,
  vertexShader:`attribute vec4 ip;attribute vec4 it;uniform vec3 cR,cU,camP;uniform float far,pt;varying vec2 vUv;varying float vA,vD,vB;
void main(){float c=cos(it.y),s=sin(it.y);vec2 q=vec2(position.x*c-position.y*s,position.x*s+position.y*c);vec3 p=ip.xyz+(cR*q.x+cU*q.y)*ip.w;vUv=pt>.5?uv*.5+vec2(mod(it.w,2.),floor(it.w/2.))*.5:uv;
 float d=length(p-camP);vD=d;vA=it.z*smoothstep(6.,ip.w*.55+10.,d)*(1.-smoothstep(far*.75,far,d));vB=it.x;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
  fragmentShader:`uniform sampler2D tx;uniform vec3 lit,shd,fogC;uniform float fogD,pt;varying vec2 vUv;varying float vA,vD,vB;
void main(){vec4 t=texture2D(tx,vUv);float a=t.a*vA;if(a<.01)discard;vec3 c=pt>.5?pow(t.rgb,vec3(2.2))*mix(vec3(1.),lit*.75,.45)*vB*1.15:mix(shd,lit,t.r)*vB;c=mix(c,fogC,1.-exp(-vD*fogD));gl_FragColor=vec4(c,a);}`}));
 m.frustumCulled=false;m.renderOrder=3;W.puffU.push(u);return m;}
/* ---------- brillos (puntos aditivos en HDR) ---------- */
function glowTex(){const t=canvasTex(64,64,(g,w,h)=>{const r=g.createRadialGradient(32,32,0,32,32,32);for(const [o,a] of [[0,1],[.12,.85],[.35,.28],[.7,.06],[1,0]])r.addColorStop(o,'rgba(255,255,255,'+a+')');g.fillStyle=r;g.fillRect(0,0,w,h);});return t;}
function XPool(n){const g=new T.BufferGeometry(),p=new Float32Array(n*3),c=new Float32Array(n*4),s=new Float32Array(n);
 g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('gc',new T.BufferAttribute(c,4));g.setAttribute('gs',new T.BufferAttribute(s,1));for(const k of ['position','gc','gs'])g.attributes[k].setUsage(T.DynamicDrawUsage);
 const mat=new T.ShaderMaterial({uniforms:{map:{value:W.xpT},sc:{value:300}},transparent:true,depthWrite:false,
  vertexShader:'attribute float gs;attribute vec4 gc;varying vec4 vC;uniform float sc;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;float d=max(.5,-mv.z);gl_PointSize=min(320.,gs*sc/d);vC=gc;}',
  fragmentShader:'uniform sampler2D map;varying vec4 vC;void main(){vec2 q=gl_PointCoord;float c0=cos(vC.y),s0=sin(vC.y);q=vec2(c0*(q.x-.5)-s0*(q.y-.5),s0*(q.x-.5)+c0*(q.y-.5))+.5;if(q.x<0.||q.x>1.||q.y<0.||q.y>1.)discard;vec4 t=texture2D(map,vec2((q.x+vC.x)/4.,1.-q.y));float a=t.a*vC.a;if(a<.02)discard;gl_FragColor=vec4(pow(t.rgb,vec3(2.2))*vC.z,a);}'});
 const m=new T.Points(g,mat);m.frustumCulled=false;m.renderOrder=7;F.sc.add(m);W.pools.push(mat);
 return{i:0,add(x,y,z,fr,rot,br,a,sz){if(this.i>=n)return;const k=this.i++;p[k*3]=x;p[k*3+1]=y;p[k*3+2]=z;c[k*4]=fr;c[k*4+1]=rot;c[k*4+2]=br;c[k*4+3]=a;s[k]=sz;},
  flush(){g.setDrawRange(0,this.i);for(const k of ['position','gc','gs'])g.attributes[k].needsUpdate=true;}};}
function Pool(n,add,tex){const g=new T.BufferGeometry(),p=new Float32Array(n*3),c=new Float32Array(n*4),s=new Float32Array(n);
 g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('gc',new T.BufferAttribute(c,4));g.setAttribute('gs',new T.BufferAttribute(s,1));
 for(const k of ['position','gc','gs'])g.attributes[k].setUsage(T.DynamicDrawUsage);
 const mat=new T.ShaderMaterial({uniforms:{map:{value:tex},sc:{value:300}},transparent:true,depthWrite:false,blending:add?T.AdditiveBlending:T.NormalBlending,
  vertexShader:'attribute float gs;attribute vec4 gc;varying vec4 vC;uniform float sc;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;float d=max(.5,-mv.z);gl_PointSize=min(256.,gs*sc/d);vC=gc;}',
  fragmentShader:'uniform sampler2D map;varying vec4 vC;void main(){float a=texture2D(map,gl_PointCoord).a*vC.a;if(a<.003)discard;gl_FragColor=vec4(vC.rgb,a);}'});
 const m=new T.Points(g,mat);m.frustumCulled=false;m.renderOrder=add?8:7;F.sc.add(m);W.pools.push(mat);
 return{n,i:0,m,add(x,y,z,col,a,sz){if(this.i>=n)return;const i=this.i++;p[i*3]=x;p[i*3+1]=y;p[i*3+2]=z;c[i*4]=col[0];c[i*4+1]=col[1];c[i*4+2]=col[2];c[i*4+3]=a;s[i]=sz;},
  flush(){g.setDrawRange(0,this.i);for(const k of ['position','gc','gs'])g.attributes[k].needsUpdate=true;}};}
/* ---------- posprocesado: resplandor + tono de cine ---------- */
const FSV='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
function postInit(){const R=F.ren;const gl=R.getContext();F.hdr=R.capabilities.isWebGL2&&(R.extensions.has('EXT_color_buffer_float')||R.extensions.has('EXT_color_buffer_half_float'));
 const P={};F.P=P;P.cam=new T.OrthographicCamera(-1,1,1,-1,0,1);P.sc=new T.Scene();P.q=new T.Mesh(new T.PlaneGeometry(2,2));P.sc.add(P.q);
 P.bright=new T.ShaderMaterial({uniforms:{t:{value:null},th:{value:F.hdr?1.85:.96},px:{value:new T.Vector2()}},vertexShader:FSV,
  fragmentShader:'uniform sampler2D t;uniform float th;uniform vec2 px;varying vec2 vUv;void main(){vec3 c=(texture2D(t,vUv+px*vec2(-1.,-1.)).rgb+texture2D(t,vUv+px*vec2(1.,-1.)).rgb+texture2D(t,vUv+px*vec2(-1.,1.)).rgb+texture2D(t,vUv+px).rgb)*.25;float l=dot(c,vec3(.2126,.7152,.0722));gl_FragColor=vec4(c*smoothstep(th,th+.6,l),1.);}'});
 P.blur=new T.ShaderMaterial({uniforms:{t:{value:null},d:{value:new T.Vector2()}},vertexShader:FSV,
  fragmentShader:'uniform sampler2D t;uniform vec2 d;varying vec2 vUv;void main(){vec3 c=texture2D(t,vUv).rgb*.227;c+=(texture2D(t,vUv+d*1.385).rgb+texture2D(t,vUv-d*1.385).rgb)*.316;c+=(texture2D(t,vUv+d*3.231).rgb+texture2D(t,vUv-d*3.231).rgb)*.07;gl_FragColor=vec4(c,1.);}'});
 P.comp=new T.ShaderMaterial({uniforms:{t:{value:null},b1:{value:null},b2:{value:null},bk:{value:.3},ex:{value:1.05},flash:{value:new T.Vector4(0,0,0,0)},white:{value:0},ab:{value:0}},vertexShader:FSV,
  fragmentShader:`uniform sampler2D t,b1,b2;uniform float bk,ex,white,ab;uniform vec4 flash;varying vec2 vUv;
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){vec2 o=(vUv-.5);vec3 c;if(ab>0.){c.r=texture2D(t,vUv+o*ab).r;c.g=texture2D(t,vUv).g;c.b=texture2D(t,vUv-o*ab).b;}else c=texture2D(t,vUv).rgb;
 c+=(texture2D(b1,vUv).rgb*.6+texture2D(b2,vUv).rgb*.9)*bk;c=aces(c*ex);c=pow(c,vec3(1./2.2));
 float l=dot(c,vec3(.299,.587,.114));c=mix(vec3(l),c,1.08);c*=1.-dot(o,o)*.55;c=mix(c,vec3(1.,.98,.96),white);c=mix(c,flash.rgb,flash.a);gl_FragColor=vec4(c,1.);}`});
 P.rt=[];}
function postSize(w,h){const P=F.P;for(const r of P.rt)r.dispose();const type=F.hdr?T.HalfFloatType:T.UnsignedByteType;
 P.main=new T.WebGLRenderTarget(w,h,{type,depthBuffer:true});if(F.ren.capabilities.isWebGL2)P.main.samples=F.q>.8?4:2;
 const qw=Math.max(16,w>>2),qh=Math.max(16,h>>2),ew=Math.max(8,w>>3),eh=Math.max(8,h>>3);
 P.a=new T.WebGLRenderTarget(qw,qh,{type});P.b=new T.WebGLRenderTarget(qw,qh,{type});P.c=new T.WebGLRenderTarget(ew,eh,{type});P.d=new T.WebGLRenderTarget(ew,eh,{type});
 for(const r of [P.a,P.b,P.c,P.d])r.texture.minFilter=r.texture.magFilter=T.LinearFilter;P.rt=[P.main,P.a,P.b,P.c,P.d];}
function pass(mat,dst){const P=F.P;P.q.material=mat;F.ren.setRenderTarget(dst);F.ren.render(P.sc,P.cam);}
function postRender(){const P=F.P,R=F.ren;R.setRenderTarget(P.main);R.render(F.sc,F.cam);
 P.bright.uniforms.t.value=P.main.texture;P.bright.uniforms.px.value.set(1/P.main.width,1/P.main.height);pass(P.bright,P.a);
 P.blur.uniforms.t.value=P.a.texture;P.blur.uniforms.d.value.set(1/P.a.width,0);pass(P.blur,P.b);P.blur.uniforms.t.value=P.b.texture;P.blur.uniforms.d.value.set(0,1/P.a.height);pass(P.blur,P.a);
 P.blur.uniforms.t.value=P.a.texture;P.blur.uniforms.d.value.set(1/P.c.width,0);pass(P.blur,P.c);P.blur.uniforms.t.value=P.c.texture;P.blur.uniforms.d.value.set(0,1/P.c.height);pass(P.blur,P.d);
 const c=P.comp.uniforms;c.t.value=P.main.texture;c.b1.value=P.a.texture;c.b2.value=P.d.texture;pass(P.comp,null);}

/* ---------- mundo ---------- */
const CLOUD_BOT=150,CLOUD_TOP=372;
function rockTex(){const N=256;return canvasTex(N,N,(g,w,h)=>{const id=g.createImageData(w,h);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){let n=0,a=.5,P=4;for(let o=0;o<5;o++){n+=a*pn(x/N*P,y/N*P,P);a*=.5;P*=2;}
  const band=Math.floor((y/N*12+pn(x/N*4,y/N*4,4)*1.6))%3;const st=band===0?.82:band===1?1:.9;
  let rd=0,b=.5,Q=8;for(let o=0;o<3;o++){rd+=b*(1-Math.abs(pn(x/N*Q+11,y/N*Q*.5,Q)*2-1));b*=.5;Q*=2;}const crack=rd>.78?(rd-.78)*3.2:0;
  const streak=pn(x/N*32,y/N*2,32)*.18;
  const v=clamp((.35+n*.75)*st-crack*.55-streak+.08,0,1.2);const i=(y*w+x)*4;id.data[i]=clamp(v*200,0,255);id.data[i+1]=clamp(v*222,0,255);id.data[i+2]=clamp(v*228,0,255);id.data[i+3]=255;}
 g.putImageData(id,0,0);},true,true);}
function canyonW(s){return 30+5*Math.sin(s*.0061)+3*Math.sin(s*.017+1.3);}
function canyonH(s,x){/* altura del terreno a una distancia lateral x del centro del río */
 const w=canyonW(s),d=Math.abs(x),side=x<0?-1:1;const k=smooth(clamp((s-(CANYON0-120))/160,0,1))*(1-smooth(clamp((s-(CANYON1+60))/240,0,1)));
 if(d<w)return -7;const n=fbm(s*.018+side*40,d*.05,4),n2=fbm(s*.006-side*9,d*.012,3);
 const wall=Math.min(1,(d-w)/(9+n*7));const top=62+n2*85;let h=-7+(top+7)*Math.pow(wall,.7);if(d>w+30)h=top+fbm(s*.01,d*.03,3)*22-(d-w-30)*.05;
 return lerp(-14,h+(n-.5)*6,k);}
function buildCanyon(){const NX=46,W2=170,xs=[];for(let i=0;i<NX;i++){const t=i/(NX-1)*2-1;xs.push(Math.sign(t)*Math.pow(Math.abs(t),1.6)*W2);}
 const pos=[],col=[],uv=[],idx=[];const s0=CANYON0-140,s1=CANYON1+320,ds=5;let rows=0;
 const rock=hexC('#e6dcd2'),wet=hexC('#7a8a92'),moss=hexC('#b8c890'),snow=hexC('#f4f6fa'),dark=hexC('#8a8c98');
 for(let s=s0;s<=s1;s+=ds){const q=fr(s),r=[-Math.cos(q.h),0,Math.sin(q.h)];
  for(let i=0;i<NX;i++){const x=xs[i],h=canyonH(s,x);pos.push(q.x+r[0]*x,h,q.z+r[2]*x);
   const hp=canyonH(s,x+2),slope=Math.abs(hp-h)/2;let c=slope>.9?rock:moss;if(h<8)c=[lerp(wet[0],c[0],clamp(h/8,0,1)),lerp(wet[1],c[1],clamp(h/8,0,1)),lerp(wet[2],c[2],clamp(h/8,0,1))];
   if(h>105&&slope<1.4)c=snow;const v=.85+hash(s,i)*.25;col.push(c[0]*v,c[1]*v,c[2]*v);uv.push(s*.018+x*.004,h*.03);}
  if(rows>0){const a=(rows-1)*NX,b=rows*NX;for(let i=0;i<NX-1;i++){idx.push(a+i,b+i,a+i+1,a+i+1,b+i,b+i+1);}}rows++;}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
 const m=new T.Mesh(g,new T.MeshLambertMaterial({map:W.rock,vertexColors:true,side:T.DoubleSide}));F.sc.add(m);W.canyon=m;}
function island(R,H,x,z,seed){const g=new T.SphereGeometry(1,56,30),p=g.attributes.position,c=[];const sand=hexC('#a88466'),grass=hexC('#3a5530'),rk=hexC('#4a4250'),dk=hexC('#2c2632');
 for(let i=0;i<p.count;i++){let vx=p.getX(i),vy=p.getY(i),vz=p.getZ(i);const n=fbm(vx*2.2+seed,vz*2.2+vy*1.7,4);const k=.75+n*.6;
  let y=vy>0?vy*H*k*(1+.4*fbm(vx*5+seed,vz*5,2)):vy*8;p.setXYZ(i,x+vx*R*k,y-3,z+vz*R*k);
  const yy=y-3;let cc=yy<2.5?sand:(yy>H*.5?rk:(fbm(vx*7,vz*7+seed,2)>.5?grass:rk));if(yy>H*.85)cc=dk;c.push(...cc);}
 g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.computeVertexNormals();return g;}
function nearPath(x,z,r,s0,s1){const P=W.path;for(let i=Math.max(0,s0|0);i<Math.min(P.length,s1|0);i+=6){if(Math.hypot(P[i].x-x,P[i].z-z)<r)return true;}return false;}
function buildWorld(){W={path:buildPath(),skyU:[],puffU:[],pools:[],loaded:0,rings:[],props:[]};const sc=F.sc;
 W.nrm=normalTex();W.cfTex=cloudFloorTex();W.puff=puffTex();W.glowT=glowTex();
 /* texturas pintadas estilo anime (Magnific); si no cargan, se usan las procedurales */
 const TL=new T.TextureLoader(),lt=(f,rep,srgb,fb)=>{const t=TL.load(BASE+f,()=>{t.ok=1;},undefined,()=>{if(fb){t.image=fb.image;t.needsUpdate=true;}});if(srgb)t.encoding=T.sRGBEncoding;if(rep)t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t;};
 const rk=rockTex();W.rock=lt('tex-canyon.webp',1,1,rk);W.astT=lt('tex-asteroid.webp',1,1,rk);W.hullT=lt('tex-hull.webp',1,1,null);W.cloudS=lt('tex-clouds.webp',0,0,null);W.xpT=lt('tex-explosion.webp',0,0,null);W.cloudS.premultiplyAlpha=false;
 /* luces */
 W.hemi=new T.HemisphereLight(0xb8a8ff,0x40304a,.55);sc.add(W.hemi);W.sun=new T.DirectionalLight(0xffc89a,1.9);sc.add(W.sun);sc.add(W.sun.target);
 sc.fog=new T.Fog(0xb08aa0,180,1100);
 /* cielo */
 W.sky=new T.Mesh(new T.SphereGeometry(1800,40,24),skyMat());W.sky.renderOrder=-5;sc.add(W.sky);
 /* mar: plano que sigue a la cámara */
 W.sea=new T.Mesh(new T.PlaneGeometry(9000,9000,1,1),waterMat());W.sea.rotation.x=-Math.PI/2;W.sea.renderOrder=-2;sc.add(W.sea);W.seaU=W.sea.material.uniforms;
 /* islas a los lados del mar */
 const im=new T.MeshLambertMaterial({vertexColors:true});
 for(let k=0;k<26;k++){const s=rnd(60,CANYON0-150),side=Math.random()<.5?-1:1,d=rnd(70,360),R=rnd(20,70)*(d>200?1.8:1),H=rnd(18,70)*(d>200?1.7:1);const p=toWorld(s,side*d,0);
  if(nearPath(p[0],p[2],R+45,s-500,s+500))continue;const m=new T.Mesh(island(R,H,0,0,k*7.1),im);m.position.set(p[0],-8,p[2]);sc.add(m);}
 /* cañón */
 buildCanyon();
 /* cascada: arco de roca arriba y cortina de agua que hay que atravesar */
 {const q=frame(FALLS);const w=canyonW(FALLS)+10;const cg=new T.PlaneGeometry(w*2,120,1,1);
  const cm=new T.ShaderMaterial({uniforms:{time:{value:0}},transparent:true,depthWrite:false,side:T.DoubleSide,
   vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:`uniform float time;varying vec2 vUv;float h(float x){return fract(sin(x*91.7)*437.5);}
void main(){float col=floor(vUv.x*90.);float sp=.6+h(col)*.8;float y=vUv.y+time*sp*.55+h(col*3.1);float st=smoothstep(.2,1.,fract(y*3.+h(col*7.)))*(.55+.45*h(col*1.7));
 float edge=smoothstep(0.,.08,vUv.x)*smoothstep(1.,.92,vUv.x);float a=(.35+st*.6)*edge*smoothstep(0.,.12,vUv.y);gl_FragColor=vec4(vec3(1.25,1.35,1.45)*(.8+st*.5),a*.85);}`});
  const cur=new T.Mesh(cg,cm);cur.position.set(q.q.x,52,q.q.z);cur.rotation.y=q.q.h;cur.renderOrder=4;sc.add(cur);W.falls=cm;
  const ag=new T.BoxGeometry(w*2+40,22,14);const arch=new T.Mesh(ag,new T.MeshLambertMaterial({map:W.rock,color:0xd8d0c8}));arch.position.set(q.q.x,118,q.q.z);arch.rotation.y=q.q.h;sc.add(arch);}
 /* nubes: capa del ascenso, techo de nubes y torres sueltas por encima */
 const L=[],L2=[];
 for(let s=4500;s<7100;s+=6){for(let k=0;k<2;k++){const side=rnd(-1,1);const lat=side*rnd(10,240);const q=frame(s);const y=rnd(CLOUD_BOT,CLOUD_TOP+10);
   const x=q.q.x+q.r[0]*lat+rnd(-30,30),z=q.q.z+q.r[2]*lat+rnd(-30,30);if(Math.abs(y-q.q.y)<14&&Math.abs(lat)<26)continue;
   L.push([x,y,z,rnd(40,95),rnd(.75,1.05),rnd(-.25,.25),rnd(.6,.92),Math.floor(Math.random()*4)]);}}
 for(let s=5600;s<7200;s+=7){for(const side of [-1,1]){if(Math.random()<.5)continue;const q=frame(s);const lat=side*rnd(30,260);
   L2.push([q.q.x+q.r[0]*lat,CLOUD_TOP+rnd(-4,26),q.q.z+q.r[2]*lat,rnd(60,140),rnd(.95,1.15),rnd(-.2,.2),rnd(.75,.95),Math.floor(Math.random()*4)]);}}
 W.puffs=puffSystem(L.concat(L2),1100);sc.add(W.puffs);
 /* niebla de la cascada */
 {const M=[];for(let i=0;i<40;i++){const p=toWorld(FALLS+rnd(-14,20),rnd(-canyonW(FALLS),canyonW(FALLS)),0);M.push([p[0],rnd(-2,16),p[2],rnd(18,34),1.15,rnd(0,6.28),rnd(.35,.6)]);}
  W.mist=puffSystem(M,500);sc.add(W.mist);}
 W.cfloor=new T.Mesh(new T.PlaneGeometry(9000,9000),cloudFloorMat());W.cfloor.rotation.x=-Math.PI/2;W.cfloor.position.y=CLOUD_TOP;W.cfloor.renderOrder=-1;sc.add(W.cfloor);W.cfU=W.cfloor.material.uniforms;
 /* anillos: sueltos y en cadenas que dibujan una curva (la cadena completa da escudo y sobrecarga) */
 const rg=new T.TorusGeometry(4.2,.32,10,40),rgB=new T.TorusGeometry(5.2,.42,10,48);
 W.ringMat=new T.MeshBasicMaterial({color:new T.Color(.6,2.2,2.6),transparent:true,opacity:.95,fog:false});
 W.ringGold=new T.MeshBasicMaterial({color:new T.Color(2.6,1.9,.5),transparent:true,opacity:1,fog:false});
 W.ringDim=new T.MeshBasicMaterial({color:new T.Color(.35,.38,.45),transparent:true,opacity:.35,fog:false});
 const disc=new T.MeshBasicMaterial({color:new T.Color(.3,.9,1.1),transparent:true,opacity:.06,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,fog:false}),discG=new T.CircleGeometry(4.9,32);
 const putRing=(r,big)=>{const m=new T.Mesh(big?rgB:rg,W.ringMat);const p=toWorld(r.s,r.ox,r.oy);m.position.set(p[0],p[1],p[2]);const q=frame(r.s);m.lookAt(p[0]+q.f[0],p[1]+q.f[1],p[2]+q.f[2]);
  if(big){const d=new T.Mesh(discG,disc);m.add(d);r.disc=d;}sc.add(m);r.m=m;r.R=big?5.2:4.2;W.rings.push(r);};
 const CH=[[560,5,38],[1480,6,36],[2900,4,34],[3560,4,34],[5000,5,40],[6280,6,38],[8100,6,40],[8520,7,36],[8860,6,38],[9820,5,40],[10500,5,40]];
 const busy=s=>CH.some(([a,n,st])=>s>a-60&&s<a+n*st+60);
 const RS=[300,520,760,1050,1300,1650,1900,2150,2700,3050,3400,3800,4250,4900,5200,5500,6000,6300,6650,6950,7350,7700,8050,8250,8450,8650,8850,9500,10100,10700,11150];
 for(const s of RS){if(busy(s))continue;putRing({s,ox:rnd(-9,9),oy:rnd(-4,5),got:false},false);}
 for(const [s0,n,st] of CH){const C={n,got:0,broken:false,rings:[]};const ph=rnd(0,6),amp=s0>2380&&s0<4700?5:9,ampy=s0>2380&&s0<4700?2.5:4.5;
  for(let i=0;i<n;i++){const k=i/(n-1);const r={s:s0+i*st,ox:Math.sin(ph+k*2.6)*amp,oy:1+Math.cos(ph*1.3+k*2.2)*ampy,got:false,ch:C,ci:i};putRing(r,true);C.rings.push(r);}}
 /* cinturón de asteroides: rocas de decorado instanciadas alrededor de la ruta */
 {const g=rockGeo(1),m=new T.MeshLambertMaterial({map:W.astT,color:0xd8d2e0});const N=650;const im=new T.InstancedMesh(g,m,N);const M4=new T.Matrix4(),Q=new T.Quaternion(),E3=new T.Euler(),V=new T.Vector3(),SC=new T.Vector3();let n=0;
  for(let i=0;i<N*3&&n<N;i++){const s=rnd(BELT0-250,BOSS0+900),q=frame(s);const lat=(Math.random()<.5?-1:1)*rnd(26,340),v=rnd(-170,170);if(Math.abs(lat)<30&&Math.abs(v)<24)continue;
   const far=Math.hypot(lat,v);const sc=rnd(2,7)*(1+far/90);V.set(q.q.x+q.r[0]*lat+q.u[0]*v,q.q.y+q.r[1]*lat+q.u[1]*v,q.q.z+q.r[2]*lat+q.u[2]*v);E3.set(rnd(0,6),rnd(0,6),rnd(0,6));Q.setFromEuler(E3);SC.set(sc,sc*rnd(.7,1),sc*rnd(.7,1.1));M4.compose(V,Q,SC);im.setMatrixAt(n++,M4);}
  im.count=n;im.instanceMatrix.needsUpdate=true;im.frustumCulled=false;F.sc.add(im);W.belt=im;}
 /* brillos y humo */
 W.gD=Pool(900,true,W.glowT);W.gS=Pool(500,false,W.puff);
 setSky('sunset','clouds',0);
}

/* ---------- modelos: la ORION lisa y la flota del Coro ---------- */
function lathe(prof,seg,mat){const g=new T.LatheGeometry(prof.map(p=>new T.Vector2(p[0],p[1])),seg);g.rotateX(Math.PI/2);return new T.Mesh(g,mat);}
function wingShape(pts,depth,mat,bevel){const sh=new T.Shape();sh.moveTo(pts[0][0],pts[0][1]);for(let i=1;i<pts.length;i++)sh.lineTo(pts[i][0],pts[i][1]);sh.closePath();
 const g=new T.ExtrudeGeometry(sh,{depth,bevelEnabled:!!bevel,bevelThickness:.06,bevelSize:.06,bevelSegments:1});g.translate(0,0,-depth/2);g.rotateX(Math.PI/2);return new T.Mesh(g,mat);}
function buildOrion(env){const G=new T.Group();
 const white=new T.MeshStandardMaterial({color:0xf2f4f8,metalness:.35,roughness:.32,envMap:env,envMapIntensity:1.1});
 const red=new T.MeshStandardMaterial({color:0xd0202c,metalness:.3,roughness:.35,envMap:env});
 const dark=new T.MeshStandardMaterial({color:0x2a2e3a,metalness:.7,roughness:.4,envMap:env});
 const glass=new T.MeshStandardMaterial({color:0x2a64ff,metalness:.9,roughness:.08,envMap:env,envMapIntensity:1.6,emissive:0x0a1a50});
 /* fuselaje: el morro mira a +z */
 const body=lathe([[0,-4.4],[.78,-4.3],[.95,-3],[1.02,-1],[.98,.8],[.82,2.3],[.55,3.3]],18,white);G.add(body);
 const nose=lathe([[.55,3.3],[.42,3.9],[.25,4.5],[.08,5],[0,5.15]],18,red);G.add(nose);
 const can=new T.Mesh(new T.SphereGeometry(1,20,12,0,Math.PI*2,0,Math.PI/2),glass);can.scale.set(.6,.62,1.55);can.position.set(0,.62,1.45);G.add(can);
 /* alas en flecha con borde de ataque rojo */
 for(const sd of [-1,1]){const w=wingShape([[0,1.6],[5.6*sd,-2.6],[5.7*sd,-3.5],[0,-3.3]].map(p=>[p[0],p[1]]),.24,white,true);w.position.y=-.15;G.add(w);
  const le=wingShape([[.2*sd,1.75],[5.65*sd,-2.45],[5.7*sd,-2.85],[.2*sd,1.15]],.27,red);le.position.y=-.15;G.add(le);
  const tip=new T.Mesh(new T.BoxGeometry(.14,.9,1.5),red);tip.position.set(5.66*sd,.3,-3.1);G.add(tip);
  /* deriva doble inclinada */
  const fin=wingShape([[0,-1.5],[0,-4.2],[1.9,-4.6],[1.7,-3.7]],.14,white);fin.rotation.z=Math.PI/2-sd*.28;fin.position.set(.85*sd,.5,0);G.add(fin);
  const fint=new T.Mesh(new T.BoxGeometry(.16,.5,1),red);fint.position.set(sd*(.85+1.8*Math.sin(.28)),.5+1.8*Math.cos(.28)+.1,-4.2);fint.rotation.z=-sd*.28;G.add(fint);
  /* toberas */
  const eng=new T.Mesh(new T.CylinderGeometry(.48,.56,1.6,14),dark);eng.rotation.x=Math.PI/2;eng.position.set(.72*sd,-.12,-4.2);G.add(eng);
  const noz=new T.Mesh(new T.CircleGeometry(.4,14),new T.MeshBasicMaterial({color:new T.Color(1.2,2.4,4.2)}));noz.position.set(.72*sd,-.12,-5.01);noz.rotation.y=Math.PI;G.add(noz);
  const intake=new T.Mesh(new T.BoxGeometry(.5,.55,1.6),dark);intake.position.set(1.05*sd,-.05,.2);G.add(intake);}
 /* llama de los motores */
 const fg=new T.ConeGeometry(.42,3.4,12,1,true);fg.rotateX(-Math.PI/2);fg.translate(0,0,-1.7);
 const fm=new T.MeshBasicMaterial({color:new T.Color(.6,1.2,2.6),transparent:true,opacity:.6,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide});
 G.flames=[];for(const sd of [-1,1]){const f=new T.Mesh(fg,fm);f.position.set(.72*sd,-.12,-5);G.add(f);G.flames.push(f);}
 G.noz=[new T.Vector3(-.72,-.12,-5.2),new T.Vector3(.72,-.12,-5.2)];G.tips=[new T.Vector3(-5.72,-.1,-3.3),new T.Vector3(5.72,-.1,-3.3)];
 G.scale.setScalar(.82);return G;}
function buildFighter(env){const G=new T.Group();
 const hull=new T.MeshStandardMaterial({color:0x2a2036,metalness:.75,roughness:.3,envMap:env});
 const trim=new T.MeshStandardMaterial({color:0x5a3a72,metalness:.6,roughness:.35,envMap:env});
 const glow=new T.MeshBasicMaterial({color:new T.Color(3,.4,2)});
 const b=new T.Mesh(new T.OctahedronGeometry(1,0),hull);b.scale.set(.9,.6,3.2);G.add(b);
 for(const sd of [-1,1]){const w=wingShape([[0,-.8],[4.2*sd,1.6],[4.4*sd,.9],[0,-2.2]],.18,trim);G.add(w);
  const e=new T.Mesh(new T.BoxGeometry(.25,.12,1.8),glow);e.position.set(2.3*sd,.12,.2);e.rotation.y=-sd*.5;G.add(e);}
 const eye=new T.Mesh(new T.SphereGeometry(.38,10,8),glow);eye.position.set(0,.3,1.6);G.add(eye);
 G.scale.setScalar(.85);return G;}
function buildBoat(env){const G=new T.Group();const hull=new T.MeshStandardMaterial({color:0x4a4658,metalness:.5,roughness:.45,envMap:env});
 const deck=new T.MeshStandardMaterial({color:0x7a7088,metalness:.4,roughness:.5,envMap:env});
 const h=new T.Mesh(new T.BoxGeometry(4,1.6,11),hull);h.position.y=.4;G.add(h);const bow=new T.Mesh(new T.ConeGeometry(2,4,4),hull);bow.rotation.x=Math.PI/2;bow.rotation.y=Math.PI/4;bow.position.set(0,.4,7.4);bow.scale.set(1,1,.8);G.add(bow);
 const tw=new T.Mesh(new T.BoxGeometry(2.4,2,3),deck);tw.position.set(0,2,-1.5);G.add(tw);const gun=new T.Mesh(new T.CylinderGeometry(.22,.22,3.2,8),hull);gun.rotation.x=-.9;gun.position.set(0,3.2,0);G.add(gun);
 const l=new T.Mesh(new T.SphereGeometry(.3,8,6),new T.MeshBasicMaterial({color:new T.Color(3,.5,1.5)}));l.position.set(0,3.2,-1.5);G.add(l);return G;}
function buildDrone(env){const G=new T.Group();const m=new T.MeshStandardMaterial({color:0x3a3444,metalness:.8,roughness:.3,envMap:env});
 G.add(new T.Mesh(new T.IcosahedronGeometry(1.4,1),m));for(let i=0;i<3;i++){const sp=new T.Mesh(new T.ConeGeometry(.35,2.2,6),m);const a=i/3*Math.PI*2;sp.position.set(Math.cos(a)*1.6,Math.sin(a)*1.6,-.4);sp.rotation.z=a-Math.PI/2;G.add(sp);}
 const eye=new T.Mesh(new T.SphereGeometry(.6,12,8),new T.MeshBasicMaterial({color:new T.Color(4,.5,.6)}));eye.position.z=1.1;G.add(eye);return G;}
function rockGeo(d){const g=new T.IcosahedronGeometry(1,d===undefined?2:d),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=.7+fbm(x*2+3,y*2+z*1.3,3)*.6;p.setXYZ(i,x*k,y*k*.85,z*k);}g.computeVertexNormals();return g;}
function buildFrigate(env){const G=new T.Group();
 const hull=new T.MeshStandardMaterial({color:0x564a6e,metalness:.6,roughness:.38,envMap:env,envMapIntensity:1.3});const pl=new T.MeshStandardMaterial({color:0x7a6a92,metalness:.55,roughness:.42,envMap:env,envMapIntensity:1.3});
 const glow=new T.MeshBasicMaterial({color:new T.Color(3.2,.5,2.4)}),win=new T.MeshBasicMaterial({color:new T.Color(2.6,2,1.2)});
 const B=(w,h,d,x,y,z,m)=>{const o=new T.Mesh(new T.BoxGeometry(w,h,d),m||hull);o.position.set(x,y,z);G.add(o);return o;};
 B(12,6,50,0,0,0);B(8,3,30,0,4,4,pl);B(4,5,6,0,8,-4,pl);B(3.4,.6,.2,0,9.2,-.95,win);B(30,1,14,0,0,-6,pl);B(16,8,8,0,0,-27);
 const nose=new T.Mesh(new T.ConeGeometry(7,18,4),hull);nose.rotation.x=Math.PI/2;nose.rotation.y=Math.PI/4;nose.position.z=33;nose.scale.set(1,1,.6);G.add(nose);
 for(const sd of [-1,1]){B(.3,.4,40,sd*6.1,1.5,2,glow);B(.4,.3,12,sd*14,.6,-6,glow);B(2,7,10,sd*15,3,-10,pl);}
 G.eng=[];for(const x of [-5,0,5]){const e=new T.Mesh(new T.CylinderGeometry(2.2,2.6,4,16),hull);e.rotation.x=Math.PI/2;e.position.set(x,0,-31);G.add(e);const d=new T.Mesh(new T.CircleGeometry(1.9,16),glow);d.position.set(x,0,-33.05);d.rotation.y=Math.PI;G.add(d);G.eng.push(d);}
 const core=new T.Mesh(new T.SphereGeometry(2.6,20,14),new T.MeshBasicMaterial({color:new T.Color(4,1.2,3.4)}));core.position.set(0,-5.2,-28);G.add(core);G.core=core;
 const sh=new T.Mesh(new T.SphereGeometry(4.4,24,16),new T.MeshBasicMaterial({color:new T.Color(.5,1.6,2.4),transparent:true,opacity:.28,blending:T.AdditiveBlending,depthWrite:false}));sh.position.copy(core.position);G.add(sh);G.shield=sh;
 G.tur=[];for(const [x,y,z] of [[-8,.9,-10],[8,.9,-10],[-3.6,-3.4,-18],[3.6,-3.4,-18]]){const t=new T.Group();if(y<0)t.rotation.z=Math.PI;const b=new T.Mesh(new T.CylinderGeometry(1.5,1.8,1.4,12),pl);t.add(b);
  const h=new T.Mesh(new T.BoxGeometry(2.2,1.4,2.4),hull);h.position.y=1;t.add(h);const br=new T.Mesh(new T.CylinderGeometry(.28,.28,3.2,8),hull);br.rotation.x=Math.PI/2;br.position.set(0,1.1,-2.4);t.add(br);
  const l=new T.Mesh(new T.SphereGeometry(.45,10,8),glow);l.position.set(0,1.9,0);t.add(l);t.position.set(x,y,z);G.add(t);G.tur.push(t);}
 toonify(G,{th:.12,map:W.hullT});return G;}
function buildMine(env){const G=new T.Group();const m=new T.MeshStandardMaterial({color:0x3a3036,metalness:.8,roughness:.35,envMap:env});G.add(new T.Mesh(new T.IcosahedronGeometry(1.3,1),m));
 for(const d of [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]]){const c=new T.Mesh(new T.ConeGeometry(.28,1.1,6),m);c.position.set(d[0]*1.45,d[1]*1.45,d[2]*1.45);c.lookAt(d[0]*3,d[1]*3,d[2]*3);c.rotateX(Math.PI/2);G.add(c);}
 const l=new T.Mesh(new T.SphereGeometry(.5,10,8),new T.MeshBasicMaterial({color:new T.Color(4,.4,.4)}));G.add(l);return G;}
/* sombreado cel: 3 tonos y contorno oscuro (cara trasera desplazada por la normal) */
let GRAD3=null,OUTM={};
function grad3(){if(GRAD3)return GRAD3;const d=new Uint8Array([70,70,70,255,165,165,165,255,255,255,255,255]);GRAD3=new T.DataTexture(d,3,1,T.RGBAFormat);GRAD3.minFilter=GRAD3.magFilter=T.NearestFilter;GRAD3.needsUpdate=true;return GRAD3;}
function outMat(th,col){const k=th+'|'+col;if(OUTM[k])return OUTM[k];return OUTM[k]=new T.ShaderMaterial({uniforms:{c:{value:new T.Color(col)}},side:T.BackSide,
 vertexShader:'void main(){vec3 p=position+normal*'+th.toFixed(3)+';gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',fragmentShader:'uniform vec3 c;void main(){gl_FragColor=vec4(c,1.);}'});}
function toonify(G,o){o=o||{};const th=o.th||.06,list=[];G.traverse(m=>{if(m.isMesh&&m.material&&m.material.isMeshStandardMaterial)list.push(m);});
 for(const m of list){const s0=m.material,useMap=!!o.map;const c=s0.color.clone();if(useMap)c.lerp(new T.Color(1,1,1),.5);const t=new T.MeshToonMaterial({color:c,gradientMap:grad3(),emissive:s0.emissive||0x000000,map:useMap?o.map:null});
  m.material=t;if(!m.geometry.attributes.normal)continue;const ol=new T.Mesh(m.geometry,outMat(th,o.oc||'#0b0710'));m.add(ol);}
 return G;}
function buildMissile(col,tip,glow){const G=new T.Group();const b=new T.MeshStandardMaterial({color:col}),r=new T.MeshStandardMaterial({color:tip});
 const body=new T.Mesh(new T.CylinderGeometry(.22,.22,2.2,10),b);body.rotation.x=Math.PI/2;G.add(body);
 const nose=new T.Mesh(new T.ConeGeometry(.22,.7,10),r);nose.rotation.x=Math.PI/2;nose.position.z=1.45;G.add(nose);
 for(let i=0;i<4;i++){const f=new T.Mesh(new T.BoxGeometry(.05,.55,.55),r);const a=i*Math.PI/2+Math.PI/4;f.position.set(Math.cos(a)*.42,Math.sin(a)*.42,-.85);f.rotation.z=a-Math.PI/2;G.add(f);}
 const fl=new T.Mesh(new T.ConeGeometry(.2,1.2,8,1,true),new T.MeshBasicMaterial({color:new T.Color(...glow),transparent:true,opacity:.85,blending:T.AdditiveBlending,depthWrite:false}));fl.rotation.x=-Math.PI/2;fl.position.z=-1.7;G.add(fl);
 toonify(G,{th:.05});return G;}
function buildModels(){const pm=new T.PMREMGenerator(F.ren);const src=F.tc.sunset.clone();src.encoding=T.sRGBEncoding;src.mapping=T.EquirectangularReflectionMapping;src.needsUpdate=true;const env=pm.fromEquirectangular(src).texture;pm.dispose();W.env=env;
 W.M={fighter:buildFighter(env),boat:buildBoat(env),drone:buildDrone(env),rock:new T.Mesh(rockGeo(),new T.MeshLambertMaterial({map:W.rock,color:0xe8e2dc})),
  mine:buildMine(env),ast:new T.Mesh(rockGeo(2),new T.MeshLambertMaterial({map:W.astT,color:0xeae4f0})),
  mis:new T.Mesh(new T.CylinderGeometry(.16,.16,1.6,6).rotateX(Math.PI/2),new T.MeshBasicMaterial({color:0xdddddd}))};
 W.M.swarm=buildFighter(env);W.M.swarm.scale.setScalar(.62);
 /* cel + contorno: naves, enemigos y fragata; el casco pintado va en enemigos y fragata */
 for(const k of ['fighter','boat','drone','mine','swarm'])toonify(W.M[k],{th:.07,map:W.hullT});
 W.misP=buildMissile(0xf4f4f8,0xd0202c,[1.6,2.2,3.4]);W.misE=buildMissile(0x3a2a3e,0xff3a5a,[3.4,1.4,.5]);W.misE.scale.setScalar(1.25);
 S.ship=toonify(buildOrion(env),{th:.06});F.sc.add(S.ship);}

/* ---------- estado ---------- */
function fresh(){return{t:0,s:4,ox:0,oy:0,tox:0,toy:0,vox:0,voy:0,hull:100,inv:2,roll:0,rollCd:0,rollDir:1,fireT:0,misCd:0,locks:[],lockT:0,od:0,odT:0,slow:0,trauma:0,
 E:[],bolts:[],kb:[],mis:[],fx:[],sm:[],beams:[],bolt:[],kills:0,dodges:0,hits:0,rings:0,ringsT:0,retries:2,score:0,done:false,endT:0,fail:false,dead:0,
 sec:'sea',said:{},queue:[],talk:null,talkT:0,banner:'',bannerSub:'',bannerT:0,warn:0,wet:0,white:0,flash:0,flashC:[1,.2,.25],ev:0,trail:[[],[]],cp:4,lightT:3,hint:''};}
const TALK={sora:['Sora','assets/v91_assets/sora.webp'],mara:['Mara Venn','assets/v91_assets/mara.webp'],nilo:['Nilo','assets/v91_assets/nilo.webp']};
function say(w,t,d=4){S.queue.push([w,t,d]);}
function banner(t,sub,d=2.4){S.banner=t;S.bannerSub=sub||'';S.bannerT=d;}
function kick(tr){S.trauma=Math.min(1,S.trauma+tr);if(tr>.35)try{(!window.ORIONFX||window.ORIONFX.vibOn())&&navigator.vibrate&&navigator.vibrate(28);}catch(e){}}
/* ---------- guion de la misión (por distancia) ---------- */
const EV=[];
function ev(s,f){EV.push([s,f]);}
function script(){EV.length=0;
 ev(30,()=>{banner('MISIÓN 06B','MÁS ALLÁ DEL CIELO',3);say('sora','Te marco el camino con anillos. Atraviésalos todos seguidos: la cadena completa recarga escudo y sobrecarga.');say('nilo','Arrastra el dedo para volar y mantén DISPARO para abrir fuego. ESQUIVA hace un tonel: si lo haces justo antes del impacto, el tiempo se frena.',5.4);});
 for(const s of [380,600,760,980,1200,1420,1640,1860,2050])ev(s,()=>formation(5,s===380?3:pick([3,4,5])));
 for(const s of [700,1520,2260])ev(s,()=>swarm(s%2?1:-1));
 ev(370,()=>say('mara','Cazas del Coro de frente. Apunta con la nave y mantén DISPARO.'));
 for(const s of [470,520,1280,1350,1420,2120,2190])ev(s,()=>spawnBoat(s+220));
 ev(470,()=>say('nilo','Lanchas en el agua. Baja para alcanzarlas o esquiva su fuego.'));
 for(const s of [980,1840])ev(s,()=>{escort(-1);escort(1);});
 ev(CANYON0-60,()=>{banner('CAÑÓN DE LAS CASCADAS','',2.4);say('sora','Te sigo por el cañón. Cuidado con las rocas que caen de las paredes.');music('canyon');});
 for(const s of [2560,2700,2820,3000,3160,3340,3520,3700,3920,4100,4280,4420])ev(s-140,()=>{for(let i=0;i<pick([2,3]);i++)wallDrone(s+rnd(-20,30));});
 for(const s of [2720,3020,3380,3720,4140])ev(s-150,()=>rock(s));
 for(const [i,s] of [[0,3260],[1,3820],[2,4390]].map(a=>a))ev(s-200,()=>{slit(s);if(i===0)say('nilo','Una rendija en la roca. Solo cabes de lado: ¡TONEL justo al cruzarla!',4.5);});
 ev(FALLS-260,()=>say('mara','Al fondo, la cascada. Atraviésala: no te seguirán ahí dentro.'));
 ev(4640,()=>{banner('ASCENSO','atraviesa la tormenta',2.4);say('sora','Arriba, Orion. Sube a través de las nubes hasta la órbita.');music('fleet');});
 for(const s of [4960,5100,5220,5360,5480,5620])ev(s,()=>{for(let i=0;i<3;i++)cloudFighter(i);});
 ev(4900,()=>say('nilo','Rayos. Mira la columna que se ilumina y apártate.'));
 for(const s of [5120,5380,6560])ev(s,()=>homing());
 ev(5110,()=>say('mara','¡Misil fijado! Tonel en el último momento.',3.2));
 ev(5800,()=>{banner('SOBRE LAS NUBES','',2.4);say('sora','Ya casi estás fuera. Esos cazas llevan láser: la línea roja marca dónde va a disparar.',4.6);});
 for(const s of [5940,6420])ev(s,()=>{escort(-1,true);escort(1,true);});
 for(const s of [6050,6200,6500,6760,6900])ev(s,()=>formation(5,4));
 for(const s of [6120,6620])ev(s,()=>swarm(s%2?1:-1));
 ev(7000,()=>{banner('SALIDA A LA ÓRBITA','',2.4);say('sora','Sube, Orion. Atraviesa la última capa: ahí arriba ya no hay nubes donde esconderse.');});
 ev(7900,()=>{banner('ÓRBITA','',2.4);music('space');say('mara','Patrullas del Coro en órbita. Limpia el paso antes del cinturón.');say('nilo','Recoge los anillos. El escudo tiene que llegar lleno a la fragata.');});
 for(const s of [8000,8350,8700,8980])ev(s,()=>swarm(s%2?1:-1));
 for(const s of [8180,8560,8840])ev(s,()=>formation(5,5));
 ev(8420,()=>{escort(-1,true);escort(1,true);});
 ev(BELT0,()=>{banner('CINTURÓN DE ASTEROIDES','',2.4);say('sora','El Coro ha minado el paso del cinturón. Las rocas grandes se parten si les disparas.');});
 for(let s=BELT0+60;s<BOSS0-200;s+=rnd(55,85))ev(s,()=>{asteroid(S.s+280);if(Math.random()<.45)asteroid(S.s+300);});
 for(let s=BELT0+260;s<BOSS0-250;s+=rnd(190,260))ev(s,()=>{mine(S.s+260);if(Math.random()<.5)mine(S.s+280);});
 ev(BELT0+250,()=>say('nilo','Minas rojas: se acercan solas. Derríbalas antes de que te toquen.',4));
 for(const s of [9450,9750,10150,10600,10950])ev(s,()=>formation(5,4));
 for(const s of [9600,10350,10800])ev(s,()=>swarm(s%2?1:-1));
 ev(10250,()=>{escort(-1,true);escort(1,true);});
 ev(BOSS0,()=>{banner('FRAGATA DEL CORO','',2.6);sfx('bossWarn',.7,300);music('boss');spawnBoss();say('mara','Es la fragata que guarda el paso. Primero sus cuatro torretas, luego el núcleo de abajo.',4.6);});
 EV.sort((a,b)=>a[0]-b[0]);}
/* ---------- enemigos ---------- */
function addE(type,o){const e=Object.assign({type,t:0,hp:2,fire:rnd(.6,1.4),vs:SPD,hit:0,ph:rnd(0,6)},o);const src=W.M[{boat:'boat',wd:'drone',rock:'rock',ast:'ast',mine:'mine',sw:'swarm'}[type]||'fighter'];
 e.mesh=src.clone();if(type==='rock'||type==='ast'){e.mesh.scale.setScalar(e.r||5);e.mesh.rotation.set(rnd(0,6),rnd(0,6),rnd(0,6));}F.sc.add(e.mesh);S.E.push(e);return e;}
function formation(n0,n){const base=rnd(-6,6),boy=rnd(-2,5);for(let i=0;i<n;i++){const k=i-(n-1)/2;addE('head',{s:S.s+300+Math.abs(k)*14,ox:clamp(base+k*5,-OXR,OXR),oy:boy+Math.abs(k)*.6,vs:-26,hp:2});}}
function escort(side,laser){addE('esc',{s:S.s-50,ox:side*20,oy:5,vs:SPD+55,hp:4,side,laser:!!laser,stay:rnd(6,8),fire:2});}
function spawnBoat(s){const side=Math.random()<.5?-1:1;const q=fr(s);addE('boat',{s,ox:side*rnd(6,26),oy:-q.y+.2,vs:7,hp:3,fire:rnd(.4,1)});}
function wallDrone(s){const side=Math.random()<.5?-1:1;addE('wd',{s,ox:side*(canyonW(s)-2),oy:rnd(-3,9),vs:0,hp:2,side,act:false,fire:rnd(.8,1.4)});}
function rock(s){const side=Math.random()<.5?-1:1;const e=addE('rock',{s,ox:side*40,oy:46,vs:0,hp:7,side,r:rnd(4.5,6),t0:0,fall:false});e.vox=-side*rnd(20,26);e.voy=-26;}
function cloudFighter(i){addE('cf',{s:S.s+170+i*22,ox:rnd(-12,12),oy:-50-i*8,vs:SPD*.55,hp:2,rise:true,ty:rnd(-1,7)});}
function homing(){S.warn=1.4;sfx('klaxon',.35,300);setTimeout(()=>{if(!S||!F.on)return;sfx('missile',.6);S.mis2=S.mis2||[];for(let i=0;i<2;i++)S.kb.push({s:S.s+140,ox:rnd(-10,10),oy:rnd(-2,8),vs:-55,home:1,t:0,big:1,wx:(i?1:-1)*rnd(10,16),wy:rnd(4,9)});},1400);}
function asteroid(s){const r=Math.random()<.4?rnd(4,6.2):rnd(2,3.4);addE('ast',{s,ox:rnd(-14,14),oy:rnd(-8,8),vs:0,r,hp:r>3.5?8:3,vox:rnd(-1.5,1.5),voy:rnd(-1,1),spx:rnd(-.6,.6),spy:rnd(-.6,.6)});}
function swarm(side){const n=6,base=rnd(-2,6);for(let i=0;i<n;i++)addE('sw',{s:S.s+170+i*9,ox:side*24,oy:base+Math.sin(i)*2,vs:SPD*.62,hp:1,side,k:i,fire:rnd(1.6,3.2)});
 if(!S.said.swarm){S.said.swarm=1;say('sora','¡Enjambre cruzando! Barre la línea con DISPARO.',3);}}
function mine(s){addE('mine',{s,ox:rnd(-12,12),oy:rnd(-6,7),vs:0,hp:1});}
/* ---------- jefe: la fragata del Coro ---------- */
const BSC=1.6;
function spawnBoss(){if(S.boss){F.sc.remove(S.boss.G);}const G=buildFrigate(W.env);G.scale.setScalar(BSC);F.sc.add(G);const B={G,s:S.s+420,dist:420,ox:0,oy:4,t:0,phase:1,sweepT:4.5,misT:4,ringT:2.5,dead:0,gone:false,parts:[]};S.boss=B;
 G.tur.forEach((t,i)=>B.parts.push({kind:'tur',i,mesh:t,lx:t.position.x*BSC,ly:(t.position.y+(t.position.y<0?-1:1))*BSC,lz:t.position.z*BSC,r:3.6,hp:22,max:22,s:0,ox:0,oy:0,isPart:1,fire:rnd(1,2.2),hit:0}));
 B.core={kind:'core',lx:0,ly:-5.2*BSC,lz:-28*BSC,r:4.6,hp:120,max:120,isPart:1,s:0,ox:0,oy:0,shield:true,hit:0};B.parts.push(B.core);for(const p of B.parts)partPos(B,p);}
function partPos(B,p){p.s=B.s+p.lz;p.ox=B.ox-p.lx;p.oy=B.oy+p.ly;}
function partHit(p,n){const B=S.boss;if(!B||p.gone||B.dead)return;if(p.shield){S.fx.push({p:toWorld(p.s,p.ox,p.oy),t:0,d:.15,s0:5,s1:1,c:[.6,1.8,2.6],a:.8});return;}
 p.hp-=n;p.hit=.08;S.fx.push({p:toWorld(p.s,p.ox,p.oy),t:0,d:.12,s0:6,s1:1,c:[2.6,2,1.4],a:1});
 if(p.hp<=0){p.gone=true;if(p.kind==='tur'){p.mesh.visible=false;boom(p.s,p.ox,p.oy,true);S.score+=400;S.kills++;
   if(B.parts.every(q=>q.kind==='core'||q.gone)){B.core.shield=false;B.G.shield.visible=false;B.phase=2;banner('¡NÚCLEO EXPUESTO!','',1.8);say('sora','El escudo ha caído. ¡Al núcleo, Orion!',3);sfx('charged',.6);}}
  else{B.dead=3;banner('¡FRAGATA DERRIBADA!','',2.6);S.score+=2500;S.kills++;sfx('explodeBig',1);kick(1);S.white=.7;S.sweep=null;S.kb=S.kb.filter(k=>!k.home);}}}
function updateBoss(dt){const B=S.boss;if(!B||B.gone)return;B.t+=dt;for(const p of B.parts)p.hit=Math.max(0,p.hit-dt);
 B.dist=lerp(B.dist,B.phase===2?95:110,Math.min(1,dt*.7));B.s=S.s+B.dist;B.ox=Math.sin(B.t*.35)*4;B.oy=4+Math.sin(B.t*.5)*1.5;for(const p of B.parts)partPos(B,p);
 if(B.dead){B.dead-=dt;if(Math.random()<dt*10){const p=pick(B.parts);boom(p.s+rnd(-12,12),p.ox+rnd(-9,9),p.oy+rnd(-4,4),Math.random()<.4);}
  if(B.dead<=0){B.gone=true;F.sc.remove(B.G);boom(B.s,B.ox,B.oy,true);S.white=.9;fleetReveal();}return;}
 for(const p of B.parts){if(p.kind!=='tur'||p.gone)continue;p.fire-=dt;if(p.fire<=0&&!S.dead){p.fire=rnd(1.5,2.3);shoot({s:p.s,ox:p.ox,oy:p.oy,vs:SPD},75);}}
 B.sweepT-=dt;if(B.sweepT<=0&&!S.sweep&&!S.dead){B.sweepT=B.phase===2?5.4:8.5;const dir=Math.random()<.5?-1:1;S.sweep={t:0,w:1.15,dur:1.5,dir,ox:-dir*19,hit:false};sfx('bossWarn',.5,300);
  if(!S.said.sweep){S.said.sweep=1;say('nilo','¡Barrido de láser! Haz el tonel justo cuando la pared roja te alcance.',4);}}
 if(B.phase===2&&!S.dead){B.misT-=dt;if(B.misT<=0){B.misT=6.5;S.warn=1.2;sfx('klaxon',.35,300);for(let i=0;i<4;i++)S.kb.push({s:B.core.s,ox:B.core.ox+rnd(-7,7),oy:B.core.oy+rnd(-3,4),vs:-SPD+12,home:1,t:-i*.2,wx:(i%2?1:-1)*rnd(12,20),wy:rnd(-6,8)});}
  B.ringT-=dt;if(B.ringT<=0){B.ringT=3.4;for(let i=0;i<8;i++){const a=i/8*Math.PI*2;S.kb.push({s:B.core.s,ox:B.core.ox,oy:B.core.oy,vs:-SPD-50,vox:Math.cos(a)*7,voy:Math.sin(a)*5,t:0});}sfx('gun',.3,90);}}
 if(S.s>16500&&!S.dead){banner('LA FRAGATA ESCAPA','',2);S.hull=0;S.dead=2.2;S.ship.visible=false;}}
function fleetReveal(){S.fleet=[];for(let i=0;i<6;i++){const G=buildFrigate(W.env);G.scale.setScalar(rnd(1.8,2.8));F.sc.add(G);S.fleet.push({G,s:S.s+rnd(800,1400),ox:(i%2?1:-1)*rnd(60,230),oy:rnd(15,80)});}
 say('sora','Ahí está la flota del Coro. Lo has conseguido, Orion: ahora vamos a por ellos.',4.6);banner('MISIÓN 06B COMPLETADA','la flota del Coro, a la vista',4.5);music('victory');S.done=true;S.endT=6;}
function misGone(m){if(m.mesh){F.sc.remove(m.mesh);m.mesh=null;}if(m.tr){m.tr.dead=S.t;}}
function chainBreak(C){if(C.broken)return;C.broken=true;for(const q of C.rings)if(!q.got){q.m.material=W.ringDim;}}
function slit(s){const gx=rnd(-6,6),q=frame(s);const G=new T.Group();const m=new T.MeshLambertMaterial({map:W.rock,color:0xd8d0c8});
 const wl=40;for(const sd of [-1,1]){const w=wl,b=new T.Mesh(new T.BoxGeometry(w,90,6),m);const cx=gx+sd*(2.7+w/2);const p=toWorld(s,cx,0);b.position.set(p[0],q.q.y+18,p[2]);b.rotation.y=q.q.h;G.add(b);
  const e=new T.Mesh(new T.BoxGeometry(.35,60,6.2),new T.MeshBasicMaterial({color:new T.Color(.5,2.6,3)}));const pe=toWorld(s,gx+sd*2.75,0);e.position.set(pe[0],q.q.y+12,pe[2]);e.rotation.y=q.q.h;G.add(e);}
 F.sc.add(G);S.E.push({type:'slit',s,gx,ox:gx,oy:0,hp:1e9,vs:0,mesh:G,t:0});}
/* ---------- jugador ---------- */
function shipPos(o){return toWorld(S.s,S.ox,S.oy,o);}
function hurt(n,label,force){if(S.dead||(!force&&(S.inv>0||S.roll>0))||(force&&S.inv>0))return;S.hull-=n;S.hits++;S.inv=1;kick(.75);sfx('hit',.85);S.flash=.38;S.flashC=[1,.18,.22];if(label)banner(label,'',.9);
 if(S.hull<=0){S.hull=0;S.dead=2.2;boom(S.s,S.ox,S.oy,true);S.ship.visible=false;}}
function dodge(){S.roll=.5;S.rollCd=.6;S.rollDir=S.vox>=0?1:-1;sfx('dash',.55,80);let p=false;
 for(const b of S.kb)if(b.s-S.s<(b.home?24:14)&&b.s-S.s>-2&&Math.abs(b.ox-S.ox)<6&&Math.abs(b.oy-S.oy)<6)p=true;
 for(const z of S.beams)if(z.t<z.w+.05&&z.t>z.w-.45)p=true;for(const l of S.bolt)if(l.t<l.w+.05&&l.t>l.w-.4&&Math.abs(l.ox-S.ox)<6)p=true;
 for(const e of S.E)if(e.type==='slit'&&e.s-S.s<9&&e.s-S.s>-1)p=true;
 if(S.sweep&&S.sweep.t>S.sweep.w-.1&&Math.abs(S.sweep.ox-S.ox)<8)p=true;
 if(p){S.dodges++;S.slow=.55;S.od=Math.min(100,S.od+22);banner('¡ESQUIVA PERFECTA!','',.8);sfx('parry',.7,90);}}
function boom(s,ox,oy,big,water){const p=toWorld(s,ox,oy);sfx(big?'explodeBig':'explode',big?.9:.6);kick(big?.55:.2);
 (S.xp||(S.xp=[])).push({p:p.slice(),t:0,d:big?.9:.6,sz:big?34:17,rot:rnd(0,6.28)});if(big)S.xp.push({p:[p[0]+rnd(-3,3),p[1]+rnd(-2,3),p[2]+rnd(-3,3)],t:-.12,d:.8,sz:22,rot:rnd(0,6.28)});
 S.fx.push({p,t:0,d:.16,s0:big?18:9,s1:big?24:12,c:[2.2,1.8,1.3],a:.7});
 for(let i=0;i<(big?14:7);i++){const v=[rnd(-1,1),rnd(-.6,1),rnd(-1,1)];const k=rnd(8,22);S.fx.push({p:p.slice(),v:v.map(x=>x*k),t:0,d:rnd(.35,.8),s0:rnd(5,10),s1:1,c:pick([[3,2.2,1],[2.6,1.2,.4],[2,.6,.2]]),a:1});}
 for(let i=0;i<(water?14:big?10:6);i++){const v=water?[rnd(-2,2),rnd(8,20),rnd(-2,2)]:[rnd(-3,3),rnd(1,5),rnd(-3,3)];S.sm.push({p:p.slice(),v,t:0,d:rnd(1,1.8),s0:water?4:3,s1:water?rnd(10,16):rnd(9,14),c:water?[1.2,1.25,1.35]:pick([[.22,.18,.22],[.3,.25,.28]]),a:water?.7:.75});}}
function kill(e){if(e.type==='ast'&&e.r>3.5)for(let i=0;i<3;i++)addE('ast',{s:e.s+rnd(-2,2),ox:e.ox,oy:e.oy,vs:0,r:rnd(1.4,2.1),hp:2,vox:rnd(-7,7),voy:rnd(-6,6),spx:rnd(-2,2),spy:rnd(-2,2)});
 S.kills++;S.score+=e.type==='esc'?300:e.type==='rock'?120:e.type==='sw'?90:150;S.od=Math.min(100,S.od+9);boom(e.s,e.ox,e.oy,e.type==='esc'||e.type==='rock',e.type==='boat');
 e.gone=true;}
/* ---------- actualización ---------- */
function update(dt,raw){S.t+=dt;S.bannerT-=raw;S.talkT-=raw;S.trauma=Math.max(0,S.trauma-raw*1.7);S.inv=Math.max(0,S.inv-dt);S.roll=Math.max(0,S.roll-dt);S.rollCd=Math.max(0,S.rollCd-dt);S.misCd=Math.max(0,S.misCd-dt);
 S.odT=Math.max(0,S.odT-dt);S.warn=Math.max(0,S.warn-raw);S.wet=Math.max(0,S.wet-raw*.4);S.white=Math.max(0,S.white-raw*1.6);S.flash=Math.max(0,S.flash-raw*1.8);F.dodgeQ=Math.max(0,F.dodgeQ-raw);
 if(S.talkT<=0&&S.queue.length){const q=S.queue.shift();S.talk={who:q[0],text:q[1]};S.talkT=q[2];sfx('radio',.3,300);}
 if(S.dead){S.dead-=raw;if(S.dead<=0){if(S.retries>0){S.retries--;S.dead=0;S.hull=60;S.s=S.cp;S.E.forEach(e=>{if(e.mesh&&e.type!=='slit')F.sc.remove(e.mesh);});S.E=S.E.filter(e=>e.type==='slit');for(const m of S.mis)misGone(m);for(const b of S.kb)misGone(b);S.mis=[];S.kb=[];S.beams=[];S.bolt=[];S.sweep=null;S.ship.visible=true;S.inv=2.5;if(S.boss){F.sc.remove(S.boss.G);S.boss=null;if(S.s>=BOSS0)setTimeout(()=>{if(S&&!S.boss&&S.s>=BOSS0)spawnBoss();},600);}
   while(S.ev>0&&EV[S.ev-1][0]>S.s)S.ev--;banner('REINTENTO','quedan '+S.retries,1.6);}else{S.fail=true;S.done=true;S.endT=.1;}}}
 if(F.bot)bot();
 /* tramo y guion */
 const sc=secAt(S.s);if(sc.id!==S.sec){S.sec=sc.id;if(sc.id!=='end')S.cp=sc.s+10;}
 while(S.ev<EV.length&&S.s>=EV[S.ev][0]){try{EV[S.ev][1]();}catch(e){console.warn(e);}S.ev++;}
 /* control */
 const k=F.keys;let kx=0,ky=0;if(k.ArrowLeft||k.KeyA)kx-=1;if(k.ArrowRight||k.KeyD)kx+=1;if(k.ArrowUp||k.KeyW)ky+=1;if(k.ArrowDown||k.KeyS)ky-=1;
 const oxr=S.sec==='canyon'?Math.min(OXR,canyonW(S.s)-11):OXR;const oyMin=Math.max(-OYR,2.6-fr(S.s).y);
 if(kx||ky){S.tox=clamp(S.tox+kx*30*raw,-oxr,oxr);S.toy=clamp(S.toy+ky*22*raw,oyMin,OYR);}S.tox=clamp(S.tox,-oxr,oxr);S.toy=clamp(S.toy,oyMin,OYR);
 if(!S.dead){S.s+=SPD*(S.odT>0?1.12:1)*dt;}
 const px=S.ox,py=S.oy;S.ox=lerp(S.ox,S.tox,Math.min(1,dt*10));S.oy=lerp(S.oy,S.toy,Math.min(1,dt*10));S.vox=(S.ox-px)/Math.max(.001,dt);S.voy=(S.oy-py)/Math.max(.001,dt);
 if(F.dodgeQ>0&&S.roll<=0&&S.rollCd<=0&&!S.dead)dodge();
 /* anillos */
 for(const r of W.rings){if(r.got||r.miss)continue;if(r.ch&&S.s>r.s+2.5){r.miss=true;chainBreak(r.ch);continue;}if(Math.abs(r.s-S.s)>1.5)continue;if(Math.hypot(r.ox-S.ox,r.oy-S.oy)<(r.R||4.2)+.6){r.got=true;r.m.visible=false;S.rings++;S.hull=Math.min(100,S.hull+(r.ch?4:8));S.score+=100;S.od=Math.min(100,S.od+(r.ch?6:10));sfx('power',.45,80);
  if(r.ch){const C=r.ch;C.got++;if(C.got===C.n&&!C.broken){S.score+=600;S.od=Math.min(100,S.od+30);S.hull=Math.min(100,S.hull+10);S.chains=(S.chains||0)+1;banner('¡CADENA ×'+C.n+'!','escudo y sobrecarga',1.4);sfx('charged',.6,100);kick(.2);}else if(!C.broken)S.chainPop={t:.7,n:C.got,of:C.n};}
  const p=toWorld(r.s,r.ox,r.oy);for(let i=0;i<14;i++){const a=i/14*Math.PI*2,q=frame(r.s);S.fx.push({p:p.slice(),v:[ (q.r[0]*Math.cos(a)+q.u[0]*Math.sin(a))*14,(q.r[1]*Math.cos(a)+q.u[1]*Math.sin(a))*14,(q.r[2]*Math.cos(a)+q.u[2]*Math.sin(a))*14],t:0,d:.45,s0:3.4,s1:1,c:[.8,2.4,2.8],a:.9});}}}
 /* cascada: al cruzarla, gotas en la cámara */
 if(!S.said.falls&&S.s>FALLS){S.said.falls=1;S.wet=1;S.white=.6;sfx('dash',.5);kick(.25);}
 /* disparo: solo mientras se mantiene DISPARO */
 S.fireT-=dt;S.muz=Math.max(0,(S.muz||0)-dt);if(F.fireHeld&&S.fireT<=0&&S.roll<=0&&!S.dead){S.fireT=S.odT>0?.065:.1;for(const o of [-1.5,1.5])S.bolts.push({s:S.s+3,ox:S.ox+o,oy:S.oy-.2,life:0});S.muz=.05;sfx('gun',.14,70);}
 for(const b of S.bolts){b.life+=dt;b.s+=330*dt;if(b.life>1.1)b.dead=true;
  for(const e of S.E){if(b.dead||e.gone||e.type==='slit')continue;const R=e.type==='rock'||e.type==='ast'?e.r*.95:e.type==='mine'?2.2:e.type==='boat'?4:e.type==='wd'?2.4:e.type==='sw'?2.6:3.2;
   if(Math.abs(b.s-e.s)<4&&Math.abs(b.ox-e.ox)<R&&Math.abs(b.oy-e.oy)<R*.8){b.dead=true;e.hp--;e.hit=.08;S.fx.push({p:toWorld(b.s,b.ox,b.oy),t:0,d:.12,s0:7,s1:1,c:[1.6,2.4,3],a:1});if(e.hp<=0)kill(e);}}
  for(const e of S.E)if(e.type==='slit'&&!b.dead&&Math.abs(b.s-e.s)<3&&Math.abs(b.ox-e.gx)>2.6)b.dead=true;
  for(const k of S.kb)if(k.home&&!k.dead&&!b.dead&&Math.abs(b.s-k.s)<4&&Math.abs(b.ox-k.ox)<2.4&&Math.abs(b.oy-k.oy)<2.4){b.dead=true;k.dead=true;boom(k.s,k.ox,k.oy,false);S.score+=50;}
  const B=S.boss;if(B&&!B.dead&&!B.gone&&!b.dead){for(const p of B.parts){if(p.gone)continue;if(Math.abs(b.s-p.s)<4&&Math.abs(b.ox-p.ox)<p.r&&Math.abs(b.oy-p.oy)<p.r){b.dead=true;partHit(p,1);break;}}
   if(!b.dead&&b.s>B.s-34*BSC&&b.s<B.s+34*BSC&&Math.abs(b.ox-B.ox)<6.2*BSC&&Math.abs(b.oy-B.oy)<3.2*BSC){b.dead=true;S.fx.push({p:toWorld(b.s,b.ox,b.oy),t:0,d:.1,s0:4,s1:1,c:[1.6,1.4,1.8],a:.8});}}}
 S.bolts=S.bolts.filter(b=>!b.dead);
 /* misiles propios: mantener para fijar, soltar para lanzar */
 if(F.misHeld&&S.misCd<=0){S.lockT-=dt;if(S.lockT<=0&&S.locks.length<3){S.lockT=.2;const bp=S.boss&&!S.boss.dead&&!S.boss.gone?S.boss.parts.filter(p=>!p.gone&&!p.shield):[];const c=S.E.filter(e=>!e.gone&&e.type!=='slit'&&e.s>S.s+8&&e.s<S.s+260).concat(bp).filter(e=>!S.locks.includes(e)).sort((a,b)=>a.s-b.s)[0];if(c){S.locks.push(c);sfx('lock',.4,60);}}}
 if(!F.misHeld&&S.locks.length){S.locks.forEach((q,i)=>S.mis.push({s:S.s,ox:S.ox,oy:S.oy,q,t:0,ax:(i-(S.locks.length-1)/2)*14+rnd(-4,4),ay:rnd(6,11)}));S.locks=[];S.misCd=1.6;sfx('missile',.6);}
 for(const m of S.mis){m.t+=dt;const q=m.q,k2=Math.min(1,dt*(1.6+m.t*7));const fade=Math.max(0,1-m.t*2.2);m.s=lerp(m.s,q.s,k2)+SPD*dt;m.ox=lerp(m.ox,q.ox,k2)+m.ax*fade*dt;m.oy=lerp(m.oy,q.oy,k2)+m.ay*fade*dt;
  if(Math.abs(m.s-q.s)<3||m.t>1.8){m.dead=true;if(!q.gone){if(q.isPart)partHit(q,6);else{q.hp=0;kill(q);}}}}
 for(const m of S.mis)if(m.dead)misGone(m);
 S.mis=S.mis.filter(m=>!m.dead);S.locks=S.locks.filter(e=>!e.gone);
 /* enemigos */
 for(const e of S.E){if(e.gone)continue;e.t+=dt;e.hit=Math.max(0,e.hit-dt);e.ph+=dt;const d=e.s-S.s;
  if(e.type==='head'){e.s+=e.vs*dt;e.ox+=Math.sin(e.ph*1.3)*3*dt;e.fire-=dt;if(e.fire<=0&&d>50&&d<230){e.fire=rnd(1.4,2.2);shoot(e,90);}
   if(Math.abs(d)<3&&Math.abs(e.ox-S.ox)<3.5&&Math.abs(e.oy-S.oy)<3){hurt(14,'¡CHOQUE!');e.hp=0;kill(e);}if(d<-30)e.gone=true;}
  else if(e.type==='esc'){if(e.t<e.stay){if(d<62)e.vs=SPD+55*(1-d/62)+4;else e.vs=lerp(e.vs,SPD,dt*3);e.ox=lerp(e.ox,e.side*6+Math.sin(e.ph*.9)*7,dt*1.5);e.oy=lerp(e.oy,3+Math.sin(e.ph*1.4)*3,dt*1.5);}
   else e.vs+=40*dt;e.s+=e.vs*dt;e.fire-=dt;if(e.fire<=0&&d>25&&e.t<e.stay){e.fire=e.laser?rnd(2.2,2.8):rnd(1.2,1.8);if(e.laser)S.beams.push({e,ox:S.ox,oy:S.oy,t:0,w:.95});else shoot(e,70);}
   if(d>500)e.gone=true;}
  else if(e.type==='boat'){e.s+=e.vs*dt;e.fire-=dt;if(e.fire<=0&&d>40&&d<220){e.fire=rnd(1.1,1.7);shoot(e,60,1);}if(d<-30)e.gone=true;}
  else if(e.type==='wd'){if(!e.act&&d<120){e.act=true;e.vs=SPD*.8;}if(e.act){e.ox=lerp(e.ox,e.side*rnd(4,9),dt*.9);e.s+=e.vs*dt;e.fire-=dt;if(e.fire<=0&&d>18){e.fire=rnd(1.2,1.8);shoot(e,75);}}if(d<-25)e.gone=true;}
  else if(e.type==='rock'){if(!e.fall&&d<135){e.fall=true;sfx('bossWarn',.25,400);}if(e.fall){e.ox+=e.vox*dt;e.oy+=e.voy*dt;e.voy-=6*dt;e.mesh.rotation.x+=dt*1.3;e.mesh.rotation.z+=dt*.8;}
   if(Math.abs(d)<e.r&&Math.hypot(e.ox-S.ox,e.oy-S.oy)<e.r+1.6)hurt(22,'¡ROCA!',true);if(d<-20||e.oy<-40)e.gone=true;}
  else if(e.type==='cf'){e.s+=e.vs*dt;if(e.rise){e.oy=lerp(e.oy,e.ty,dt*1.8);if(Math.abs(e.oy-e.ty)<1){e.rise=false;e.vs=SPD*.35;}}e.fire-=dt;if(!e.rise&&e.fire<=0&&d>40){e.fire=rnd(1.3,2);shoot(e,80);}if(d<-30)e.gone=true;}
  else if(e.type==='ast'){e.ox+=e.vox*dt;e.oy+=e.voy*dt;e.mesh.rotation.x+=e.spx*dt;e.mesh.rotation.y+=e.spy*dt;
   if(Math.abs(d)<e.r+1&&Math.hypot(e.ox-S.ox,e.oy-S.oy)<e.r+1.4){hurt(18,'¡ASTEROIDE!',true);e.hp=0;kill(e);}if(d<-25)e.gone=true;}
  else if(e.type==='sw'){const u=clamp(e.t/3.4,0,1);e.ox=e.side*lerp(24,-24,smooth(u));e.oy+=Math.cos(e.t*2.6+e.k)*2.4*dt;e.s+=e.vs*dt;e.fire-=dt;if(e.fire<=0&&d>40){e.fire=rnd(2,3.4);shoot(e,70);}
   if(Math.abs(d)<2.6&&Math.abs(e.ox-S.ox)<2.6&&Math.abs(e.oy-S.oy)<2.4){hurt(10,'¡CHOQUE!');e.hp=0;kill(e);}if(e.t>3.6||d<-20)e.gone=true;}
  else if(e.type==='mine'){e.s+=e.vs*dt;if(d<150){e.ox=lerp(e.ox,S.ox,Math.min(1,dt*.9));e.oy=lerp(e.oy,S.oy,Math.min(1,dt*.9));e.vs=-14;}e.mesh.rotation.y+=dt*2;
   if(Math.abs(d)<2.6&&Math.hypot(e.ox-S.ox,e.oy-S.oy)<2.8&&!S.dead){hurt(16,'¡MINA!');e.hp=0;kill(e);}if(d<-20)e.gone=true;}
  else if(e.type==='slit'){if(!e.passed&&d<0){e.passed=true;const off=Math.abs(S.ox-e.gx);if(S.roll>0?off>1.9:off>.9)hurt(S.roll>0||off<2.6?14:24,'¡RENDIJA!',true);}if(d<-60){F.sc.remove(e.mesh);e.gone=true;}}}
 for(const e of S.E)if(e.gone&&e.mesh&&e.type!=='slit'){F.sc.remove(e.mesh);e.mesh=null;}S.E=S.E.filter(e=>!e.gone);
 /* balas, misiles enemigos, láseres y rayos */
 for(const b of S.kb){b.t+=dt;if(b.home){const k3=Math.min(1,dt*(b.t<1.2?1.6:.5));b.ox=lerp(b.ox,S.ox,k3)+(b.wx||0)*Math.max(0,1-b.t*1.5)*dt;b.oy=lerp(b.oy,S.oy,k3)+(b.wy||0)*Math.max(0,1-b.t*1.5)*dt;}
  b.s+=(b.vs+SPD)*dt;b.ox+=(b.vox||0)*dt;b.oy+=(b.voy||0)*dt;if(b.t>5||b.s<S.s-12)b.dead=true;
  if(!b.dead&&Math.abs(b.s-S.s)<(b.home?2.6:1.8)&&Math.abs(b.ox-S.ox)<(b.home?2.4:1.7)&&Math.abs(b.oy-S.oy)<(b.home?2.4:1.6)){b.dead=true;hurt(b.home?18:8);if(b.home)boom(b.s,b.ox,b.oy,false);}}
 for(const b of S.kb)if(b.dead&&b.home)misGone(b);
 S.kb=S.kb.filter(b=>!b.dead);
 for(const z of S.beams){z.t+=dt;if(z.t<z.w&&!z.e.gone){z.ox=lerp(z.ox,S.ox,dt*.8);z.oy=lerp(z.oy,S.oy,dt*.8);}if(z.t>=z.w&&!z.hitd){z.hitd=true;sfx('charged',.5,100);if(Math.abs(z.ox-S.ox)<2.2&&Math.abs(z.oy-S.oy)<2.2)hurt(14,'¡LÁSER!');}if(z.t>z.w+.28||z.e.gone&&z.t<z.w)z.dead=true;}
 S.beams=S.beams.filter(z=>!z.dead);
 if((S.sec==='climb'&&S.s>4880)||(S.sec==='above'&&S.s<6900)){S.lightT-=dt;if(S.lightT<=0){S.lightT=S.sec==='climb'?rnd(1.6,2.4):rnd(2.6,3.6);S.bolt.push({s:S.s+SPD*1.15,ox:clamp(S.ox+rnd(-4,4),-OXR,OXR),t:0,w:1.15});}}
 for(const l of S.bolt){l.t+=dt;if(l.t>=l.w&&!l.hitd){l.hitd=true;S.white=Math.max(S.white,.35);kick(.3);sfx('explodeBig',.35,200);if(Math.abs(l.ox-S.ox)<3.4&&Math.abs(l.s-S.s)<8)hurt(15,'¡RAYO!');}if(l.t>l.w+.3)l.dead=true;}
 S.bolt=S.bolt.filter(l=>!l.dead);
 /* partículas */
 for(const L of [S.fx,S.sm]){for(const p of L){p.t+=dt;if(p.v){p.p[0]+=p.v[0]*dt;p.p[1]+=p.v[1]*dt;p.p[2]+=p.v[2]*dt;if(L===S.fx)p.v[1]-=9*dt;}}}
 if(S.xp){for(const x of S.xp)x.t+=dt;S.xp=S.xp.filter(x=>x.t<x.d);}
 S.fx=S.fx.filter(p=>p.t<p.d);S.sm=S.sm.filter(p=>p.t<p.d);if(S.sm.length>480)S.sm.splice(0,S.sm.length-480);
 updateBoss(dt);if(S.fleet)for(const f of S.fleet)f.s+=SPD*.82*dt;
 if(S.sweep){const w=S.sweep;w.t+=dt;if(w.t>=w.w){const k=(w.t-w.w)/w.dur;w.ox=lerp(-w.dir*19,w.dir*19,clamp(k,0,1));
   if(!w.hit&&Math.abs(w.ox-S.ox)<1.9){w.hit=true;hurt(16,'¡BARRIDO!');}if(k>=1)S.sweep=null;}}
 if(S.od>=100&&S.odT<=0){S.od=0;S.odT=6;banner('OVERDRIVE','cadencia doble',1.3);sfx('power',.6);}
 if(S.done){S.endT-=raw;if(S.endT<=0)end(!S.fail);}}
function shoot(e,sp){const d=Math.max(20,e.s-S.s),tt=Math.max(.4,d/(sp+SPD-e.vs));
 S.kb.push({s:e.s-2,ox:e.ox,oy:e.oy,vs:e.vs-SPD-sp,vox:(S.ox-e.ox)/tt,voy:(S.oy-e.oy)/tt,t:0});sfx('gun',.18,90);}

/* ---------- ambientes por tramo ---------- */
const ENV={sea:{fog:'#b98a9c',fn:220,ff:1500,deep:[.03,.025,.07],shal:[.12,.08,.16],sun:'#ffc89a',si:1.9,hs:'#a898e0',hg:'#3a2a40',hi:.55},
 canyon:{fog:'#8aa2ac',fn:70,ff:640,deep:[.01,.09,.1],shal:[.04,.34,.32],sun:'#ffe0c0',si:1.6,hs:'#a8c8ff',hg:'#304a40',hi:.85},
 cloud:{fog:'#d6c4c8',fn:8,ff:190},space:{fog:'#06070e',fn:900,ff:7000,deep:[.03,.025,.07],shal:[.12,.08,.16],sun:'#fff4ea',si:2.8,hs:'#4a5a88',hg:'#0a0a14',hi:.45},above:{fog:'#c9a2a4',fn:300,ff:1900,deep:[.03,.025,.07],shal:[.12,.08,.16],sun:'#ffd2a8',si:2.1,hs:'#c8b8ff',hg:'#a08088',hi:.9}};
const C3=c=>new T.Color(c);
let tV,tV2,tQ;
function envAt(s,y){const a=s<CANYON0-120?ENV.sea:s<CANYON0?mixE(ENV.sea,ENV.canyon,(s-(CANYON0-120))/120):s<CANYON1?ENV.canyon:s<CANYON1+200?mixE(ENV.canyon,ENV.above,(s-CANYON1)/200):s<7000?ENV.above:s<7700?mixE(ENV.above,ENV.space,(s-7000)/700):ENV.space;
 const inC=smooth(clamp((y-CLOUD_BOT)/25,0,1))*(1-smooth(clamp((y-(CLOUD_TOP-12))/24,0,1)));return{e:a,inC};}
function mixE(a,b,t){t=smooth(clamp(t,0,1));const o={};for(const k in a){const va=a[k],vb=b[k]===undefined?va:b[k];
 if(typeof va==='number')o[k]=lerp(va,vb,t);else if(Array.isArray(va))o[k]=va.map((x,i)=>lerp(x,vb[i],t));else{const c=C3(va).lerp(C3(vb),t);o[k]='#'+c.getHexString();}}return o;}
const SUNLON=-.503,SUNEL=.08;
function render(dt){if(!tV){tV=new T.Vector3();tV2=new T.Vector3();tQ=new T.Quaternion();}
 const t=S.t,cam=F.cam;
 /* nave */
 const sp=shipPos(),q=frame(S.s);S.ship.position.set(sp[0],sp[1],sp[2]);S.ship.up.set(q.u[0],q.u[1],q.u[2]);tV.set(sp[0]+q.f[0],sp[1]+q.f[1],sp[2]+q.f[2]);S.ship.lookAt(tV);
 let bank=clamp(-S.vox*.028,-.85,.85);if(S.roll>0)bank=(1-S.roll/.5)*Math.PI*2*S.rollDir;S.ship.rotateZ(bank);S.ship.rotateX(clamp(-S.voy*.03,-.35,.35));
 S.ship.visible=!S.dead&&!(S.inv>0&&S.roll<=0&&Math.floor(t*16)%2&&S.inv<2);
 for(const f of S.ship.flames){f.scale.set(1,1,(S.odT>0?1.35:1)*(.85+Math.random()*.3));}
 S.ship.updateMatrixWorld(true);
 /* cámara: detrás y algo por encima, con retraso, alabeo y temblor */
 const cb=toWorld(S.s-12,S.ox*.8,S.oy*.74+3.1),cl=toWorld(S.s+28,S.ox*.45,S.oy*.45+1.4);
 if(!F.camI){cam.position.set(cb[0],cb[1],cb[2]);F.camI=1;}const k=1-Math.exp(-dt*7.5);cam.position.x=lerp(cam.position.x,cb[0],k);cam.position.y=lerp(cam.position.y,cb[1],k);cam.position.z=lerp(cam.position.z,cb[2],k);
 const q2=frame(S.s+20),curv=(q2.q.h-q.q.h);const roll=clamp(-S.vox*.007-curv*2.4,-.5,.5);F.camRoll=lerp(F.camRoll||0,roll,1-Math.exp(-dt*4));
 tV.set(q.u[0],q.u[1],q.u[2]);tV2.set(q.f[0],q.f[1],q.f[2]);tV.applyAxisAngle(tV2,F.camRoll);cam.up.copy(tV);const tr=S.trauma*S.trauma;
 cam.lookAt(cl[0]+Math.sin(t*41)*tr*1.6,cl[1]+Math.sin(t*37)*tr*1.6,cl[2]+Math.cos(t*43)*tr*1.6);
 const fov=62+(S.odT>0?6:0)+(S.slow>0?-4:0);if(Math.abs(cam.fov-fov)>.05){cam.fov=lerp(cam.fov,fov,1-Math.exp(-dt*5));cam.updateProjectionMatrix();}
 cam.updateMatrixWorld(true);
 /* ambiente */
 const cy=cam.position.y,E=envAt(S.s,cy),e=E.e;const fogC=C3(e.fog);if(E.inC>0)fogC.lerp(C3(ENV.cloud.fog),E.inC);
 F.sc.fog.color.copy(fogC);F.sc.fog.near=lerp(e.fn,ENV.cloud.fn,E.inC);F.sc.fog.far=lerp(e.ff,ENV.cloud.ff,E.inC);
 W.sun.color.set(e.sun);W.sun.intensity=e.si;W.hemi.color.set(e.hs);W.hemi.groundColor.set(e.hg);W.hemi.intensity=e.hi;
 const sd=tV.set(Math.sin(SUNLON)*Math.cos(SUNEL),Math.sin(SUNEL),Math.cos(SUNLON)*Math.cos(SUNEL));
 W.sun.position.set(sp[0]+sd.x*100,sp[1]+60,sp[2]+sd.z*100);W.sun.target.position.set(sp[0],sp[1],sp[2]);
 let sa='sunset',sb='clouds',skyM=smooth(clamp((S.s-(CANYON1+80))/600,0,1));if(S.s>7100&&S.s<=9600){sa='clouds';sb='orbit';skyM=smooth(clamp((S.s-7100)/700,0,1));}else if(S.s>9600){sa='orbit';sb='nebula';skyM=smooth(clamp((S.s-9600)/1000,0,1));}
 if(W.skyPair!==sa+sb){W.skyPair=sa+sb;setSky(sa,sb,skyM);}
 for(const u of W.skyU){u.mAB.value=skyM;u.sunDir.value.copy(sd);u.sunCol.value.set(1.6,1.15,.8);}
 W.seaU.deep.value.set(...e.deep);W.seaU.shal.value.set(...e.shal);W.seaU.time.value=t;W.seaU.camP.value.copy(cam.position);W.seaU.glit.value=S.s<CANYON0?1:.5;
 W.sea.position.set(cam.position.x,0,cam.position.z);W.sea.visible=cy<CLOUD_TOP+4;
 const cfa=1-smooth(clamp((S.s-7150)/380,0,1));W.cfU.alpha.value=cfa;W.cfloor.position.set(cam.position.x,CLOUD_TOP,cam.position.z);W.cfloor.visible=cy>CLOUD_TOP-30&&cfa>.01;W.puffs.visible=S.s<7700;W.belt.visible=S.s>BELT0-900;W.cfU.time.value=t;W.cfU.camP.value.copy(cam.position);
 W.sky.position.copy(cam.position);
 const cR=tV2.setFromMatrixColumn(cam.matrixWorld,0),cU=new T.Vector3().setFromMatrixColumn(cam.matrixWorld,1);
 for(const u of W.puffU){u.cR.value.copy(cR);u.cU.value.copy(cU);u.camP.value.copy(cam.position);u.fogC.value.set(fogC.r,fogC.g,fogC.b);}
 W.falls.uniforms.time.value=t;W.canyon.visible=S.s>CANYON0-700&&S.s<CANYON1+900;
 for(const r of W.rings)if(!r.got){r.m.visible=Math.abs(r.s-S.s)<900&&r.s>S.s-6;r.m.rotateZ(dt*1.2);
  if(r.ch&&!r.ch.broken){const on=r.ch.rings.find(q=>!q.got&&!q.miss)===r;r.m.material=on?W.ringGold:W.ringMat;r.m.scale.setScalar(on?1+.1*Math.sin(t*9):1);}
  if(r.disc)r.disc.visible=!r.miss&&!(r.ch&&r.ch.broken)&&r.s-S.s>18;}
 for(const u of W.puffU){const ok=!!W.cloudS.ok;u.pt.value=ok?1:0;u.tx.value=ok?W.cloudS:W.puff;}
 /* enemigos */
 const D=W.gD,M=W.gS;D.i=0;M.i=0;
 for(const e2 of S.E){if(!e2.mesh||e2.type==='slit')continue;const p=toWorld(e2.s,e2.ox,e2.oy),fq=frame(e2.s);e2.mesh.position.set(p[0],p[1],p[2]);
  if(e2.type==='rock'){if(e2.fall)D.add(p[0],p[1],p[2],[2.4,.5,.3],.35+.25*Math.sin(t*14),e2.r*2.4);continue;}
  e2.mesh.up.set(fq.u[0],fq.u[1],fq.u[2]);
  if(e2.type==='head'||e2.type==='cf'||e2.type==='wd')e2.mesh.lookAt(sp[0],sp[1],sp[2]);else if(e2.type==='boat'){e2.mesh.up.set(0,1,0);e2.mesh.lookAt(p[0]+fq.f[0],p[1],p[2]+fq.f[2]);}
  else{e2.mesh.lookAt(p[0]+fq.f[0],p[1]+fq.f[1],p[2]+fq.f[2]);e2.mesh.rotateZ(Math.sin(e2.ph*.9)*.5);}
  e2.mesh.scale.setScalar(e2.hit>0?1.18:1);
  if(e2.type==='ast')continue;
  D.add(p[0],p[1]+.4,p[2],e2.type==='wd'||e2.type==='mine'?[3.4,.35,.4]:[2.6,.4,1.8],e2.type==='mine'?(Math.sin(t*10+e2.ph)>0?1:.2):.55+.3*Math.sin(t*9+e2.ph),e2.type==='boat'?3:e2.type==='mine'?3.4:2.6);
  if(e2.type==='esc'){e2.mesh.updateMatrixWorld();tV.set(0,0,-3).applyMatrix4(e2.mesh.matrixWorld);D.add(tV.x,tV.y,tV.z,[2,.6,2.2],.9,3.2);}
  if(S.locks.includes(e2)){for(let i=0;i<8;i++){const a=i/8*Math.PI*2+t*3,ox=Math.cos(a)*3.4,oy=Math.sin(a)*3.4;const w=toWorld(e2.s,e2.ox+ox,e2.oy+oy);D.add(w[0],w[1],w[2],[3,.4,.3],.9,1.1);}}}
 /* motores y estelas de punta de ala */
 if(S.ship.visible){for(const n of S.ship.noz){tV.copy(n);S.ship.localToWorld(tV);D.add(tV.x,tV.y,tV.z,[1,1.9,3.6],.7,S.odT>0?1.9:1.4);}
  for(let i=0;i<2;i++){tV.copy(S.ship.tips[i]);S.ship.localToWorld(tV);S.trail[i].unshift([tV.x,tV.y,tV.z]);if(S.trail[i].length>26)S.trail[i].pop();}}
 trails();
 /* disparos */
 for(const b of S.bolts){const p=toWorld(b.s,b.ox,b.oy),p2=toWorld(b.s-4,b.ox,b.oy);D.add(p[0],p[1],p[2],[1.6,3,4],.85,1.1);D.add(p2[0],p2[1],p2[2],[.8,1.8,3],.5,.8);}
 F.frameId=(F.frameId||0)+1;
 for(const m of S.mis){const p=toWorld(m.s,m.ox,m.oy);misDraw(m,p,W.misP,[.9,.96,1],.7,.45);D.add(p[0],p[1],p[2],[2.4,2,1.4],.9,2.4);}
 if(S.muz>0&&S.ship.visible)for(const x of [-1.5,1.5]){const p=toWorld(S.s+4.5,S.ox+x,S.oy-.2);D.add(p[0],p[1],p[2],[2.6,2.6,3],.9,2.6);}
 for(const b of S.kb){const p=toWorld(b.s,b.ox,b.oy);if(b.home){misDraw(b,p,W.misE,[1,.78,.62],.55,.55);D.add(p[0],p[1],p[2],[3,1.4,.5],1,4+Math.sin(t*30)*1.2);}else{D.add(p[0],p[1],p[2],[3.2,.5,2.4],.95,4.2);D.add(p[0],p[1],p[2],[3,2.6,3],.9,1.4);}}
 lines();bossRender(D);
 for(const M of W.misSet||[])if(M.userData.f!==F.frameId){F.sc.remove(M);W.misSet.delete(M);}
 smokeTrails();
 if(!W.xp)W.xp=XPool(120);W.xp.i=0;if(S.xp&&W.xpT.ok)for(const x of S.xp){if(x.t<0)continue;const k2=x.t/x.d;W.xp.add(x.p[0],x.p[1],x.p[2],Math.min(3,Math.floor(k2*4)),x.rot,1.5-k2*.6,k2>.8?(1-k2)*5:1,x.sz*(.7+k2*.6));}W.xp.flush();
 for(const p of S.fx){const k2=p.t/p.d;D.add(p.p[0],p.p[1],p.p[2],p.c,p.a*.8*(1-k2),lerp(p.s0,p.s1,k2)*.85);}
 for(const p of S.sm){const k2=p.t/p.d;M.add(p.p[0],p.p[1],p.p[2],p.c,p.a*(1-k2)*Math.min(1,k2*6),lerp(p.s0,p.s1,k2));}
 /* espuma al volar rasante sobre el agua */
 if(S.ship.visible&&sp[1]<3.6&&S.sec==='sea'&&Math.random()<.35){const b=toWorld(S.s-rnd(4,8),S.ox+rnd(-1.5,1.5),0);S.sm.push({p:[b[0],.2,b[2]],v:[rnd(-2,2),rnd(2,5),rnd(-2,2)],t:0,d:rnd(.4,.7),s0:1,s1:2.6,c:[1.2,1.2,1.3],a:.35});}
 D.flush();M.flush();
 speedLines(dt,E.inC);
 /* posprocesado */
 const c=F.P.comp.uniforms;c.white.value=Math.max(S.white,E.inC*.08);c.flash.value.set(S.flashC[0],S.flashC[1],S.flashC[2],S.flash);c.ab.value=S.slow>0?.012:S.trauma*.008;
 if(F.dbg==='nopost'){F.ren.setRenderTarget(null);F.ren.render(F.sc,F.cam);}else postRender();drops();}
/* cintas de las puntas de ala (vórtices) */
function trails(){if(!W.tr){W.tr=[];for(let i=0;i<2;i++){const n=34,g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(n*2*3),3).setUsage(T.DynamicDrawUsage));
  g.setAttribute('color',new T.BufferAttribute(new Float32Array(n*2*4),4).setUsage(T.DynamicDrawUsage));const idx=[];for(let j=0;j<n-1;j++){idx.push(j*2,j*2+1,j*2+2,j*2+1,j*2+3,j*2+2);}g.setIndex(idx);
  const m=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,fog:false}));m.frustumCulled=false;m.renderOrder=6;F.sc.add(m);W.tr.push(m);}}
 const cp=F.cam.position,str=.35+Math.min(.65,Math.abs(S.vox)*.03+(S.roll>0?.6:0));
 for(let i=0;i<2;i++){const L=S.trail[i],g=W.tr[i].geometry,P=g.attributes.position.array,C=g.attributes.color.array;const n=L.length;
  for(let j=0;j<34;j++){if(j>=26){P.fill(0,j*6,j*6+6);C.fill(0,j*8,j*8+8);continue;}const a=L[Math.min(j,n-1)]||[0,0,0],b=L[Math.min(j+1,n-1)]||a;let dx=a[0]-b[0],dy=a[1]-b[1],dz=a[2]-b[2];const vx=a[0]-cp.x,vy=a[1]-cp.y,vz=a[2]-cp.z;
   let px=dy*vz-dz*vy,py=dz*vx-dx*vz,pz=dx*vy-dy*vx;const l=Math.hypot(px,py,pz)||1;const w=.035*(1-j/34)+.008;px*=w/l;py*=w/l;pz*=w/l;
   P.set([a[0]+px,a[1]+py,a[2]+pz,a[0]-px,a[1]-py,a[2]-pz],j*6);const al=j<n?str*.5*(1-j/34)*(j<2?j/2:1):0;C.set([1.3,1.4,1.6,al,1.3,1.4,1.6,al],j*8);}
  g.attributes.position.needsUpdate=true;g.attributes.color.needsUpdate=true;W.tr[i].visible=S.ship.visible;}}
/* líneas: aviso de láser, haz, columnas de rayo */
function lines(){if(!W.ln){const n=900,g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(n*3),3).setUsage(T.DynamicDrawUsage));g.setAttribute('color',new T.BufferAttribute(new Float32Array(n*3),3).setUsage(T.DynamicDrawUsage));
  W.ln=new T.LineSegments(g,new T.LineBasicMaterial({vertexColors:true,transparent:true,blending:T.AdditiveBlending,depthWrite:false,fog:false}));W.ln.frustumCulled=false;W.ln.renderOrder=9;F.sc.add(W.ln);
  W.beamM=[];for(let i=0;i<4;i++){const m=new T.Mesh(new T.CylinderGeometry(.42,.42,1,8,1,true).rotateX(Math.PI/2).translate(0,0,.5),new T.MeshBasicMaterial({color:new T.Color(5,.6,.8),transparent:true,blending:T.AdditiveBlending,depthWrite:false,fog:false}));m.visible=false;m.renderOrder=9;F.sc.add(m);W.beamM.push(m);}}
 const P=W.ln.geometry.attributes.position.array,C=W.ln.geometry.attributes.color.array;let n=0;const t=S.t,D=W.gD;
 const seg=(a,b,c)=>{if(n>=898)return;P.set(a,n*3);C.set(c,n*3);n++;P.set(b,n*3);C.set(c,n*3);n++;};
 W.beamM.forEach(m=>m.visible=false);let bi=0;
 for(const z of S.beams){if(z.e.gone)continue;const a=toWorld(z.e.s-2,z.e.ox,z.e.oy),b=toWorld(S.s-30,z.ox,z.oy);
  if(z.t<z.w){const p=.5+.5*Math.sin(t*40);seg(a,b,[2.4*p+.6,.15,.2]);}
  else if(bi<4){const m=W.beamM[bi++];m.visible=true;m.position.set(a[0],a[1],a[2]);tV.set(b[0],b[1],b[2]);m.lookAt(tV);m.scale.set(1,1,tV.distanceTo(m.position));}}
 for(const l of S.bolt){if(l.t<l.w){const p=.5+.5*Math.sin(t*28),k=l.t/l.w;for(const dx of [-2.6,0,2.6]){seg(toWorld(l.s,l.ox+dx,-22),toWorld(l.s,l.ox+dx,26),[1.4*p*k+.3,1.2*p*k+.2,2*p*k+.4]);}
   for(let y=-20;y<=24;y+=6){const w=toWorld(l.s,l.ox,y);D.add(w[0],w[1],w[2],[1.2,1.2,2.4],.25*k,6);}}
  else{let prev=toWorld(l.s,l.ox,60);for(let y=52;y>=-30;y-=8){const nx=l.ox+rnd(-2.2,2.2),cur=toWorld(l.s+rnd(-1.5,1.5),nx,y);seg(prev,cur,[6,6,9]);seg([prev[0]+.2,prev[1],prev[2]],[cur[0]+.2,cur[1],cur[2]],[4,4,7]);D.add(cur[0],cur[1],cur[2],[2.4,2.4,4],.8,7);prev=cur;}}}
 W.ln.geometry.setDrawRange(0,n);W.ln.geometry.attributes.position.needsUpdate=true;W.ln.geometry.attributes.color.needsUpdate=true;}
/* líneas de velocidad pegadas a la cámara */
function speedLines(dt,inC){if(!W.spd){const n=60,g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(n*6),3).setUsage(T.DynamicDrawUsage));
  W.spd={n,g,d:[]};for(let i=0;i<n;i++){const a=rnd(0,6.28),r=rnd(3,10);W.spd.d.push([Math.cos(a)*r,Math.sin(a)*r*.7,-rnd(4,70)]);}
  W.spd.m=new T.LineSegments(g,new T.LineBasicMaterial({color:new T.Color(1.3,1.3,1.4),transparent:true,opacity:.22,blending:T.AdditiveBlending,depthWrite:false,fog:false}));W.spd.m.frustumCulled=false;F.cam.add(W.spd.m);}
 const P=W.spd.g.attributes.position.array,v=(S.odT>0?170:120)*dt,L=S.odT>0?6:3.5;
 W.spd.d.forEach((d,i)=>{d[2]+=v;if(d[2]>-2){d[2]=-rnd(50,70);const a=rnd(0,6.28),r=rnd(3,10);d[0]=Math.cos(a)*r;d[1]=Math.sin(a)*r*.7;}P.set([d[0],d[1],d[2],d[0],d[1],d[2]-L],i*6);});
 W.spd.g.attributes.position.needsUpdate=true;W.spd.m.material.opacity=.14+inC*.25+(S.odT>0?.12:0)+(S.s>7300?.1:0);}
/* fragata, barrido de láser y flota */
function bossRender(D){const B=S.boss,t=S.t;
 if(B&&!B.gone){const p=toWorld(B.s,B.ox,B.oy),fq=frame(B.s);B.G.position.set(p[0],p[1],p[2]);B.G.up.set(fq.u[0],fq.u[1],fq.u[2]);tV.set(p[0]+fq.f[0],p[1]+fq.f[1],p[2]+fq.f[2]);B.G.lookAt(tV);B.G.rotateZ(Math.sin(B.t*.4)*.05);B.G.updateMatrixWorld(true);
  for(const e of B.G.eng){tV.set(0,0,0);e.localToWorld(tV);D.add(tV.x,tV.y,tV.z,[3,.6,2.4],.75,6+Math.sin(t*20)*.8);}
  const c=B.core;if(!c.gone){const w=toWorld(c.s,c.ox,c.oy);D.add(w[0],w[1],w[2],c.shield?[1,2.2,3]:[4,1.2,3.4],.85+(c.hit>0?.15:0),c.shield?13:9+Math.sin(t*14)*1.5);B.G.core.scale.setScalar(c.hit>0?1.2:1);}
  for(const q of B.parts)if(q.kind==='tur'&&!q.gone){const w=toWorld(q.s,q.ox,q.oy+1);D.add(w[0],w[1],w[2],[3.4,.5,.6],.6+.4*Math.sin(t*8+q.i),3);q.mesh.scale.setScalar(q.hit>0?1.15:1);
   if(S.locks.includes(q))for(let i=0;i<8;i++){const a=i/8*Math.PI*2+t*3;const l=toWorld(q.s,q.ox+Math.cos(a)*3.6,q.oy+Math.sin(a)*3.6);D.add(l[0],l[1],l[2],[3,.4,.3],.9,1.1);}}}
 if(S.fleet)for(const f of S.fleet){const p=toWorld(f.s,f.ox,f.oy),fq=frame(f.s);f.G.position.set(p[0],p[1],p[2]);f.G.up.set(fq.u[0],fq.u[1],fq.u[2]);tV.set(p[0]+fq.f[0],p[1]+fq.f[1],p[2]+fq.f[2]);f.G.lookAt(tV);
  f.G.updateMatrixWorld(true);for(const e of f.G.eng){tV.set(0,0,0);e.localToWorld(tV);D.add(tV.x,tV.y,tV.z,[3,.6,2.4],.8,18);}}
 if(!W.swM){W.swM=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({color:new T.Color(5,.45,.7),transparent:true,opacity:.38,blending:T.AdditiveBlending,side:T.DoubleSide,depthWrite:false,fog:false}));W.swM.renderOrder=9;F.sc.add(W.swM);}
 const w=S.sweep;W.swM.visible=false;if(!w)return;const q=frame(S.s+8);
 if(w.t<w.w){const k=.5+.5*Math.sin(t*30);for(let y=-12;y<=14;y+=2.6){const a=toWorld(S.s+10,w.ox,y);D.add(a[0],a[1],a[2],[3,.3,.4],.25+.4*k,2.2);}}
 else{const a=toWorld(S.s+8,w.ox,1);W.swM.visible=true;W.swM.position.set(a[0],a[1],a[2]);W.swM.up.set(q.u[0],q.u[1],q.u[2]);tV.set(a[0]+q.r[0],a[1]+q.r[1],a[2]+q.r[2]);W.swM.lookAt(tV);W.swM.scale.set(70,28,1);
  for(let y=-12;y<=14;y+=3.2){const b=toWorld(S.s+6,w.ox,y);D.add(b[0],b[1],b[2],[4,.5,.6],.8,4);}}}
/* gotas en la cámara al cruzar la cascada */
function drops(){const c=F.drops;if(!c)return;const g=c.getContext('2d');if(S.wet<=0){if(c.dataset.on){g.clearRect(0,0,c.width,c.height);c.dataset.on='';}return;}
 if(!c.dataset.on){c.dataset.on='1';c.width=innerWidth;c.height=innerHeight;F.dl=[];for(let i=0;i<34;i++)F.dl.push([rnd(0,c.width),rnd(0,c.height),rnd(5,22),rnd(10,60)]);}
 g.clearRect(0,0,c.width,c.height);g.globalAlpha=Math.min(1,S.wet*1.4);for(const d of F.dl){d[1]+=d[3]*.016;const r=g.createRadialGradient(d[0]-d[2]*.3,d[1]-d[2]*.3,d[2]*.1,d[0],d[1],d[2]);
  r.addColorStop(0,'rgba(255,255,255,.05)');r.addColorStop(.7,'rgba(220,240,255,.12)');r.addColorStop(.92,'rgba(255,255,255,.5)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.beginPath();g.arc(d[0],d[1],d[2],0,7);g.fill();}g.globalAlpha=1;}

/* misiles: malla orientada según su avance y estela de humo que dibuja la trayectoria */
function misDraw(m,p,tpl,col,alpha,w){if(!m.mesh||!m.mesh.parent){m.mesh=tpl.clone();F.sc.add(m.mesh);(W.misSet||(W.misSet=new Set())).add(m.mesh);}const M=m.mesh;M.userData.f=F.frameId;M.position.set(p[0],p[1],p[2]);
 if(m.lp){const dx=p[0]-m.lp[0],dy=p[1]-m.lp[1],dz=p[2]-m.lp[2];if(dx*dx+dy*dy+dz*dz>1e-4)M.lookAt(p[0]+dx,p[1]+dy,p[2]+dz);}m.lp=[p[0],p[1],p[2]];
 if(!m.tr){m.tr={pts:[],col,alpha,w,dead:0,life:tpl===W.misE?1.7:1.25};(W.trs||(W.trs=[])).push(m.tr);}const L=m.tr.pts,last=L[L.length-1];
 if(!last||Math.hypot(p[0]-last[0],p[1]-last[1],p[2]-last[2])>.7){L.push([p[0],p[1],p[2],S.t]);if(L.length>70)L.shift();}}
function smokeTrails(){if(!W.trs)W.trs=[];if(!W.trM){const n=4200,g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(n*3),3).setUsage(T.DynamicDrawUsage));
  g.setAttribute('color',new T.BufferAttribute(new Float32Array(n*4),4).setUsage(T.DynamicDrawUsage));const ix=new Uint16Array(n*3);g.setIndex(new T.BufferAttribute(ix,1).setUsage(T.DynamicDrawUsage));
  const m=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide,fog:false}));m.frustumCulled=false;m.renderOrder=5;F.sc.add(m);W.trM=m;}
 const g=W.trM.geometry,P=g.attributes.position.array,C=g.attributes.color.array,I=g.index.array,cp=F.cam.position,now=S.t;let v=0,ii=0;
 W.trs=W.trs.filter(tr=>!(tr.dead&&now-tr.dead>1.4)&&tr.pts.length&&now-tr.pts[tr.pts.length-1][3]<tr.life+.2);
 for(const tr of W.trs){const L=tr.pts,n=L.length;if(n<2)continue;const fade=tr.dead?Math.max(0,1-(now-tr.dead)/1.4):1;if(v+n*2>=4200)break;const v0=v;
  for(let i=0;i<n;i++){const a=L[Math.max(0,i-1)],b=L[Math.min(n-1,i+1)],q=L[i];let dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2];const ex=cp.x-q[0],ey=cp.y-q[1],ez=cp.z-q[2];
   let sx=dy*ez-dz*ey,sy=dz*ex-dx*ez,sz=dx*ey-dy*ex;const sl=Math.max(Math.hypot(sx,sy,sz),Math.hypot(dx,dy,dz)*Math.hypot(ex,ey,ez)*.3,1e-3);const age=now-q[3],k=i/(n-1);const w=Math.min(tr.w*(.35+Math.min(.9,age*1.4)),Math.hypot(ex,ey,ez)*.012);
   sx*=w/sl;sy*=w/sl;sz*=w/sl;const al=tr.alpha*fade*Math.pow(k,1.4)*Math.max(0,1-age/tr.life);
   P[v*3]=q[0]+sx;P[v*3+1]=q[1]+sy;P[v*3+2]=q[2]+sz;P[v*3+3]=q[0]-sx;P[v*3+4]=q[1]-sy;P[v*3+5]=q[2]-sz;
   for(const o of [0,4]){C[v*4+o]=tr.col[0];C[v*4+o+1]=tr.col[1];C[v*4+o+2]=tr.col[2];C[v*4+o+3]=al;}v+=2;}
  for(let i=0;i<n-1;i++){const a=v0+i*2;I[ii++]=a;I[ii++]=a+1;I[ii++]=a+2;I[ii++]=a+1;I[ii++]=a+3;I[ii++]=a+2;}}
 g.setDrawRange(0,ii);g.attributes.position.needsUpdate=true;g.attributes.color.needsUpdate=true;g.index.needsUpdate=true;}

/* ---------- piloto automático para pruebas ---------- */
function bot(){let tx=S.tox,ty=S.toy,busy=false;
 const sl=S.E.find(e=>e.type==='slit'&&e.s>S.s-1&&e.s<S.s+150);if(sl){tx=sl.gx;ty=0;busy=true;if(sl.s-S.s<5&&sl.s-S.s>0&&S.rollCd<=0)F.dodgeQ=.2;}
 const r=!busy&&W.rings.find(r=>!r.got&&!r.miss&&r.s>S.s+4&&r.s<S.s+170);if(r){tx=r.ox;ty=r.oy;busy=true;}
 if(!busy){const e=S.E.find(e=>e.type!=='slit'&&e.type!=='rock'&&e.s>S.s+20&&e.s<S.s+220);if(e){tx=e.ox;ty=e.oy;}}
 for(const e of S.E)if(e.type==='rock'&&e.fall&&e.s-S.s<70&&e.s>S.s-6){const fy=e.oy+e.voy*Math.max(0,(e.s-S.s)/SPD);ty=fy>2?-6:8;tx=e.ox>0?-10:10;}
 for(const l of S.bolt)if(!l.hitd&&Math.abs(l.ox-tx)<6)tx=clamp(l.ox+(l.ox>0?-9:9),-OXR,OXR);
 for(const b of S.kb)if(b.s-S.s<(b.home?14:9)&&b.s-S.s>0&&Math.abs(b.ox-S.ox)<3.5&&Math.abs(b.oy-S.oy)<3.5&&S.rollCd<=0)F.dodgeQ=.2;
 for(const z of S.beams)if(z.t>z.w-.22&&z.t<z.w&&S.rollCd<=0)F.dodgeQ=.2;
 const B=S.boss;if(B&&!B.gone&&!B.dead){const p=B.parts.find(q=>q.kind==='tur'&&!q.gone)||(!B.core.shield?B.core:null);if(p){tx=p.ox;ty=p.oy;}}
 if(S.sweep&&S.sweep.t>S.sweep.w-.05&&Math.abs(S.sweep.ox-S.ox)<6&&S.rollCd<=0)F.dodgeQ=.2;
 for(const e of S.E)if((e.type==='ast'||e.type==='mine')&&e.s-S.s<60&&e.s-S.s>-3&&Math.abs(e.ox-tx)<(e.r||2)+3&&Math.abs(e.oy-ty)<(e.r||2)+3){if(e.type==='mine'){tx=e.ox;ty=e.oy;}else{tx=clamp(e.ox+(S.ox>e.ox?1:-1)*((e.r||2)+5),-OXR,OXR);}}
 S.tox=clamp(tx,-OXR,OXR);S.toy=clamp(ty,-OYR,OYR);F.misHeld=(S.t%4)<1.2;F.fireHeld=!!(S.boss&&!S.boss.gone)||S.E.some(e=>e.type!=='slit'&&e.type!=='rock'&&e.s>S.s+6&&e.s<S.s+240);}
/* ---------- audio ---------- */
let AC=null;const BUF={},REQ={},lastS={};
function acInit(){try{if(!AC)AC=new (window.AudioContext||window.webkitAudioContext)();if(AC.state!=='running')AC.resume();}catch(e){AC=null;}
 if(AC)for(const n of ['gun','hit','explode','explodeBig','missile','lock','dash','parry','radio','power','klaxon','bossWarn','charged'])if(!REQ[n]){REQ[n]=1;fetch('assets/sfx/'+n+'.mp3').then(r=>r.ok?r.arrayBuffer():null).then(x=>{if(x)AC.decodeAudioData(x,b=>{BUF[n]=b;},()=>{});}).catch(()=>{});}}
function sfx(n,v=.6,gap=45){const now=performance.now();if(now-(lastS[n]||0)<gap)return;lastS[n]=now;if(!AC||!BUF[n])return;try{const s=AC.createBufferSource(),g=AC.createGain();s.buffer=BUF[n];g.gain.value=v;s.connect(g);g.connect(AC.destination);s.start();}catch(e){}}
let MUS=null,MUSK='';function music(k){if(k===MUSK)return;MUSK=k;try{const old=MUS;if(old){let v=old.volume;const f=setInterval(()=>{v-=.05;if(v<=0){old.pause();clearInterval(f);}else old.volume=v;},60);}MUS=null;if(!k)return;
 MUS=new Audio('assets/music/'+k+'.mp3');MUS.loop=true;MUS.volume=.45;MUS.play().catch(()=>{});}catch(e){}}
/* ---------- interfaz ---------- */
const CSS=`#v158 .q8-btns button{border-radius:50%!important;clip-path:none!important}#v158 .q8-btns .q8-big{background:radial-gradient(circle at 40% 35%,#ff8a4c,#a9281b)!important;box-shadow:0 0 0 3px #ffe0a8!important}#v158{position:fixed;inset:0;z-index:9500;background:#0b0912;touch-action:none;user-select:none;-webkit-user-select:none;font-family:OrionUI,Arial,sans-serif}#v158[hidden]{display:none}
#v158 canvas{position:absolute;inset:0;width:100%!important;height:100%!important;display:block}
#v158 .q8-hud{position:absolute;left:max(10px,env(safe-area-inset-left));top:max(8px,env(safe-area-inset-top));background:rgba(6,10,24,.72);padding:6px 10px;font:700 11px OrionUI,Arial;color:#8dffb0;min-width:190px;pointer-events:none}
#v158 .q8-bar{height:7px;background:#2b3550;margin:3px 0 5px}#v158 .q8-bar i{display:block;height:100%;background:#8dffb0}#v158 .q8-bar.q8-o i{background:#57d9ff}
#v158 .q8-prog{position:absolute;left:50%;top:max(8px,env(safe-area-inset-top));transform:translateX(-50%);width:min(40vw,360px);background:rgba(6,10,24,.72);padding:5px 10px;text-align:center;font:italic 900 12px OrionDisplay,Impact;color:#ffd76a;pointer-events:none}
#v158 .q8-prog .q8-bar i{background:#ffd76a}
#v158 .q8-top{position:absolute;top:max(8px,env(safe-area-inset-top));right:max(10px,env(safe-area-inset-right));display:flex;gap:8px}
#v158 button{font:800 13px OrionUI,Arial,sans-serif;color:#f6efe0;background:linear-gradient(166deg,#33456a,#0f182b);border:0;min-width:44px;min-height:44px;padding:8px 12px;touch-action:none;clip-path:polygon(8px 0,100% 0,100% calc(100% - 8px),calc(100% - 8px) 100%,0 100%,0 8px)}
#v158 .q8-btns{position:absolute;right:max(14px,env(safe-area-inset-right));bottom:max(14px,env(safe-area-inset-bottom));display:flex;gap:12px;align-items:flex-end}
#v158 .q8-btns .q8-big{min-width:96px;min-height:96px;border-radius:50%;clip-path:none;background:radial-gradient(circle at 40% 35%,#ff8a4c,#a9281b);font:italic 900 15px OrionDisplay,Impact,sans-serif;box-shadow:0 0 0 3px #ffe0a8}
#v158 .q8-btns [data-a=mis]{min-width:68px;min-height:68px;border-radius:50%;clip-path:none;opacity:.88}
body:not(.v73-touch) #v158 .q8-btns{display:none}
#v158 .q8-radio{position:absolute;left:max(10px,env(safe-area-inset-left));bottom:max(10px,env(safe-area-inset-bottom));width:min(38vw,360px);display:flex;gap:7px;background:rgba(8,12,26,.8);border-left:3px solid #ffb45e;padding:4px 7px;color:#fff;font:500 12px/1.25 OrionUI,Arial;pointer-events:none}
#v158 .q8-radio[hidden]{display:none}#v158 .q8-radio img{width:34px;height:34px;object-fit:cover}#v158 .q8-radio b{display:block;color:#ffd76a;font-size:12px}
#v158 .q8-ban{position:absolute;left:0;right:0;top:30%;text-align:center;pointer-events:none;color:#fff3dc;font:italic 900 clamp(26px,6vw,46px)/1.05 OrionDisplay,Impact,sans-serif;text-shadow:0 3px 0 #0a0612,0 0 12px rgba(0,0,0,.6)}
#v158 .q8-ban small{display:block;font:700 clamp(12px,2.4vw,17px) OrionUI,Arial;color:#8dffd8;margin-top:6px}
#v158 .q8-hint{position:absolute;right:12px;bottom:8px;color:rgba(220,235,255,.7);font:600 11px OrionUI,Arial;pointer-events:none}body.v73-touch #v158 .q8-hint{display:none}
#v158 .q8-pausa{position:absolute;inset:0;background:rgba(4,6,14,.72);display:grid;place-content:center;gap:12px;text-align:center}#v158 .q8-pausa[hidden]{display:none}#v158 .q8-pausa b{font:italic 900 44px OrionDisplay,Impact;color:#fff3dc}
#v158 .q8-ld{position:absolute;inset:0;display:grid;place-content:center;text-align:center;gap:8px;background:#0b0912;color:#f6efe0}#v158 .q8-ld[hidden]{display:none}#v158 .q8-ld b{font:italic 900 30px OrionDisplay,Impact;color:#ffd76a}
#v158 .q8-flash{position:absolute;inset:0;pointer-events:none;background:#ff4060;opacity:0}
.q8-btns [data-a=dodge]{width:84px;height:84px;min-width:84px;min-height:84px;padding:0;border-radius:50%;clip-path:none;background:radial-gradient(circle at 40% 35%,#4a6290,#1a2848);box-shadow:inset 3px 0 0 #39f2d4,0 0 0 2px rgba(141,255,216,.4);font:italic 900 13px OrionDisplay,Impact,sans-serif}
.q8-btns{gap:10px}`;

const CSS2=`#v158 .q8-warn{position:absolute;left:50%;top:22%;transform:translateX(-50%);font:italic 900 clamp(18px,3.6vw,28px) OrionDisplay,Impact;color:#ff4a5a;text-shadow:0 0 12px rgba(255,40,60,.7);pointer-events:none}#v158 .q8-warn[hidden]{display:none}
#v158 .q8-boss{position:absolute;left:50%;top:calc(max(8px,env(safe-area-inset-top)) + 46px);transform:translateX(-50%);width:min(52vw,440px);background:rgba(20,6,18,.72);padding:4px 10px;text-align:center;font:italic 900 11px OrionDisplay,Impact;color:#ff7ab8;pointer-events:none}#v158 .q8-boss[hidden]{display:none}#v158 .q8-boss .q8-bar i{background:#ff4a8a}
#v158 .q8-drops{position:absolute;inset:0;pointer-events:none;width:100%;height:100%}#v158 .q8-hp{font:700 10px OrionUI;color:#c8d8ff;margin-top:2px}`;
function dom(){if(F.root)return;const r=document.createElement('section');r.id='v158';r.hidden=true;
 r.innerHTML='<canvas class="q8-drops"></canvas><div class="q8-hud"><span>CASCO</span><div class="q8-bar"><i data-h="hull"></i></div><span data-h="odl">SOBRECARGA</span><div class="q8-bar q8-o"><i data-h="od"></i></div><div class="q8-hp" data-h="rings"></div></div>'
 +'<div class="q8-prog"><span data-h="ptxt">MAR</span><div class="q8-bar"><i data-h="prog"></i></div></div>'
 +'<div class="q8-top"><button type="button" data-a="pause" aria-label="Pausa">❚❚</button><button type="button" data-a="exit" aria-label="Salir">✕</button></div>'
 +'<div class="q8-btns"><button type="button" data-a="mis">MISIL</button><button type="button" data-a="dodge" class="dg">ESQUIVA</button><button type="button" data-a="fire" class="q8-big">DISPARO</button></div>'
 +'<div class="q8-boss" hidden><b data-h="bossName">FRAGATA DEL CORO</b><div class="q8-bar"><i data-h="bhp"></i></div></div>'
 +'<div class="q8-radio" hidden><img alt=""><div><b></b><span></span></div></div><div class="q8-ban" hidden></div><div class="q8-warn" hidden>MISIL FIJADO</div>'
 +'<div class="q8-hint">Mover WASD o flechas · DISPARO mantén J o Z · ESQUIVA espacio · MISIL mantén X · P pausa</div>'
 +'<div class="q8-pausa" hidden><b>PAUSA</b><button type="button" data-a="resume">Continuar</button><button type="button" data-a="quit">Abandonar</button></div>'
 +'<div class="q8-ld"><small>MISIÓN 06B</small><b>MÁS ALLÁ DEL CIELO</b><span data-h="ldt">Preparando el cielo…</span></div>';
 document.body.appendChild(r);F.root=r;const st=document.createElement('style');st.textContent=CSS+CSS2;document.head.appendChild(st);
 for(const e of r.querySelectorAll('[data-h]'))F.hud[e.dataset.h]=e;F.hud.radio=r.querySelector('.q8-radio');F.hud.ban=r.querySelector('.q8-ban');F.hud.warn=r.querySelector('.q8-warn');F.hud.boss=r.querySelector('.q8-boss');F.drops=r.querySelector('.q8-drops');
 r.addEventListener('pointerdown',e=>{const b=e.target.closest('button');if(b){e.preventDefault();const a=b.dataset.a;acInit();
   if(a==='dodge')F.dodgeQ=.2;else if(a==='fire'){F.fireHeld=true;F.firePid=e.pointerId;}else if(a==='mis'){F.misHeld=true;F.misPid=e.pointerId;}else if(a==='pause'||a==='resume')F.paused=!F.paused;else if(a==='exit'||a==='quit')end(false);return;}
  if(!S)return;F.drag={id:e.pointerId,x:e.clientX,y:e.clientY,ox:S.tox,oy:S.toy};try{r.setPointerCapture(e.pointerId);}catch(_){}});
 r.addEventListener('pointermove',e=>{const d=F.drag;if(!d||d.id!==e.pointerId||!S)return;const k=(2*OXR)/(Math.min(innerWidth,innerHeight*1.6)*.55);
  S.tox=clamp(d.ox+(e.clientX-d.x)*k,-OXR,OXR);S.toy=clamp(d.oy-(e.clientY-d.y)*k,-OYR,OYR);});
 const up=e=>{if(F.drag&&F.drag.id===e.pointerId)F.drag=null;if(F.firePid===e.pointerId){F.fireHeld=false;F.firePid=null;}if(F.misPid===e.pointerId){F.misHeld=false;F.misPid=null;}};
 r.addEventListener('pointerup',up);r.addEventListener('pointercancel',up);addEventListener('resize',size);
 addEventListener('keydown',e=>onKey(e,true));addEventListener('keyup',e=>onKey(e,false));}
function onKey(e,d){if(!F.on)return;const c=e.code;if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(c))e.preventDefault();F.keys[c]=d;
 if(d&&c==='Space')F.dodgeQ=.2;if(c==='KeyX')F.misHeld=d;if(c==='KeyJ'||c==='KeyZ')F.fireHeld=d;if(d&&c==='KeyP')F.paused=!F.paused;}
function hud(dt){F.hudT-=dt;const H=F.hud;
 if(F.hudT<=0){F.hudT=.1;H.hull.style.width=Math.max(0,S.hull)+'%';H.hull.style.background=S.hull>30?'#8dffb0':'#ff5a5a';H.od.style.width=(S.odT>0?S.odT/6*100:S.od)+'%';H.odl.textContent=S.odT>0?'OVERDRIVE':'SOBRECARGA';
  const pr=S.boss&&S.boss.gone?1:Math.min(.96,S.s/BOSS0*.96);H.prog.style.width=(pr*100)+'%';H.ptxt.textContent=(secAt(S.s).name||'ÓRBITA')+' · '+Math.round(pr*100)+' %';H.rings.textContent='Anillos '+S.rings+' · Derribos '+S.kills;
  const B=S.boss;if(B&&!B.gone){H.boss.hidden=false;let hp=0,mx=0;for(const p of B.parts){hp+=Math.max(0,p.gone?0:p.hp);mx+=p.max;}H.bhp.style.width=(hp/mx*100)+'%';H.bossName.textContent=B.phase===2?'FRAGATA DEL CORO · NÚCLEO':'FRAGATA DEL CORO · TORRETAS '+B.parts.filter(p=>p.kind==='tur'&&!p.gone).length;}else if(!H.boss.hidden)H.boss.hidden=true;}
 if(S.talkT>0&&S.talk){if(H.radio.hidden||H.radio.dataset.t!==S.talk.text){H.radio.dataset.t=S.talk.text;H.radio.hidden=false;const P=TALK[S.talk.who]||['',''];
  H.radio.querySelector('img').src=P[1];H.radio.querySelector('b').textContent=P[0];H.radio.querySelector('span').textContent=S.talk.text;}}else if(!H.radio.hidden)H.radio.hidden=true;
 if(S.bannerT>0){if(H.ban.hidden||H.ban.dataset.t!==S.banner+S.bannerSub){H.ban.dataset.t=S.banner+S.bannerSub;H.ban.hidden=false;H.ban.textContent=S.banner;if(S.bannerSub){const s=document.createElement('small');s.textContent=S.bannerSub.toUpperCase();H.ban.appendChild(s);}}H.ban.style.opacity=Math.min(1,S.bannerT*2.5);}else if(!H.ban.hidden)H.ban.hidden=true;
 const sl=S.E.find(e=>e.type==='slit'&&e.s-S.s<70&&e.s-S.s>0);const w=S.warn>0?'MISIL FIJADO':S.sweep&&S.sweep.t<S.sweep.w+.3?'¡BARRIDO! TONEL':sl?'¡TONEL!':'';if(w){H.warn.hidden=false;H.warn.textContent=w;H.warn.style.opacity=.55+.45*Math.sin(S.t*18);}else if(!H.warn.hidden)H.warn.hidden=true;}
/* ---------- tamaño y calidad adaptativa ---------- */
function size(){if(!F.ren)return;const w=innerWidth,h=innerHeight,pr=Math.min(devicePixelRatio||1,1.6)*F.q;F.ren.setPixelRatio(pr);F.ren.setSize(w,h,false);F.cam.aspect=w/h;F.cam.updateProjectionMatrix();
 const bw=Math.round(w*pr),bh=Math.round(h*pr);postSize(bw,bh);const sc=(bh/2)/Math.tan(31*Math.PI/180);if(W&&W.pools)for(const m of W.pools)m.uniforms.sc.value=sc;F.psc=sc;}
function glOK(){try{const c=document.createElement('canvas');return !!(c.getContext('webgl2')||c.getContext('webgl'));}catch(e){return false;}}
function ldBack(txt){const ld=F.root.querySelector('.q8-ld');ld.hidden=false;let b=ld.querySelector('[data-back]');if(!b){b=document.createElement('button');b.type='button';b.dataset.back='1';b.style.cssText='margin:14px auto 0;padding:12px 22px;font:700 15px OrionUI,Arial,sans-serif;background:#e0572f;color:#fff;border:0;border-radius:10px;cursor:pointer;pointer-events:auto';b.addEventListener('pointerdown',ev=>ev.stopPropagation());b.onclick=()=>end(false,true);ld.appendChild(b);}b.textContent=txt;}
function failGL(e){if(!F.on)return;try{console.warn('ORION 3D',e);}catch(_){}F.err=true;cancelAnimationFrame(F.raf);const sp=F.root.querySelector('.q8-ld').querySelector('span');if(sp)sp.textContent='Este navegador no ha podido arrancar los gráficos 3D (WebGL). Activa la aceleración por hardware o prueba otro navegador.';ldBack('Volver al menú');}
addEventListener('keydown',e=>{if(e.code==='Escape'&&F.on&&F.root&&!F.root.querySelector('.q8-ld').hidden){e.preventDefault();end(false,true);}});
function needThree(cb){F.err=false;{const ld=F.root.querySelector('.q8-ld'),b=ld.querySelector('[data-back]');if(b)b.remove();}clearTimeout(F.ldT);F.ldT=setTimeout(()=>{if(F.on&&!F.err&&!F.root.querySelector('.q8-ld').hidden)ldBack('Tarda demasiado · volver al menú');},15000);
 const run=()=>{if(!F.on)return;if(!glOK()){failGL('sin WebGL');return;}try{cb();}catch(e){failGL(e);}};if(window.THREE){T=window.THREE;run();return;}const s=document.createElement('script');s.src=BASE+'three.min.js';s.onload=()=>{T=window.THREE;run();};s.onerror=()=>failGL('three.min.js');document.head.appendChild(s);}
/* ---------- ciclo ---------- */
function launch(opt,cb){dom();F.cb=cb||null;F.on=true;F.paused=false;F.keys={};F.drag=null;F.misHeld=false;F.fireHeld=false;F.camI=0;F.root.hidden=false;F.root.querySelector('.q8-ld').hidden=false;acInit();
 F.q=matchMedia('(pointer:coarse)').matches?.72:1;
 needThree(()=>{if(!F.on)return;
  if(!F.ren){F.ren=new T.WebGLRenderer({antialias:false,powerPreference:'high-performance'});F.cv=F.ren.domElement;F.root.insertBefore(F.cv,F.root.firstChild);postInit();}
  F.sc=new T.Scene();F.cam=new T.PerspectiveCamera(62,innerWidth/innerHeight,.5,4200);F.sc.add(F.cam);
  preload(['sunset','clouds'],()=>{if(!F.on)return;skyTex('orbit');skyTex('nebula');try{
   S=fresh();buildWorld();buildModels();size();script();
   F.root.querySelector('.q8-ld').hidden=true;music('escape');F.last=0;cancelAnimationFrame(F.raf);F.raf=requestAnimationFrame(loop);}catch(e){failGL(e);}});});return true;}
function loop(t){if(!F.on)return;F.raf=requestAnimationFrame(loop);let dt=F.last?Math.min(.05,(t-F.last)/1000):1/60;F.last=t;
 if(document.body.classList.contains('v154Need'))F.paused=true;F.root.querySelector('.q8-pausa').hidden=!F.paused;
 if(!F.paused){const sl=S.slow>0?.35:1;S.slow=Math.max(0,S.slow-dt);update(dt*sl,dt);}
 render(F.paused?0:dt);hud(dt);
 F.ft=F.ft?lerp(F.ft,dt,.06):dt;F.qT+=dt;
 if(F.qT>1.2){if(F.ft>.021&&F.q>.46){F.q=Math.max(.45,F.q-.1);F.qT=0;size();}else if(F.ft<.0168&&F.q<1&&F.qT>4){F.q=Math.min(1,F.q+.06);F.qT=0;size();}}}
/* ---------- fin ---------- */
function end(win,ab){clearTimeout(F.ldT);if(!F.on)return;F.on=false;cancelAnimationFrame(F.raf);music(null);F.root.hidden=true;
 const st={aborted:!!ab,win:!ab&&!!win&&S&&!S.fail,time:Math.round(S?S.t:0),kills:S?S.kills:0,dodges:S?S.dodges:0,hits:S?S.hits:0,rings:S?S.rings:0,score:S?S.score:0,hull:S?Math.max(0,Math.round(S.hull)):0};
 try{if(F.sc){F.sc.traverse(o=>{if(o.geometry)o.geometry.dispose();});}}catch(e){}
 const cb=F.cb;F.cb=null;try{cb&&cb(st);}catch(e){console.warn('V158',e);}}
window.V158={launch,state:()=>S,get on(){return F.on;},set bot(v){F.bot=!!v;},pause(){if(F.on)F.paused=true;},end,jump(s){if(S){S.s=s;F.camI=0;while(S.ev<EV.length&&EV[S.ev][0]<s-5)S.ev++;}},get q(){return F.q;},dbg(k){F.dbg=k;}};
})();

