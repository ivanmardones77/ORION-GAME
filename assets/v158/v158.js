function v176El(id){return document.getElementById(id)||{textContent:"",style:{},dataset:{},disabled:false,onclick:null,setAttribute(){},removeAttribute(){},classList:{add(){},remove(){},toggle(){},contains(){return false;}}};}
function V170R(f){return (window.ORION_V158_BASE||"assets/v158/")+f;}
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
function skyTex(n,cb){F.tc=F.tc||{};if(F.tc[n]){if(cb)cb();return F.tc[n];}const t=new T.TextureLoader().load(V170R('sky-'+n+'.jpg'),()=>{t.ok=1;cb&&cb();},undefined,()=>{cb&&cb();});t.minFilter=T.LinearFilter;t.generateMipmaps=false;F.tc[n]=t;return t;}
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
function waterMat(){const u=SKYU();W.skyU.push(u);Object.assign(u,{nrm:{value:W.nrm},time:{value:0},nStr:{value:.42},camP:{value:new T.Vector3()},deep:{value:new T.Vector3(.02,.02,.06)},shal:{value:new T.Vector3(.08,.06,.14)},fogD:{value:.0016},glit:{value:1},v171Water:V171.water,v171Fall:{value:new T.Vector2()}});
 return new T.ShaderMaterial({uniforms:u,fog:false,
  vertexShader:'varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
  fragmentShader:SKYGLSL+`uniform sampler2D nrm;uniform float time,nStr,fogD,glit;uniform vec3 camP,deep,shal;uniform float v171Water;uniform vec2 v171Fall;varying vec3 vW;
void main(){vec2 uv=vW.xz*.016;vec3 a=texture2D(nrm,uv+vec2(time*.011,time*.019)).xyz*2.-1.;vec3 b=texture2D(nrm,uv*2.9+vec2(-time*.027,time*.015)).xyz*2.-1.;
 vec3 v=vW-camP;float dist=length(v);v/=dist;float k=nStr*clamp(1.-dist/1400.,.12,1.);
 vec3 n=normalize(vec3((a.x+b.x*.6)*k,1.,(a.y+b.y*.6)*k));vec3 r=reflect(v,n);r.y=max(abs(r.y),.015);
 float fres=.02+.98*pow(1.-max(dot(-v,n),0.),5.);vec3 sk=skyC(r);
 vec3 col=mix(mix(deep,shal,clamp(.5+n.x*2.,0.,1.)),sk,fres);
 col+=sunCol*pow(max(dot(r,sunDir),0.),1100.)*12.*glit;
 if(v171Water>.001){
  // The slot reflects rock along grazing angles instead of an unoccluded sunset.
  float banks=smoothstep(.16,.88,abs(n.x+v.x*.61+v.z*.24));
  vec3 water=vec3(.016,.065,.070);
  vec3 rock=mix(vec3(.024,.045,.055),vec3(.128,.072,.054),.32+.46*banks);
  vec3 slot=mix(water,rock, .26+.32*fres)+sk*(.12+.09*fres)*(1.-banks);
  float nearFalls=exp(-length((vW.xz-v171Fall)*vec2(.052,.031)));
  float thread=smoothstep(.58,.93,b.x*.5+a.y*.40+.45);
  vec3 stir=vec3(.24,.45,.43)*nearFalls*(.32+.36*thread);
  col=mix(col,slot+stir,v171Water*.74);
 }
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
 const TL=new T.TextureLoader(),lt=(f,rep,srgb,fb)=>{const t=TL.load(V170R(f),()=>{t.ok=1;},undefined,()=>{if(fb){t.image=fb.image;t.needsUpdate=true;}});if(srgb)t.encoding=T.sRGBEncoding;if(rep)t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t;};
 const rk=rockTex();W.rock=lt('tex-canyon.webp',1,1,rk);W.astT=lt('tex-asteroid.webp',1,1,rk);W.hullT=lt('tex-hull.webp',1,1,null);W.cloudS=lt('tex-clouds.webp',0,0,null);W.xpT=lt('tex-explosion.webp',0,0,null);W.cloudS.premultiplyAlpha=false;
 /* luces */
 W.hemi=new T.HemisphereLight(0xb8a8ff,0x40304a,.55);sc.add(W.hemi);W.sun=new T.DirectionalLight(0xffc89a,1.9);sc.add(W.sun);sc.add(W.sun.target);
 sc.fog=new T.Fog(0xb08aa0,180,1100);
 /* cielo */
 W.sky=new T.Mesh(new T.SphereGeometry(1800,40,24),skyMat());W.sky.renderOrder=-5;sc.add(W.sky);
 /* mar: plano que sigue a la cámara */
 W.sea=new T.Mesh(new T.PlaneGeometry(9000,9000,1,1),waterMat());W.sea.rotation.x=-Math.PI/2;W.sea.renderOrder=-2;sc.add(W.sea);W.seaU=W.sea.material.uniforms;
 /* islas a los lados del mar */
 const im=new T.MeshLambertMaterial({vertexColors:true});W.islandBase=im;W.islands=[];
 for(let k=0;k<26;k++){const s=rnd(60,CANYON0-150),side=Math.random()<.5?-1:1,d=rnd(70,360),R=rnd(20,70)*(d>200?1.8:1),H=rnd(18,70)*(d>200?1.7:1);const p=toWorld(s,side*d,0);
  if(nearPath(p[0],p[2],R+45,s-500,s+500))continue;const m=new T.Mesh(island(R,H,0,0,k*7.1),im);m.position.set(p[0],-8,p[2]);W.islands.push(m);sc.add(m);}
 /* cañón */
 buildCanyon();
 /* cascada: arco de roca arriba y cortina de agua que hay que atravesar */
 {const q=frame(FALLS);const w=canyonW(FALLS)+10;const cg=new T.PlaneGeometry(w*2,120,1,1);
  const cm=new T.ShaderMaterial({uniforms:{time:{value:0},fallHalf:{value:w},breachX:{value:W172.x},breachHalf:{value:W172.half}},transparent:true,depthWrite:false,side:T.DoubleSide,
   vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:`uniform float time,fallHalf,breachX,breachHalf;varying vec2 vUv;float h(float x){return fract(sin(x*91.7)*437.5);}
void main(){float col=floor(vUv.x*90.);float sp=.6+h(col)*.8;float y=vUv.y+time*sp*.55+h(col*3.1);float st=smoothstep(.2,1.,fract(y*3.+h(col*7.)))*(.55+.45*h(col*1.7));
 float edge=smoothstep(0.,.08,vUv.x)*smoothstep(1.,.92,vUv.x);float a=(.35+st*.6)*edge*smoothstep(0.,.12,vUv.y);float open=smoothstep(breachHalf-.15,breachHalf+.64,abs((.5-vUv.x)*fallHalf*2.-breachX+sin(vUv.y*16.+time*.62)*.24));gl_FragColor=vec4(vec3(1.25,1.35,1.45)*(.8+st*.5),a*.85*open);}`});
  const cur=new T.Mesh(cg,cm);cur.position.set(q.q.x,52,q.q.z);cur.rotation.y=q.q.h;cur.renderOrder=4;sc.add(cur);W.falls=cm;W.fallMesh=cur;W.seaU.v171Fall.value.set(q.q.x,q.q.z);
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
 {const M=[];for(let i=0;i<40;i++){const lat=rnd(-canyonW(FALLS),canyonW(FALLS));if(Math.abs(lat-W172.x)<13.4)continue;const p=toWorld(FALLS+rnd(-10,16),lat,0);M.push([p[0],rnd(-2,9),p[2],rnd(13,25),1.15,rnd(0,6.28),rnd(.30,.48)]);}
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
 const can=new T.Mesh(new T.SphereGeometry(1,20,12,0,Math.PI*2,0,Math.PI/2),glass);can.scale.set(.6,.62,1.55);can.position.set(0,.62,1.45);can.userData.v171="canopy";G.add(can);
 /* alas en flecha con borde de ataque rojo */
 for(const sd of [-1,1]){const w=wingShape([[0,1.6],[5.6*sd,-2.6],[5.7*sd,-3.5],[0,-3.3]].map(p=>[p[0],p[1]]),.24,white,true);w.position.y=-.15;G.add(w);
  const le=wingShape([[.2*sd,1.75],[5.65*sd,-2.45],[5.7*sd,-2.85],[.2*sd,1.15]],.27,red);le.position.y=-.15;G.add(le);
  const tip=new T.Mesh(new T.BoxGeometry(.14,.9,1.5),red);tip.position.set(5.66*sd,.3,-3.1);G.add(tip);
  /* deriva doble inclinada */
  const fin=wingShape([[0,-1.5],[0,-4.2],[1.9,-4.6],[1.7,-3.7]],.14,white);fin.rotation.z=Math.PI/2-sd*.28;fin.position.set(.85*sd,.5,0);G.add(fin);
  const fint=new T.Mesh(new T.BoxGeometry(.16,.5,1),red);fint.position.set(sd*(.85+1.8*Math.sin(.28)),.5+1.8*Math.cos(.28)+.1,-4.2);fint.rotation.z=-sd*.28;G.add(fint);
  /* toberas */
  const eng=new T.Mesh(new T.CylinderGeometry(.48,.56,1.6,14),dark);eng.rotation.x=Math.PI/2;eng.position.set(.72*sd,-.12,-4.2);eng.userData.v171="housing";G.add(eng);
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
 for(const s of [2560,2700,2820,3000,3160,3340,3520,3700,3920,4100,4280])ev(s-140,()=>{for(let i=0;i<pick([2,3]);i++)wallDrone(s+rnd(-20,30));});
 for(const s of [2720,3020,3380,3720,4140])ev(s-150,()=>rock(s));
 for(const [i,s] of [[0,3260],[1,3820]].map(a=>a))ev(s-200,()=>{slit(s);if(i===0)say('nilo','Una rendija en la roca. Solo cabes de lado: ¡TONEL justo al cruzarla!',4.5);});
 ev(FALLS-260,()=>say('mara','Hay un hueco a la derecha de la cascada. Sigue los anillos si pasas por ahí. Si no, atraviesa el agua.'));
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
function update(dt,raw){const prev172={s:S.s,x:S.ox,y:S.oy};S.t+=dt;S.bannerT-=raw;S.talkT-=raw;S.trauma=Math.max(0,S.trauma-raw*1.7);S.inv=Math.max(0,S.inv-dt);S.roll=Math.max(0,S.roll-dt);S.rollCd=Math.max(0,S.rollCd-dt);S.misCd=Math.max(0,S.misCd-dt);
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
 if(!F.run172)for(const r of W.rings){if(r.got||r.miss)continue;if(r.ch&&S.s>r.s+2.5){r.miss=true;chainBreak(r.ch);continue;}if(Math.abs(r.s-S.s)>1.5)continue;if(Math.hypot(r.ox-S.ox,r.oy-S.oy)<(r.R||4.2)+.6){r.got=true;r.m.visible=false;S.rings++;S.hull=Math.min(100,S.hull+(r.ch?4:8));S.score+=100;S.od=Math.min(100,S.od+(r.ch?6:10));sfx('power',.45,80);
  if(r.ch){const C=r.ch;C.got++;if(C.got===C.n&&!C.broken){S.score+=600;S.od=Math.min(100,S.od+30);S.hull=Math.min(100,S.hull+10);S.chains=(S.chains||0)+1;banner('¡CADENA ×'+C.n+'!','escudo y sobrecarga',1.4);sfx('charged',.6,100);kick(.2);}else if(!C.broken)S.chainPop={t:.7,n:C.got,of:C.n};}
  const p=toWorld(r.s,r.ox,r.oy);for(let i=0;i<14;i++){const a=i/14*Math.PI*2,q=frame(r.s);S.fx.push({p:p.slice(),v:[ (q.r[0]*Math.cos(a)+q.u[0]*Math.sin(a))*14,(q.r[1]*Math.cos(a)+q.u[1]*Math.sin(a))*14,(q.r[2]*Math.cos(a)+q.u[2]*Math.sin(a))*14],t:0,d:.45,s0:3.4,s1:1,c:[.8,2.4,2.8],a:.9});}}}
 /* cascada: al cruzarla, gotas en la cámara */
 v172Update(prev172);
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
 if(!F.run172&&((S.sec==='climb'&&S.s>4880)||(S.sec==='above'&&S.s<6900))){S.lightT-=dt;if(S.lightT<=0){S.lightT=S.sec==='climb'?rnd(1.6,2.4):rnd(2.6,3.6);S.bolt.push({s:S.s+SPD*1.15,ox:clamp(S.ox+rnd(-4,4),-OXR,OXR),t:0,w:1.15});}}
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
 S.ship.visible=!S.dead&&(document.body.classList.contains('abfz')||!(S.inv>0&&S.roll<=0&&Math.floor(t*16)%2&&S.inv<2));
 for(const f of S.ship.flames){const pulse=.96+.10*Math.sin(t*23+f.position.x*1.3);f.scale.set(V171.on?.91:1,V171.on?.91:1,(S.odT>0?1.35:1)*pulse*(V171.on?.71:1));f.material.opacity=V171.on?.44:.6;}
 S.ship.updateMatrixWorld(true);
 /* cámara: detrás y algo por encima, con retraso, alabeo y temblor */
 const reveal=smooth(clamp((S.s-4502)/32,0,1))*(1-smooth(clamp((S.s-4559)/50,0,1)));
 const cb=toWorld(S.s-12-reveal*3.2,S.ox*.8,S.oy*.74+3.1+reveal*.52),cl=toWorld(S.s+28+reveal*6,S.ox*.45,S.oy*.45+1.4+reveal*.8);
 if(!F.camI){cam.position.set(cb[0],cb[1],cb[2]);F.camI=1;}const k=1-Math.exp(-dt*7.5);cam.position.x=lerp(cam.position.x,cb[0],k);cam.position.y=lerp(cam.position.y,cb[1],k);cam.position.z=lerp(cam.position.z,cb[2],k);
 const q2=frame(S.s+20),curv=(q2.q.h-q.q.h);const roll=clamp(-S.vox*.007-curv*2.4,-.5,.5);F.camRoll=lerp(F.camRoll||0,roll,1-Math.exp(-dt*4));
 tV.set(q.u[0],q.u[1],q.u[2]);tV2.set(q.f[0],q.f[1],q.f[2]);tV.applyAxisAngle(tV2,F.camRoll);cam.up.copy(tV);const tr=S.trauma*S.trauma;
 cam.lookAt(cl[0]+Math.sin(t*41)*tr*1.6,cl[1]+Math.sin(t*37)*tr*1.6,cl[2]+Math.cos(t*43)*tr*1.6);
 const fov=62+4.0*reveal+(S.odT>0?6:0)+(S.slow>0?-4:0);if(Math.abs(cam.fov-fov)>.05){cam.fov=lerp(cam.fov,fov,1-Math.exp(-dt*5));cam.updateProjectionMatrix();}
 if(F.inspect173||F.review174&&A175.detail){
  const pos=toWorld(S.s-(W173.view?3.7:8.5),W173.view?4.7:6.4,W173.view?10:4.7);
  cam.position.set(...pos);cam.up.set(...q.u);
  cam.lookAt(sp[0],sp[1]+.26,sp[2]);cam.fov=F.review174?50:W173.view?46:49;cam.updateProjectionMatrix();
 }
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
 v174Frame(sp,sd);v175Frame();phaseBanksFrame();if(F.full176){phaseAtmoFrame(W.hero174?.on);phaseOrbitFrame(W.hero174?.on);}W.falls.uniforms.time.value=t;W.canyon.visible=S.s>CANYON0-700&&S.s<CANYON1+900;v171Frame();
 if(!F.run172)for(const r of W.rings)if(!r.got){r.m.visible=Math.abs(r.s-S.s)<900&&r.s>S.s-6;r.m.rotateZ(dt*1.2);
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
 if(S.ship.visible){for(const n of S.ship.noz){tV.copy(n);S.ship.localToWorld(tV);D.add(tV.x,tV.y,tV.z,[1,1.9,3.6],V171.on?.58:.7,(S.odT>0?1.9:1.4)*(V171.on?.80:1));}
  for(let i=0;i<2&&dt>0;i++){tV.copy(S.ship.tips[i]);S.ship.localToWorld(tV);S.trail[i].unshift([tV.x,tV.y,tV.z]);if(S.trail[i].length>26)S.trail[i].pop();}}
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
 if(dt>0&&S.ship.visible&&sp[1]<3.6&&S.sec==='sea'&&Math.random()<.35){const b=toWorld(S.s-rnd(4,8),S.ox+rnd(-1.5,1.5),0);S.sm.push({p:[b[0],.2,b[2]],v:[rnd(-2,2),rnd(2,5),rnd(-2,2)],t:0,d:rnd(.4,.7),s0:1,s1:2.6,c:[1.2,1.2,1.3],a:.35});}
 D.flush();M.flush();
 speedLines(dt,E.inC);
 /* posprocesado */
 const c=F.P.comp.uniforms;c.white.value=Math.max(S.white,E.inC*.08);c.flash.value.set(S.flashC[0],S.flashC[1],S.flashC[2],S.flash);c.ab.value=S.slow>0?.012:S.trauma*.008;
 v170Tick();v172Frame();if(F.dbg==='nopost'){F.ren.setRenderTarget(null);F.ren.render(F.sc,F.cam);}else postRender();drops();}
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
 W.spd.g.attributes.position.needsUpdate=true;W.spd.m.material.opacity=(V171.on?.60:1)*(.14+inC*.25+(S.odT>0?.12:0)+(S.s>7300?.1:0));}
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
let MUS=null,MUSK='';function music(k){if(k===MUSK)return;MUSK=k;try{const old=MUS;if(old){let v=old.volume;const f=setInterval(()=>{v-=.05;if(v<=0){old.pause();clearInterval(f);}else old.volume=v;},60);}MUS=null;if(!k||location.protocol==='file:')return;
 MUS=new Audio('assets/music/'+k+'.mp3');MUS.loop=true;MUS.volume=.45;MUS.play().catch(()=>{});}catch(e){}}
/* ---------- interfaz ---------- */
const CSS=`#v158 .q8-btns button{border-radius:50%!important;clip-path:none!important}#v158 .q8-btns .q8-big{background:radial-gradient(circle at 40% 35%,#ff8a4c,#a9281b)!important;box-shadow:0 0 0 3px #ffe0a8!important}#v158 .brecha172{position:absolute;z-index:5;pointer-events:none;left:50%;top:max(84px,calc(env(safe-area-inset-top) + 60px));transform:translateX(-50%);white-space:nowrap;max-width:92vw;color:#b9ffed;background:#071e2ccb;border:1px solid #70dbc369;padding:5px 10px;border-radius:4px;font:800 clamp(9px,1.75vw,13px) OrionUI,Arial,sans-serif;letter-spacing:.055em}#v158 .brecha172[hidden]{display:none}#v158 .brecha172[data-outcome=clean]{color:#ffe0a2}@media(max-height:500px){#v158 .brecha172{top:62px}}#v158{position:fixed;inset:0;z-index:9500;background:#0b0912;touch-action:none;user-select:none;-webkit-user-select:none;font-family:OrionUI,Arial,sans-serif}#v158[hidden]{display:none}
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
 +'<div data-h="brecha" class="brecha172" hidden aria-live="polite"></div>'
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
  const pr=F.run172?clamp((S.s-W172.start)/(W172.finish-W172.start),0,1):(S.boss&&S.boss.gone?1:Math.min(.96,S.s/BOSS0*.96));H.prog.style.width=(pr*100)+'%';H.ptxt.textContent=(F.run172?'BRECHA DE VESPER':secAt(S.s).name||'ÓRBITA')+' · '+Math.round(pr*100)+' %';H.rings.textContent='Anillos '+S.rings+' · Derribos '+S.kills;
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
function launch(opt,cb){dom();F.run172=!!opt?.brecha;F.full176=!F.run172;F.lab176=!!opt?.lab176;document.body.classList.toggle("full176",F.full176);document.body.classList.toggle("lab176",F.lab176);F.inspect173=!!opt?.review173;F.review174=!!opt?.review174;document.body.classList.toggle("review174",F.review174);document.body.classList.toggle("review173",F.inspect173);document.body.classList.toggle("run172",F.run172);F.root.querySelector('.q8-hint').textContent=F.run172?'WASD o flechas · P pausa':'Mover WASD o flechas · DISPARO mantén J o Z · ESQUIVA espacio · MISIL mantén X · P pausa';F.cb=cb||null;F.on=true;F.paused=false;F.keys={};F.drag=null;F.misHeld=false;F.fireHeld=false;F.camI=0;F.camRoll=0;F.root.hidden=false;F.root.querySelector('.q8-ld').hidden=false;acInit();
 F.mobile176=matchMedia('(pointer:coarse)').matches;F.qMax176=F.mobile176?.76:1;F.q=F.mobile176?.70:1;F.ft=0;F.qT=0;
 needThree(()=>{if(!F.on)return;
  if(!F.ren){F.ren=new T.WebGLRenderer({antialias:false,powerPreference:'high-performance'});F.cv=F.ren.domElement;F.root.insertBefore(F.cv,F.root.firstChild);postInit();}
  F.sc=new T.Scene();F.cam=new T.PerspectiveCamera(62,innerWidth/innerHeight,.5,4200);F.sc.add(F.cam);
  preload(['sunset','clouds'],()=>{if(!F.on)return;skyTex('orbit');skyTex('nebula');try{
   S=fresh();V170.on=true;V170.shadow=false;V171.on=true;V171.ui='c';V170.boats=[];V171.world=null;buildWorld();buildModels();size();script();v170Setup();v171Setup();v172Setup();if(!F.full176)v173Setup();else W173.ok=false;A175.ready=false;A175.detail=false;v176El("a175detail").textContent="Vista: vuelo";v174Setup();v175Setup();phaseBanksSetup();if(F.full176){phaseAtmoSetup();phaseOrbitSetup();}if(F.review174)v174Review(2);if(F.lab176)phaseLabJump(900);
   if(F.inspect173){S.s=4345;F.paused=true;W173.view=0;v176El("ao173view").textContent="Vista: tres cuartos";}
   F.root.querySelector('.q8-ld').hidden=true;music('escape');F.last=0;cancelAnimationFrame(F.raf);F.raf=requestAnimationFrame(loop);}catch(e){failGL(e);}});});return true;}
function loop(t){if(!F.on)return;F.raf=requestAnimationFrame(loop);let dt=F.last?Math.min(.05,(t-F.last)/1000):1/60;F.last=t;
 if(document.body.classList.contains('v154Need'))F.paused=true;F.root.querySelector('.q8-pausa').hidden=!F.paused;
 if(!F.paused){const sl=S.slow>0?.35:1;S.slow=Math.max(0,S.slow-dt);update(dt*sl,dt);}
 if(!F.on)return;render(F.paused?0:dt);hud(dt);
 if(F.paused)return;F.ft=F.ft?lerp(F.ft,dt,.06):dt;F.qT+=dt;
 if(F.qT>1.2){if(F.ft>.021&&F.q>.46){F.q=Math.max(.45,F.q-.1);F.qT=0;size();}else if(F.ft<.0168&&F.q<F.qMax176&&F.qT>4){F.q=Math.min(F.qMax176,F.q+.06);F.qT=0;size();}}}
/* ---------- fin ---------- */
function end(win,ab){clearTimeout(F.ldT);if(!F.on)return;F.on=false;cancelAnimationFrame(F.raf);music(null);F.root.hidden=true;
 const st={aborted:!!ab,win:!ab&&!!win&&S&&!S.fail,time:Math.round(S?S.t:0),brecha:F.run172&&S?{route:S.brecha?.route,n:S.brecha?.next||0,bonus:!!S.brecha?.earned}:null,kills:S?S.kills:0,dodges:S?S.dodges:0,hits:S?S.hits:0,rings:S?S.rings:0,score:S?S.score:0,hull:S?Math.max(0,Math.round(S.hull)):0};
 try{if(F.sc){F.sc.traverse(o=>{if(o.geometry)o.geometry.dispose();});}}catch(e){}
 if(W?.hero174){for(const m of W.hero174.neo.children)m.material.dispose();W.hero174.stone.mat.dispose();W.hero174.m.dispose();}v172Dispose();v171Dispose();W173.ok=false;document.body.classList.remove("run172","review173","review174","full176","lab176","abfz");const cb=F.cb;F.cb=null;try{cb&&cb(st);}catch(e){console.warn('V158',e);}}
/* ===== V170 · luz del vuelo (prueba A/B) =====
   Escritorio con puntero fino y más de 900 px: sombra real de la luz principal (PCF suave, 2048×1024, normalBias .033).
   Solo la nave y los enemigos proyectan; la reciben el cañón, las islas y el arco.
   Todos los equipos: sombra de contacto de la nave sobre el agua, oclusión de contacto pintada en el cañón
   (línea de agua y pliegues) y exposición 1,11. V158.v170(false) vuelve a la imagen anterior con la misma cámara. */
const V170={on:true,shadow:false,ready:false,hi:false,blob:null,boats:[],cOrig:null,cAO:null,span:5};
function v170Hi(){return innerWidth>900&&!matchMedia('(pointer:coarse)').matches&&!!(F.ren&&F.ren.capabilities.isWebGL2);}
function v170BlobTex(){const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');const r=g.createRadialGradient(64,64,4,64,64,62);
 r.addColorStop(0,'rgba(0,0,0,1)');r.addColorStop(.45,'rgba(0,0,0,.72)');r.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=r;g.fillRect(0,0,128,128);const t=new T.CanvasTexture(c);return t;}
function v170Contact(){const g=W.canyon&&W.canyon.geometry;if(!g||!g.attributes.color)return;const col=g.attributes.color,pos=g.attributes.position,n=pos.count;
 V170.cOrig=Float32Array.from(col.array);const ao=new Float32Array(col.array.length);const NX=46;
 for(let i=0;i<n;i++){const y=pos.getY(i),ix=i%NX;
  /* contacto con el agua: la roca se oscurece al meterse en el río */
  let k=.6+.4*smooth(clamp((y+1.5)/11,0,1));
  /* pliegues: si los vecinos del perfil están más altos, el punto queda en un rincón */
  if(ix>0&&ix<NX-1){const lap=(pos.getY(i-1)+pos.getY(i+1))*.5-y;if(lap>0)k*=1-Math.min(.32,lap*.045);}
  for(let c=0;c<3;c++)ao[i*3+c]=V170.cOrig[i*3+c]*k;}
 V170.cAO=ao;}
function v170Setup(){try{
 const R=F.ren;V170.hi=v170Hi();
 R.shadowMap.enabled=V170.hi;R.shadowMap.type=T.PCFSoftShadowMap;
 const L=W.sun;L.shadow.mapSize.set(2048,1024);L.shadow.normalBias=.033;L.shadow.bias=-.0005;
 const c=L.shadow.camera;c.left=-60;c.right=60;c.top=30;c.bottom=-30;c.near=1;c.far=420;c.updateProjectionMatrix();
 const cast=o=>o.traverse(m=>{if(m.isMesh&&!(m.material&&m.material.side===T.BackSide))m.castShadow=true;});
 cast(S.ship);for(const k of ['fighter','boat','drone','mine','swarm','rock'])if(W.M[k])cast(W.M[k]);
 F.sc.traverse(o=>{if(o.isMesh&&!o.isInstancedMesh&&o.material&&o.material.isMeshLambertMaterial)o.receiveShadow=true;});
 const bb=new T.Box3().setFromObject(S.ship),sz=bb.getSize(new T.Vector3());V170.span=Math.max(3,Math.max(sz.x,sz.z));
 const bm=new T.MeshBasicMaterial({map:v170BlobTex(),color:0x05070c,transparent:true,depthWrite:false,opacity:.5,polygonOffset:true,polygonOffsetFactor:-2});
 V170.blob=new T.Mesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),bm);V170.blob.renderOrder=-1;F.sc.add(V170.blob);
 for(let i=0;i<6;i++){const m=new T.Mesh(V170.blob.geometry,bm.clone());m.material.opacity=.42;m.renderOrder=-1;m.visible=false;F.sc.add(m);V170.boats.push(m);}
 v170Contact();V170.ready=true;v170Apply();}catch(e){console.warn('V170',e);V170.ready=false;}}
function v170Apply(){if(!V170.ready)return;const on=V170.on;
 const sh=on&&V170.hi&&V170.shadow;F.ren.shadowMap.enabled=sh;W.sun.castShadow=sh;
 F.sc.traverse(o=>{if(o.material&&!Array.isArray(o.material)&&(o.material.isMeshLambertMaterial||o.material.isMeshToonMaterial||o.material.isMeshStandardMaterial))o.material.needsUpdate=true;});
 const g=W.canyon&&W.canyon.geometry;if(g&&V170.cAO){g.attributes.color.array.set(on?V170.cAO:V170.cOrig);g.attributes.color.needsUpdate=true;}
 if(F.P&&F.P.comp)F.P.comp.uniforms.ex.value=on?1.11:1.05;
 if(!on){V170.blob.visible=false;for(const m of V170.boats)m.visible=false;}}
let v170L=null;
function v170Place(m,x,y,z,span,alpha){/* sombra de contacto sobre el agua: casi en vertical bajo la nave (el sol del atardecer
   está delante y su sombra real caería detrás de la cámara); se corre un poco hacia atrás y se abre y aclara con la altura */
 const L=v170L,t=Math.min(y,40)*.18;const px=x-L.x*t,pz=z-L.z*t,g=1+y*.045;
 m.position.set(px,.12,pz);m.rotation.y=Math.atan2(L.x,L.z);m.scale.set(span*1.1*g,1,span*1.25*g);
 m.material.opacity=alpha/g;m.visible=alpha>.02;}
function v170Tick(){if(!V170.ready||!V170.on)return;if(!v170L)v170L=new T.Vector3();
 v170L.copy(W.sun.position).sub(W.sun.target.position).normalize();
 const sp=shipPos(),seaOn=W.sea.visible;const h=sp[1];
 v170Place(V170.blob,sp[0],h,sp[2],V170.span,seaOn&&h>-1?.62*(1-smooth(clamp((h-4)/60,0,1))):0);
 let k=0;for(const e of S.E){if(k>=V170.boats.length)break;if(e.type!=='boat'||!e.mesh||!e.mesh.visible)continue;const p=e.mesh.position;
  const m=V170.boats[k++];m.position.set(p.x,.11,p.z);m.rotation.y=e.mesh.rotation.y;m.scale.set(4.2,1,7.5);m.material.opacity=seaOn?.42:0;m.visible=seaOn;}
 for(;k<V170.boats.length;k++)V170.boats[k].visible=false;}
/* ORION 06B / C. Artistic relight in the existing linear renderer (Three r149).
   Keeps the B contact baseline and exposure. No new render passes or game actors. */
const V171={on:true,ui:'c',world:null,water:{value:0},wet:{value:0},shipInv:null,R:null};
const V171_FALL=`
uniform float time,fallHalf,breachX,breachHalf;varying vec2 vUv;
float h(float x){return fract(sin(x*91.7)*437.5);}
float n(float x){float q=floor(x),f=fract(x);return mix(h(q),h(q+1.),smoothstep(0.,1.,f));}
void main(){
 float x=vUv.x,y=vUv.y,time2=time*.46;
 float bank=n(x*9.+5.),wide=n(x*29.+13.);
 float low=n(x*20.+n(y*9.+time2)*.7);
 float lanes=n(x*100.+n(y*5.+time2)*1.25);
 float ribbons=smoothstep(.33,.86,n(x*44.+n(y*6.+time2)*.58));
 float pulse=n(y*37.+time2*15.+bank*7.);
 float fine=1.-abs(n(x*168.+n(y*10.+time2)*2.)*2.-1.);
 float foot=exp(-y*10.)*(.44+.56*n(x*37.+time*.35));
 float edges=smoothstep(0.,.065,x)*(1.-smoothstep(.935,1.,x));
 float cascade=.22+.20*bank+.16*wide+.21*ribbons+.12*lanes*pulse;
 vec3 deep=vec3(.11,.29,.34),light=vec3(.57,.84,.83),sun=vec3(.89,.82,.67);
 vec3 c=mix(deep,light,clamp(cascade*.8+pulse*.11,0.,1.));
 c+=sun*ribbons*(.12+fine*.21)*(.36+.64*bank)+vec3(.34,.48,.42)*foot;
 float alpha=edges*clamp(.24+cascade*.58+foot*.24+low*.07,0.,.94);
 float open=smoothstep(breachHalf-.15,breachHalf+.64,abs((.5-x)*fallHalf*2.-breachX+sin(y*16.+time*.62)*.24));
 gl_FragColor=vec4(c,alpha*open);
}`;
function v171Terrain(){
 const g=W.canyon.geometry,p=g.attributes.position,arr=new Float32Array(p.count),nx=46;
 // Cross-section sky visibility and crease occlusion sampled once from the actual mesh.
 for(let i=0;i<p.count;i++){
  const y=p.getY(i),col=i%nx;
  if(col===0||col===nx-1){arr[i]=1;continue;}
  let oc=0;for(const j of [i-2,i-1,i+1,i+2,i-nx,i+nx]){
   if(j<0||j>=p.count||Math.abs(j-i)<nx&&Math.floor(j/nx)!==Math.floor(i/nx))continue;
   const d=Math.hypot(p.getX(j)-p.getX(i),p.getZ(j)-p.getZ(i));oc+=Math.atan2(Math.max(0,p.getY(j)-y),Math.max(.7,d))/1.5708;
  }
  arr[i]=clamp(1-oc*.107,.49,1);
 }
 g.setAttribute('v171Occ',new T.BufferAttribute(arr,1));
 const m=W.canyon.material.clone();
 m.onBeforeCompile=shader=>{
  shader.vertexShader='attribute float v171Occ; varying float v171O; varying vec3 v171P;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nv171P=position;v171O=v171Occ;');
  shader.fragmentShader='varying float v171O; varying vec3 v171P;\n'+shader.fragmentShader
   .replace('#include <color_fragment>',`#include <color_fragment>
    float y=v171P.y;
    float damp=(1.-smoothstep(2.,21.,y));
    float ledge=sin(y*.33+sin(v171P.z*.017)*.91+sin(v171P.x*.024)*.50);
    float shelf=smoothstep(-.4,.60,ledge);
    float weather=.78+.15*shelf+.13*sin(v171P.z*.026+sin(v171P.x*.022));
    diffuseColor.rgb *= mix(vec3(.86,.95,1.03),vec3(.28,.50,.53),damp) * weather;
    diffuseColor.rgb *= .71+.29*v171O;`)
   .replace('#include <output_fragment>',`
    float seep=(1.-smoothstep(1.,24.,v171P.y))*smoothstep(-2.,1.,v171P.y);
    outgoingLight=outgoingLight*.89 + diffuseColor.rgb * vec3(.067,.20,.205)*seep*v171O;
    #include <output_fragment>`);
 };
 m.customProgramCacheKey=()=> 'orion-06b-canyon-light-v1';return m;
}
function v171RockButtresses(){
 const G=rockGeo(1),A=new T.MeshLambertMaterial({color:0xffffff,map:W.rock});
 const K=38,M=new T.InstancedMesh(G,A,K),d=new T.Object3D();
 const color=new T.Color();
 for(let i=0;i<K;i++){
  const u=hash(i+80,7),v=hash(i+24,22),side=i%2?1:-1;
  const s=2490+i/K*1925+(u-.5)*48,bank=canyonW(s);
  const x=side*(bank+1.6+v*5);const p=toWorld(s,x,0);
  d.position.set(p[0],-1.6+u*1.35,p[2]);
  d.rotation.set((u-.5)*.8,fr(s).h+v*4,(v-.5)*.55);
  d.scale.set(2.4+3.1*u,2.4+7.5*v,3.8+5.9*u);d.updateMatrix();M.setMatrixAt(i,d.matrix);
  color.setRGB(.37+v*.20,.44+v*.19,.45+u*.16);M.setColorAt(i,color);
 }
 M.instanceMatrix.needsUpdate=true;M.instanceColor.needsUpdate=true;M.frustumCulled=false;F.sc.add(M);return M;
}
function v171Setup(){
 const prev=W.canyon.material,alt=v171Terrain();
 const coldFall=new T.ShaderMaterial({uniforms:W.falls.uniforms,transparent:true,depthWrite:false,side:T.DoubleSide,
    vertexShader:W.falls.vertexShader,fragmentShader:V171_FALL});
 const fall=W.fallMesh;
 const island=W.islandBase.clone();
 island.onBeforeCompile=sh=>{
  sh.vertexShader='varying vec3 v171Is;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nv171Is=(modelMatrix*vec4(position,1.)).xyz;');
  sh.fragmentShader='varying vec3 v171Is;\n'+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   float height=v171Is.y;
   float bed=smoothstep(-.45,.64,sin(height*.32+sin(v171Is.x*.085)*.76+sin(v171Is.z*.076)*.83));
   vec3 face=mix(vec3(.43,.43,.58),vec3(.74,.65,.64),bed);
   float darkWater=(1.-smoothstep(0.,8.5,height));
   diffuseColor.rgb*=mix(face,vec3(.27,.29,.45),darkWater*.83);
  `);
 };
 island.customProgramCacheKey=()=> 'orion-06b-islets-v1';
 const M=v171RockButtresses();
 const ship=new Map();V171.shipInv={value:new T.Matrix4()};
 const wrap=mat=>{
  const alt=mat.clone();
  alt.onBeforeCompile=sh=>{
   sh.uniforms.v171Inv=V171.shipInv;sh.uniforms.v171Wet=V171.wet;
   sh.vertexShader='uniform mat4 v171Inv; varying vec3 v171L;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nv171L=(v171Inv*modelMatrix*vec4(position,1.)).xyz;');
   sh.fragmentShader='uniform float v171Wet; varying vec3 v171L;\n'+sh.fragmentShader
    .replace('#include <color_fragment>',`#include <color_fragment>
     float ax=abs(v171L.x), z=v171L.z;
     float wing=smoothstep(1.11,1.30,ax);
     float race=smoothstep(3.47,3.53,ax)*(1.-smoothstep(4.96,5.02,ax))*wing;
     float seam=(1.-smoothstep(.019,.059,abs(z+2.55+.079*ax)))*wing;
     float trim=smoothstep(3.13,3.20,ax)*(1.-smoothstep(3.23,3.30,ax))*wing;
     float upper=smoothstep(-.36,-.05,v171L.y);
     float engine= (1.-smoothstep(.76,.91,ax))* (1.-smoothstep(-2.10,-1.92,z));
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.08,.106,.133),engine*.51);
     float belly=1.-smoothstep(-.32,.11,v171L.y);
     diffuseColor.rgb*=mix(vec3(.64,.74,.85),vec3(1.),1.-belly*.58);
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.34,.050,.060),race*.86*upper);
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.044,.075,.10),(trim*.78+seam*.62)*upper);
    `).replace('#include <output_fragment>',`
     float up=clamp(normal.y*.5+.5,0.,1.);float side=pow(1.-clamp(normal.z,0.,1.),2.);
     vec3 cold=vec3(.016,.16,.17)*v171Wet*(1.-up);
     vec3 warm=vec3(.19,.109,.045)*up*(1.-v171Wet*.46);
     outgoingLight=outgoingLight*(.59+.12*up)+(warm+cold+vec3(.025,.055,.07)*side)*diffuseColor.rgb;
     #include <output_fragment>`);
  };
  alt.customProgramCacheKey=()=> 'orion-06b-hull-finish-v1';return alt;
 };
 S.ship.traverse(o=>{
  if(!o.isMesh||!o.material.isMeshToonMaterial)return;
  const base=o.material;
  const canopy=o.userData.v171==='canopy';
  const nozzle=o.userData.v171==='housing';
  const old=ship.get(base);
  if(!old)ship.set(base,{base,alt:canopy?new T.MeshStandardMaterial({color:0x326294,metalness:.37,roughness:.27,envMap:W.env,envMapIntensity:.86,emissive:0x040915}):nozzle?new T.MeshStandardMaterial({color:0x414951,metalness:.49,roughness:.32,envMap:W.env,envMapIntensity:.6}):wrap(base),meshes:[o]});
  else old.meshes.push(o);
 });
 V171.world={prev,alt,fall,coldFall,baseFall:W.falls,stone:M,ship,island};
 v171Apply();
}
function v171Apply(){
 const a=V171.world;if(!a||!W||!W.canyon)return;const on=V171.on;
 W.canyon.material=on?a.alt:a.prev;
 a.fall.material=on?a.coldFall:a.baseFall;
 for(const {base,alt,meshes} of a.ship.values())for(const o of meshes)o.material=on?alt:base;
 a.stone.visible=on;
 for(const o of W.islands)o.material=on?a.island:W.islandBase;
 V171.water.value=0.;

}
function v171Frame(){
 if(!V171.world)return;const can=smooth(clamp((S.s-(CANYON0-110))/180,0,1))*(1-smooth(clamp((S.s-CANYON1)/130,0,1)));
 V171.water.value=V171.on?can:0;
 V171.wet.value=can;
 V171.world.stone.visible=V171.on&&W.canyon.visible;
 if(V171.on)V171.shipInv.value.copy(S.ship.matrixWorld).invert();
}

function v171Dispose(){
 const a=V171.world;if(!a)return;
 for(const o of [a.alt,a.coldFall,a.island,a.stone.material,...Array.from(a.ship.values(),x=>x.alt)])o.dispose();
 V171.world=null;
}

/* 06B / Brecha de Vesper. Geometry contract: +ox is screen right. */
const W172={start:4050, finish:5120, gate:4500, x:7.6, half:6.4, safe:4.7,
 rings:[[4546,7.3,1.8],[4604,4.0,2.4],[4666,-.3,3.8],[4733,-4.5,4.5]],
 radius:4.6};
function v172Fresh(earned=false){return{route:null,next:0,broken:false,earned,again:false,seen:false,reported:false};}
function v172Cross(prev,now,s){
 const f=(s-prev.s)/(now.s-prev.s);
 return [prev.x+(now.x-prev.x)*f,prev.y+(now.y-prev.y)*f];
}
function v172Advance(q,prev,now){
 const notes=[];
 if(!(now.s>prev.s))return notes;
 if(!q.route&&prev.s<W172.gate&&now.s>=W172.gate){
  const [x]=v172Cross(prev,now,W172.gate);
  q.route=Math.abs(x-W172.x)<=W172.safe?'clean':'wet';
  notes.push(q.route);
 }
 if(q.route!=='clean'||q.broken||q.earned)return notes;
 for(let i=q.next;i<W172.rings.length;i++){
  const [s,x,y]=W172.rings[i];
  if(now.s<s)break;
  if(prev.s>=s){q.broken=true;notes.push('break');break;}
  const [ax,ay]=v172Cross(prev,now,s);
  if(Math.hypot(ax-x,ay-y)>W172.radius){q.broken=true;notes.push('break');break;}
  q.next++;notes.push('ring');
  if(q.next===W172.rings.length){q.earned=true;notes.push('bonus');break;}
 }
 return notes;
}
function v172Setup(){
 S.brecha=v172Fresh();W.brecha={beacons:[],rings:[],audio:null};
 const line=new T.MeshBasicMaterial({color:new T.Color(.29,1.8,1.65),transparent:true,opacity:.83,depthWrite:false,fog:false});
 const gold=new T.MeshBasicMaterial({color:new T.Color(2.15,1.18,.37),transparent:true,opacity:.93,depthWrite:false,fog:false});
 const ghost=new T.MeshBasicMaterial({color:new T.Color(.16,.29,.32),transparent:true,opacity:.46,depthWrite:false,fog:false});
 const mesh=(geo,m,s,x,y)=>{
  const o=new T.Mesh(geo,m),p=toWorld(s,x,y),f=frame(s).f;o.position.set(...p);o.lookAt(p[0]+f[0],p[1]+f[1],p[2]+f[2]);o.renderOrder=5;o.userData.rail172=s;o.visible=false;F.sc.add(o);return o;
 };
 const bar=new T.BoxGeometry(.20,6.0,.22);
 for(const d of [-1,1])for(const y of [-3.6,4.0]){
  W.brecha.beacons.push(mesh(bar,line,W172.gate-2,W172.x+d*(W172.half-.53),y));
 }
 const path=new T.TorusGeometry(3.35,.17,6,36,Math.PI*1.65);
 const arrow=new T.TorusGeometry(4.2,.25,8,36);
 for(const [s,k,y] of [[4396,3,.6],[4441,5,1.1]])W.brecha.beacons.push(mesh(path,line,s,k,y));
 for(const [s,x,y] of W172.rings)W.brecha.rings.push(mesh(arrow,gold,s,x,y));
 Object.assign(W.brecha,{line,gold,ghost});
 if(F.run172){
  S.s=W172.start;S.sec=secAt(S.s).id;S.cp=W172.start;S.inv=0;
  S.hull=72;S.od=38;S.ev=EV.length;for(const r of W.rings){r.m.visible=false;if(r.disc)r.disc.visible=false;} // Course only, no enemy waves or scripted chatter.
 }
}
function v172Update(prev){
 const q=S.brecha;if(!q)return;
 if(S.s<prev.s&&S.s<W172.gate){
  S.brecha=v172Fresh(q.earned);return;
 }
 if(S.dead)return;
 if(!q.seen&&S.s>=4140&&S.s<W172.gate){
  q.seen=true;if(F.run172)say('mara','Busca el hueco a la derecha. Si cruzas por ahí, sigue los cuatro anillos dorados.',4.5);
 }
 const notes=v172Advance(q,prev,{s:S.s,x:S.ox,y:S.oy});
 for(const n of notes){
  if(n==='clean'){
   S.said.falls=1;S.wet=.06;S.white=Math.max(S.white,.09);sfx('dash',.22);kick(.12);
   banner('PASO LIMPIO','Sigue los cuatro anillos',1.25);
  }else if(n==='wet'){
   S.said.falls=1;S.wet=.80;S.white=Math.max(S.white,.27);sfx('dash',.46);kick(.23);
   banner('A TRAVÉS DEL AGUA','Continúa el ascenso',1.3);
  }else if(n==='ring'){
   sfx('power',.47);
  }else if(n==='break'){
   if(F.run172)banner('CADENA INCOMPLETA','La salida sigue abierta',1.2);
  }else if(n==='bonus'){
   S.hull=Math.min(100,S.hull+14);S.od=Math.min(100,S.od+28);S.score+=650;S.rings+=W172.rings.length;
   banner('¡CADENA DE VESPER!','+14 casco · +28 sobrecarga',2.2);sfx('charged',.55);kick(.16);
  }
 }
 if(F.run172&&S.s>=W172.finish&&!S.done){S.done=true;S.endT=.20;}
}
function v172Audio(near){
 const a=W?.brecha;if(!a||!AC||AC.state!=='running')return;
 if(near>.005&&!a.audio){
  try{
   const buf=AC.createBuffer(1,AC.sampleRate*2,AC.sampleRate),d=buf.getChannelData(0);
   let k=55293,slow=0;for(let i=0;i<d.length;i++){k=(Math.imul(k,1664525)+1013904223)|0;const rand=(k>>>0)/4294967296*2.-1.;slow=.969*slow+.031*rand;d[i]=(rand*.27+slow*1.16)*(.88+.12*Math.sin(i/d.length*Math.PI*2));}
   const src=AC.createBufferSource(),f=AC.createBiquadFilter(),g=AC.createGain();src.buffer=buf;src.loop=true;f.type='lowpass';f.frequency.value=720;g.gain.value=0;src.connect(f);f.connect(g);g.connect(AC.destination);src.start();a.audio={src,f,g};
  }catch(_){return;}
 }
 if(!a.audio)return;
 const {g,f}=a.audio,cover=S.wet>.15;
 g.gain.setTargetAtTime(F.paused?0:near*(cover?.19:.125),AC.currentTime,.11);
 f.frequency.setTargetAtTime(cover?410:1100,AC.currentTime,.16);
}
function v172Frame(){
 const w=W.brecha,q=S.brecha;if(!w||!q)return;
 const range=S.s>4080&&S.s<W172.gate+4;
 w.beacons.forEach(o=>{o.visible=range&&o.userData.rail172>S.s+7;});w.line.opacity=.58+.23*Math.sin(S.t*3.6);
 for(let i=0;i<w.rings.length;i++){
  const o=w.rings[i],rr=W172.rings[i],d=rr[0]-S.s;
  o.visible=q.route!=='wet'&&!q.earned&&i>=q.next&&d>0&&d<225;
  o.material=q.broken?w.ghost:w.gold;o.scale.setScalar(i===q.next&&!q.broken?1+.06*Math.sin(S.t*6):.90);
 }
 v172Audio(smooth(clamp((S.s-(W172.gate-270))/245,0,1))*(1-smooth(clamp((S.s-W172.gate)/115,0,1))));
 const el=F.hud.brecha;if(!el)return;
 const show=S.s>=4130&&S.s<4850&&!S.dead&&!F.paused;
 el.hidden=!show;
 if(show){
  const label=q.earned?'CADENA COMPLETA · BONIFICACIÓN':q.route==='wet'?'RUTA DE AGUA · ASCENSO LIBRE':q.broken?'CADENA INCOMPLETA · SIGUE VOLANDO':q.route==='clean'?'CADENA '+q.next+'/'+W172.rings.length:'BRECHA A LA DERECHA · CADENA OPCIONAL';
  if(el.textContent!==label)el.textContent=label;
  el.dataset.outcome=q.route||'approach';
 }
}
function v172Dispose(){
 const w=W?.brecha;if(!w)return;
 if(w.audio){try{w.audio.src.stop();w.audio.src.disconnect();w.audio.f.disconnect();w.audio.g.disconnect();}catch(_){}}
 for(const m of [w.line,w.gold,w.ghost])m.dispose();
}

const VESPER_AO_DATA={"v":1,"meshes":[{"sig":3740287408,"v":2186,"t":2155,"d":"AqDP/6HSoAL7uKD/0v8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////AqC4+6C1oALAa6DytfsD+/////X//975wAP/+uXA///5////Af///wH///8B////Af///wH///8B////Af///wH///8CoGvAo2+jAnquo1BvwAPA5fr/PhPpYDZ6A+kdVXr2CDb/6f8F////////////////////+Pj58/PpBe3s6+no6fX19fTz+vr5+f///////wX////////////////////6+vn19e0F7+3r6+zt9fT19fX7+fn5////////BP////////////////b/7wT////77/////////////8B////Af///wKjrnqisKICocWimrB6A3pVHemTbzCgfaEDbzyAoUo9fcEw6QXp6Onr7O3P1NbY2bW/wsRBR0ZgZG8FdHd4eHlvXWFiY2RDRkZGxcTE2tntBe3s6+vt79rZ2NfWxcPCwUMiFV0xdAUIFjQxPnQCESspMQAIFxXHwMHe1u8E7/v////b9f//rtj/AAAIBP///8cI////AP///////wH///8B////AqLFoaTFpAJ/sKSdxaEDoYA8b6GBPZV2fwPBIVp/fzV2bz1vBW95eHh3dHR/gICAa3Z2d5ncxqWkwQXBxMPCwMGkpqWlpHac3MZwdnd7gHQFdD4xNBYIe0M1ORhwOi8vdjsRpF/BBRUbGRaBwR0eHRlfIRcWEQMVLwoYCAQIx////wnO//8A1/8d3RUE////4xX////d////////Af///wH///8CpLB/p6+oAuB0qFmvfwN/WiHBaEQTRybgAx9QduDOoCbZE8EFwcDCw8TB0tbX3N3a3d/i3+TkpcAfBf//AAx8H/v70sDA9vbl5Ors4tzdwQXBgRYZGxXcyaOjo+rdycj28OT79v8F+Pj4+Pv/8u/w8Pbe397ky8TInqMVBBXj////pfH//9T3//L/+AH/+P8B////Af///wKodOCrcawC6ras2HHgA+B2UB/Kd1vckuoDnqm46mZ0kidbHwUffAwA//8nJBwG9jIsJylbWFV8eJ4F///iqJye//vMfXj/+4RV//gp//b/Af/4/wH///gB+P//BPTz6Pn/+/T5+v/7+v///wP////////////0A///+vT///////8CrLbqrLarAv/gq/e26gPquKme9tjN+ev/A/f3+P/o6evMzZ4Fnpyo4v//u7vL8P/T09745OXs8PD3Bf////r39/////Xw///67P//+P///wH///8FAfT/////APn///8A+v//+f//+v//BP/56PP0+gAFB+gIGwAZAQQlOTgkARgsLBkHGxsAB/QD9Pr//wDi/xMEJQP/7xEl//oE////Aqvg/6vkqwL/76v/5P8B//f/Af//9wH3//8B////Bf/////0Af////8A/////////////wUgAP////8iAP///yAA//8aAP8PAAEEASQ4OSUSN0xNHURZIkkgBEZcW0YgR15dSUJZWTZNJQMlEe//OybcRjBGA/8AMEb/uTD/3P8Cq+//qu+rAv/kq//v/wH///8B9///Af//9wH/9/8F/////wAg/////wD/////////////BQT0/////xEA////GwD//yEA/yMAIAQgRltcRiNJXl4eRFgUNwQEKDw7JwQ4TUw3Q1lYSF5GA0YwAP9HMNA8IygD//QUKP/iI//Q/wKr5P+p46kC8bup9uP/A//49/f57uzz2/EDoau78czT2+js9wX3+Pr////w8PT//+Tn7/rT1OG9vaEF///mq5+h///0zL3///jh///6////Bf/////0BP/////0/////////////wX7///////6//////T///8A+v8A9AQEBCc7PCgAGy4u6Aob+QD7BPTo6Pn7AAkHAAwdGxwuKAMoFPT/FwL6AOn0A///+vT/++n/+v8CqbvxqbepAutxqdS38QPxu6uh5p1/yYDrAyBUdesrXoBpf6EFoZ+r5v//gYGBzv9eW1mNODQxJCMgBf/6ABCJIP//Axoj//s2Mf//jf///wH///8F9vb5+fv////////////////////7BPv56Oj0//r59P/7+v//9gT/////9v//////+vr69PQD9Pr///r//////wH///8CqXHrp3WmAn6wplV16wPrdVQgRBmUZTt+A8EgWX7eDDvRlCAFIIkQAPr/n6S7x/bV2d3p4eLj1NbBBcfJycXEwd7e2dfW6+3k4/T26fv2/wX/+/n59vb79/Py8vTt3t3r4MvexMcFFRgWEozHmpqbm8TKy8vL4N3d8vL2BPb/////7v///9j3/7HuFQT////oFf///+7///////8B////Af///wKmsH6lsqUCocalnLJ+A35ZIMGVcjOhf6EDcTyAoW0+f4ozwQXBxMXJyceipaaoqZ9/gIFmbm1zfHEFdnt8fHxxen19fHxsb25teYCBpanHBceMEhYYFaVgGyAheU44ZGw7LXpAdgUIFzUzQHYJFzg1QAETLy0kPGQfIRUEFej///8d2P//ANH/CM4IBP///84I////zv///////wH///8B////AqXGoaTFogJ7rqKbxaEDoYA8caCAPJN0ewPmHlZ7uTN0UDxxBXF8fHx7dmRsa2tqQkpKSauvsNLS5gXt6+rp5+bZ19bU0ru3tLA9RUljanYFdkAzNRcIYzUrLhM9GxQWu7q52dntBfDr6+vs7djW19fZuba4uQAHFgQTCAQIzv///wIA//+i3//U8vAE//////D////y////////Af///wH///8Coq57oKyfArpvn1SsewN7Vh7mY0AOQR+6A//36br/4h/zDuYF5ufp6uvt7/Pz9PT1+fn5+Pv/////Bf////////////////////r6+fX07QXt7Ovr6/D19fT09Pr6+vr///////8F////////////////////+fr69/TwBPD/////+P////v//////wH///8B////Af///wKfb7qfbaAC+rSg6G26A7rp9//b7f/u//oB////Af///wH///8B////Af///wH///8B////Af///wH///8CoLT6oLWgAv/PoP+1+gH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8="},{"sig":3459359146,"v":432,"t":144,"d":"Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////"},{"sig":2354698092,"v":1458,"t":538,"d":"Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B//b/Af/2+gH///8B///2Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af/3/wH/9/8B++7/Af/u9wH6A/sB+wPuAfYE+gH6BAMB/wD2AfYABAH/9P8B//QAAf///wH///QB////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH36P8B/+j6Ae4S9wH3EugBAyzuAe4sEgEEOQMBAzksAQAsBAEELDkB9A0AAQANLAH/6fQB9OkNAf///wH//+kB////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B//n/Af/5+wH///8B//v5Af///wH///8B////Af///wH///8B////Avrv7f/6/wL/+u378foB6A76AfoO7QESO+gB6DsOASxmEgESZjsBOXgsASx4ZgEsZDkBOWR4AQ07LAEsO2QB6Q0NAQ0NOwH/8+kB6fMNAf///wL///v19fMC//r1//r7Avv69fX07wL/+/X7+v8C//r1+vX1Af///wH/+vUB+uz/Af/s+gH76voB+ursAfnt+wH77eoB+/n5Afn57QH79fsB+/X5Afv1+wH79fUC+vTv+vr7Avv67/r09QLtAAjx7voC+u4I9ADvAg4gNAEP7QLtDzQAHggBO2gOAQ5oNAFmnTsBO51oAXi0ZgFmtJ0BZJt4AXibtAE7aGQBZGibAQ0wOwE7MGgB8wQNAQ0EMAL79e/18/MC8/PvAAAEAvXv6fTu7wLv7untAAAB9e31AvXu7e+26QH61/UB9dftAey6+gH6utcB6nHsAexxugHts+oB6rNxAfnM7QHtzLMB9e75AfnuzAH13vUB9d7uAu/dBvTu9QL17gb0Ad4CCBYlAAjvAu8IJd0WBgI0RlQeMAgCCDBUFj0lAWiONAE0jlQBncVoAWjFjgG03p0Bnd7FAZvEtAG0xN4BaIybAZuMxAEwU2gBaFOMAQQhMAEwIVMC7+0AAAIEAgQCABUTIQ=="},{"sig":92712469,"v":2656,"t":4302,"d":"EB3l//////////////Wmidj28//////////////0rqrv///////////////0qrPx//////////////OmtvP////////////zpLr0///////////zo731//////////SmwPb////////xpML3///////hir/1////+cQJr/X///nADa7z//nADq3y+8APq/H/Dajv/6rv/+v//w32wVnq///////////wHaVH6///////////7iE37P//////////7SLq///////////sI///////////7CX/////////6ib////////pKP//////6Cn/////5yr////mK///5Sr/4yniJyUQxqZJ5f/////////////////TtWDp////////////////2b5p5///////////////3cJu5P/////////////gxnTh////////////4sl53P//////////5cx92fv////////nzoDX+///////586A2Pv/////5s1+2vv////ly3vc////48l34P//4cdz4//ew23p2Lthz7DEDf/////////////6p47G//////////////mnd//////////////4iv/////////////4/////////////////////////////////////////////////////////////////////////wMfHBYRHxoWGBIIAwkQExDZDg7k3egDAADA9AAA+f///wP///n0///5////Af///wH///8NGhkYFxYUYKJucHN2e33o6Ofn5ubl5OTj4+Li///////////////////////////////////////////////////////////////////////////////////////////U1NXWBAM2OzfeDd86N9b//////////+B+3joC1f//////////4d43A9T//////////902A9P/////////3TAD0v///////9wlA9H//////9ofA9D/////2R4Dz////9gdAsn//9cdh8b/1hxSwdUcQ9Qa0w2CgoiNk56wwcjO2d/g4e3t7fHx8fHx8fX19fX////////////////////////////////////////////////////////////////////////////////////5+fn5+autrallZWXFxbYNtsVlqfn/////////9eG2xWWo+f/////////1s8Vkp/n/////////ssVjp/n///////+yxWKp+f//////scVhqvn/////s8Vfq/n///+yxV6s+f//s8Vcsvn/s8VZr/mxxVews8VZs8WzDf//////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////1tbW2M9hmgsOwg3CDnfY/////////////8EOctn////////////BEyfb///////////BHBDd/////////8AcEd7////////AIRLf//////+/IhPg/////78iFOH///+/IhXi//+/Ixzj/78qIuS+LTK+Lb4Mz83Lx728taino5+clNXS0dmuFhcYGhsdH9XT0dqxGhscHh8h1dPR2rEaGxweH9XT0dqxGhscHtXT0dqxGhsc1dPR2rEaG9TRz9ixGdLPz9iw09HQ2NXS0NjS4wzQv8m4JCgsLzI1ODZz0MquIygrLzI1ODs5z5QZJysuMjU4Oz3PABwpLTA1ODs9zgAdLDAzODs90wEfLzM2Oj3TAyExNjk80wUkNDk70wYmNzvTCCg50gsp0g3SDFY7PD0/QEBAQD48N1Brb3J0dnZ2dnVzb2pydnp8fX5+fn17dnJ2enx9fn5+fXtydnp8fX5+fn1yd3p8fX5+fnJ2eXx9fn5vdHd5e3tvc3Z4emxxc3VUV1seHpMMkx5bdXp7fn59e3ZqUIgfW3d6e359e3ZxZIIgXHd6e317d3FqciBfeHp6e3dxanIgX3h6eHZxamwgYHh4dHBqdCBddXNuaXMeXXFuaG0fWGtncRxUZHkaTH0aiwyIiImJiouLmKSmrK2vHBoZFxYVFBSrv7i5HRsaGBcWFRWsxb4dGxoYFxYVFazIHRsaGBcWFRWsHRsaGBcWFRUdGxoYFxYVHBoYFxYVHBoYFxYaGBcVDg4NAAC7DLUCICcmIyEfHcDCq560AB4kIiAfHcDFsKu0ABohIB4dwMezsbQAGB4dHMDJtbOvABUcHL/Jt7WvABMbv8i4t68AEr7Ht7ivALXGtbevoMK0trS7sbS0qrG0qrQQ8/T09PT09PTv7/T09PX19frFxcG5ubm5ubiwsKurq6vCbm9saGhnZ2dnZWVlZWVmDg0NDQwMCwsKCQgHBgbQ0M/KwL++vrSpqKKh5OTk49nU0M/Ow8LB5OTk497Z08/OyMLk5OTj49nTz87O5OTk4+Pe08/O5OTk4+Pj09Lk5OTj4+PY5OTk4+Pj5OTk4+Pk5OTj5OTk2NgTEBjl9PT09PTu6eXk4b4KfML6F+X09PT09Onp5OPbvQp3yhfl9PT09O7p5OPe270KgRbl9PT07unk497d2rgVFuT09PTp5OPj3d3Uvhbk9PTu5OPj3d3X2xXk9O7o4+Pd3dfdFePz6OPj3d3X3RXj7uPj3d3X3RTj6OPd3dfdFNfj493c3RPS493c3RPS3dzdEtLc3RLM3RHRERDr6+Dg4Nra3t7d3NfW2tnd3AMGCAkLDA0NDQ4ODg0MCggBBAYHCAkKCgsLCwsKCggAAAAAAAAAAAAAAAAAAAAAAgMEBQYHBwcHBwcAAAIDBQYHBwgICQkAAAABAwQFBQYGBwAAAAABAgMEBAUAAAAAAAABAgIAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAQAAAAAAAAAAACBQcJBwAICNwAAAAAAAAAAQMFBwkHAAYHAAAAAAAAAAEDBQcJBQAFAAAAAAAAAAEDBQcHAwAAAAAAAAAAAQMEBQUBAAAAAAAAAAACAwMDAAAAAAAAAAABAQEAAAAAAAAAAAAA/wAAAAAAAAAAfwAAAAAAAACMAAAAAAAArgAAAAAArwAAAAC7AAAAwQAAzADMEOHg39/e3dzc1dDP0M/OzczLiKeGhYWJjo2Mi4qJiIiHhodYNTQ4NzY1NDMyMTAvLoQRAAAAAAAAAAAlsc++ht3AwMbL0dHR0tLT04bixcXLy9HR0dLS04XixcXLy9HR0dLShOLFxcvR0dHR0oTixcXL0dHR0YPixcXL0dHRg+LFy9HR0YLixcvR0YLixcvRgeLFy4HoxYHi+RD/1tfi4+jp7u7u7u7u0DeXzP/X4uPo7u7u7u7u7u7VOJf/4ujo7u7u7u7u7u7u1jj/6O7u7u7u7u7u7u7v1vnu7u7u7u7u7u7u7+/57u7u7u7u7u7u7+/57u7u7u7u7u7v7/nu7u7u7u7u7+/57u7u7u7u7+/57u7u7u7v7/nu7u7u9O/59PT09PT59PT09Pn09PT59PT69Po="},{"sig":2474902149,"v":1248,"t":2064,"d":"EBf1//n03AAAAAAAAAAAAAAA9v//+fTiXQAAAAAAAAAAAP////n06OIAAAAAAAAAAP/////07tAAAAAAAAAA//////n03AAAAAAAAP/////59OIiAAAAAP/////59OC6AAAA///////kFgAAAP/////qF/qnAP///+oaQsrc///qGFHO7v/qFVfT+eoRYNL4DGHR+GXQ+M/39xAAAAAAAAAAAAAAANz0+f/1FwAAAAAAAAAAAAB04vT58RoAAAAAAAAAAAAA8+jz6h0AAAAAAAAAAAAA0O3qHwAAAAAAAAAAAADb5CAAAAAAAAAAAAAAzyEAAAAAAAAAAACdIgAAAAAAAAAAACMAAAAAAAAAACQAAAAAAAAAJQAAAAAAACYAAAAAACcAAAAAJwAAACgAACgAKCkQAAAAAAAAAAAAAADo+f////8AAAAAAAAAAAAA6Pn/////AAAAAAAAAABQ7v//////AAAAAAAAAMvz//////8AAAAAAADo+f//////AAAAAADo+f//////AAAAOef5//////8AAAAA////////AGz5AP//////tJMtAP/////FmKAA////yZbcAP//yJSiAP/Gk6MAxZGpxI/CEP/////56AAAAAAAAAAAAAAA////+egAAAAAAAAAAAAAAP//+e50AAAAAAAAAAAAAP//7uIAAAAAAAAAAAAA//noAAAAAAAAAAAAAP/oAAAAAAAAAAAAAP+FAAAAAAAAAAAA+QAAAAAAAAAAAPkAAAAAAAAAAPkAAAAAAAAA+QAAAAAAAPkAAAAAAPkAAAAA+QAAAPkAAPkA+QIA//QA/wACAP/0//r/EAILBgUEAwIB/zVETE9MTVE/a3F1d3l6e3t8e3t6d3Nvam1zdnl7fX5+fn5+fHp2cG1zdnl7fX5+fn5+fHp2bXN2eXt9fn5+fn58em1zdnl7fX5+fn5+fG1zdnl7fX5+fn5+bXN2eXt9fn5+fm1zdnl7fX5+fm1zdnl7fX5+bXN2eXt9fmhscHN1d0FGSkxOMjY5OgsMDVxgLRAtYA06Tnd+fn5+fnx6dnBqPzBlDjxPeH5+fn58enZwa2UyaA49UHh+fn58enZwa2Uzag8+UHh+fnx6dnBrZTNsET5Pd358enZwa2UzbRE+T3d8enZwa2U0bRI+T3Z6dnBrZTVtET9PdHZwa2U2bRA+TnBwa2U3bRA9SmtrZTVsDzpGZWU0aw83QmAzZw40PjBiDDAuXAoqVicCBw4EAgjGAsYIBLAAxxDs7Ozr6+rq6ejn5eTj4d/e3J2dnZ2cm5qZmJeVlJKQjosXFxcXFxcXFhYWFRO51tcAAAAAAAAAAAAAAAAAAP///////////////////////////////////////////////////////////////////////////////////////////////////////////////////////wAQAP///////////////wDXi9wA////////////////ANiJAP///////////////wDaAP///////////////wAA////////////////AP//////////////AP////////////8A////////////////////////nP////////+u////////0f//////1//////o////7v//7v/v"},{"sig":670823621,"v":91,"t":80,"d":"BP//////+fX1+ePW2KeFLgQuhdj5/wOF5v92qPpG9O4B////Af///wH///8B////BPLc1cKkpX8AAJYGDAAC/wT/AgwApP8GEQD/CBX7CvsB////A//////5+//3+/AB////Af///w=="},{"sig":315111785,"v":320,"t":412,"d":"B9f2////////2ff//////+L6/////+T7////5Pv//+T6/+L64QX/////+tf/////+/////////////8H+f/////x0Iv/////671d///65K4+//jema332pC714vAhsXJBYvh////+e////8A////AP//AP8AAAWdnZyamZrz8/Pz8//////////09IsFi/T///OaAPT///MA9P//APT/APoAA3sICQh7ExV7FNED0RQVCKIXEpwVnAfp6ePd19fX1//////////////////////////////////5+NcH1/j//////9fU+P//////0vf/////0Pf///9M9v//Hfb/IfUlBx8ai5GYnqSqJx4ejZOaoS0mHpiPljItJB3vOTUuKC0qJiAeIAcgHiYo75ahqhodIx+RnacXFx8mmKQVFRiLnxETEpEQDg0LDA8="},{"sig":2503177100,"v":56,"t":34,"d":"Af///wH///8B////Af///wH///8B////AyYoJoEmKigWHO0D7Rwoge0ZgfCG8AL/////+wACAPv/AP/DAf///wH///8="},{"sig":1206333367,"v":534,"t":503,"d":"BOrWHTxc+uzdGf/68f///wT///EZXP//2Tr/+hD/9/8EXH2Yrrs6Xn6ZEC5I9/L/BP/ySJm7/+phrP/fc/rU9QS7wb6ij6y7xMVzgIrUx/UE9ceKxY/uuo/A56iP3ZjVBI95cImuwMTFxo+SlJiV1QTVlZTGrtGRmMzPk5vUmNYErsbX4ufM1dzhm6KnmKTWBNakp+Hn3rGn4Oi8ovDJ9QTn5dvLteDZzLiim4/J0fUE9dGPuLX52Hyc+9tj/+n/BLWdgGA9nIJjQmNONOnq/wT/6jRCPf/wFR3/9bX/8v8EPSNdkLQdbmSetaGn8vv/BP/7p560//m4rv/3zv/4/wS0x9/q767J4fDO4Oz4+P8E//js8O////X4///7////BO/o4M2o+Pj6+Pv//////wT////4qP////n///////8EqFtkYlz59fX0////////BP////Rc////8////////wRcotLl8fP5+fr///////8E////+vH/////////////BPH3+////////////////wH///8E///7+ur////7////////BP////vq////+v///////wJ9PWBmSYECgUlgimyEAoRsYF1zAAIAc2AAaCwCLGhgi2SvAq9kYLd4tgK2eGClb4gCiG9gklB1AnVQYIcsjQKNLGByPlkCWT5gbkdrAmtHYEoyjgKOMmCdkacCp5Fglz19Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8="},{"sig":4214336277,"v":144,"t":144,"d":"BL69vr6+jYiKihxpdCNwEwQTcHSKvmR6dIprenRremoExMXI2/qTk5Oob2EnfGtxBHFrJ6j6YSsD+TAI+ADw8gT05shMfvTnzUf16c726vgE+OrOR37t0UJ61zpyo25jBPr16sdE+fPjuvjz3fjx9wT38d26RPHaqlDY11UqWV0C8cB27gDyAvIAdqEALQKGfbJZPVMCUz2yP2Vf"},{"sig":2855042141,"v":2656,"t":4302,"d":"EPbQi7L2/////////////+Ue/+yps/X/////////////8//xsbL1///////////////ytbD0//////////////O4rvT////////////0vK31///////////2v6v1//////////e/p/T////////3uofo///////0qwzJ+v////GmE8n6//vxpBXJ+v/woxTJ/++kEf/upv/r/w0e8P//////////7FTD9iPu///////////tQ6gm7f//////////7TMo7P//////////7inr//////////8p6v////////8q6f///////yro//////8q5/////8p5v///yjl//8m5P8k4iEQ/////////////////+VKpcb////////////////qYrjT///////////////pbL/Z/////////////+Rxw93////////////hdsbg//////////vbe8ni////////+9iAzOX///////vWg8/n//////vXg8/n////+9mBzeb///vcfsvl///fe8nj/+B3x+HiccPeZbvYsM/EDcaNpvv/////////////dqH7/////////////4H6//////////////j//////////////////////////////////////////////////////////////////////////////////////w3f39/f3d3d3dzc3Nvb2jg4NzY1Ly8pIx0dHBwCAgICAQEBAQEBAILb2djW1dDKycjGxv/////////////////////////////////////////////////////////////////////n6RcNFun//////////8KkF9kV6P//////////w0oWFOj//////////8REFOf//////////8IU5v//////////FOb/////////bOX///////+p5f//////deT/////fOT///9+4///geP/g+KEDbS0tLO0sLKxsbGxsa+wxcXFxcXFxcXFxcXFxV5eXl1dXFtaWFdVU6qxr66qqaioqaqu+vr6+vr6+vr6+v///////////////////////////////////////////////////////+7uiQ2J7v/////////6rlPFsInu//////////qrUMWO8//////////6sVCU8//////////6spTz//////////qf8/////////+28////////8Lz///////N9//////O9////9X3///g9//h+OYNwMHBwcLCwsLCwsLCwsEPDw8QEBgcIiInJycszUyFCgsWFxgZGiAm0NPV1tfZ293h4uP////////////////////////////////////////////////////////////////////////6Dfr////////////iGyzB+v///////////+EhLPr////////////hJ/r////////////h+/////////////v///////////v/////////+/////////v///////v/////+////////////wMH3eLpDgplFxEdAx4TQ+QaDdoTCQwD/////////wAAAAMAAP//APn/0f/5Af///wH///8QERESEhEREREQDw8ODg4ODQ3n5ubm5eDf39/e3t7Z08jH9PT09O7u7u7u7u7u6OLX9PT09O7u7u7u7u7u6OL09PTu7u7u7u7u7u7j9PTu7u7u7u7u7u7o7+/u7u7u7u7u7unv7+7u7u7u7u7u7+/u7u7u7u7u7+/u7u7u7u7v7+7u7u7u7+/u7u7u2tra2toPDw8PdHNyzs/4EO62YAzE09LS0dHR0dHLxNME77ZhDMTS0tHR0dHRy8Xnge+2YgzD0tHR0dHRy8Xige+2Ywu+0dHR0cvLxeKB77djC73R0dHLxcXigu+3ZAq90cvLxcXigu63ZQq9y8vFxeKD7rdlCbfLxcXig/O3ZgmxxcXihPmyZQixxeKE+bNmB7DihfmuYQbNhvmuYiiG+a6FhPrNh/qI+hAAAAAAAAAAAP96hqOpsMfX2AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAQEBAQAAAAECAwMDAwIAAQMEBQUFBQEDBQcHBwcDBQcJCQkBAwUHBwAAAAAFBwgGCOUQ5QgIAAcJBwUCAAAAAAAAANjlCgoABwkGBAIAAAAAAAAA4AwLAAcIBgQBAAAAAAAA4A0LAAcIBQMAAAAAAADbDgsABwcFAgAAAAAA2g4LAAcHBAEAAAAA3g4LAAYGAwAAAADeDQoABQUBAAAA3Q0KAAQDAAAA3Q0JAAMCAADYDAgAAgAA1wsHAAAA2wkFAADaCAQA2QYB4gPhEPn5+fr/////////////////4tzi4+Po8/P09PT09PT09N3c3ePj6O7z9PT09PT09N3c3ePj6Ojz9PT09PT03dzd3ePj6O709PT09N3c3d3j4+jp7vT09OLX3d3j4+Tp7vT03dfd3ePj5Onp7t3X3d3j4+Tl6d3X3d3j4+Tl3dfd3d7j5N3X3d3e493W3N3dAAAAAExBRZ6V2hDgnDYAwMHCzs7S2OPj4+Tk9NuENQDBwsjOz9Pj4+Pk5OnagzQAwcPOz9Pj4+Pk5OTZgzQAws7P09nj4+Tk5NmCNADNz9PZ4+Pk5OTYhzMAzdDZ4+Pk5OTXhjQAztTe4+Tk5NKONCzO2ePk5OTRjTSsz+Pk5OTVjDXG2uTk5NSMNLve5OTTizS73+TSiju939KSOr7RljnQldAM2NfW1tDQz8/O0tLS0sXE1qAAAAAAAAAAAsXE1bUSExUYGh4gxcTVvhscHiEkJ8TE1b8cHSAiJsXE1b8cHiAjxsXWwB0fIcbF1sAdH8bF1sAdxsXWwMbF1sPDtwzP19bdrBUVFRYVDQDdzdXdrBUVFhYXFw4Ay9usFRUWFxcYGA7FrBUVFhcYGBoawxQVFhcYGhocvRQWFxgaGxyqFRcYGhsdqRYYGhsdqBcaGx2nGRsdphodpRykDJmIg3hydnVqbWx5fYUaGhwfHiAgICAgHx5MVFhdXWBfX1xbW2RrcXV4eHh3d3VnbnN4enp6enpobnR4ent7e2lwdnt9fn5qcXd7fX5qcXd7fWpxd3tqcXZkalAMUGp2e31+fnt6dVsehTdve31+fn57eHNXHjxzfX5+fn15d3FUP3Z+fn59fHdzbEB2fn59fHl0b0B3fn18enZvQHZ9fHp3ckB2fHp3cj90enZyPXJ2cjxvcjtrVgy1tbS0tLOzsq2tra2tDQsIBgUDAQAAlLCkKSgmJCEfHhwZrrc5NzQxLywqJyO4Ozk2MzAtKygkOzk2MzAuLCg8Ojg1Mi8sPTs4NTIvPTs4NTI9Ozg1PTs4OTZgDIEfIR8eHBsZsMa6s7mIHR8eHBsasci9u7iIGx4cGxqxyb++vIkaHBsascrAwMCKGBsascnBwcKLFxqxx8DCw5cWscS+wsSdrsK8v8Sdvbm9wae0ur6qtburt6w="},{"sig":2544764133,"v":1248,"t":2064,"d":"EAAAAAAAAAAAAAAA6Pn///YYAAAAAAAAAAAAAOj5////9gAAAAAAAAAAUO7//////wAAAAAAAADL8///////AAAAAAAA6Pn//////wAAAAAA5/n//////wAAADnY+P//////AAANFOv//////wCl+hjr/////+HMPxfu////+NFMFe7///jSVRHu//jRWg7u99BcCPfPYPfO9hAY9v//+egAAAAAAAAAAAAAABvx//noAAAAAAAAAAAAAAAd8PnudAAAAAAAAAAAAAAf7u7iAAAAAAAAAAAAACDm6AAAAAAAAAAAAAAh1QAAAAAAAAAAAAAihQAAAAAAAAAAACIAAAAAAAAAAAAiAAAAAAAAAAAjAAAAAAAAACMAAAAAAAAjAAAAAAAkAAAAACQAAAAkAAAlACUQ////+fTcAAAAAAAAAAAAAAD////59OJdAAAAAAAAAAAA////+fTo4gAAAAAAAAAA//////Tu0AAAAAAAAAD/////+fTcAAAAAAAA//////n04iIAAAAA//////n06LoAAAD///////QAAAAA//////8A+WwA/////wAsjq////8ApZK///8A0JbJ/wCdlcgAopPHo5LFkMTCEAAAAAAAAAAAAAAA3PT5////AAAAAAAAAAAAAHTi9Pn//wAAAAAAAAAAAADz6PT5/wAAAAAAAAAAAADQ7vn/AAAAAAAAAAAAANz0/wAAAAAAAAAAAADi+gAAAAAAAAAAAJ35AAAAAAAAAAAA+QAAAAAAAAAA+QAAAAAAAAD5AAAAAAAA+QAAAAAA+QAAAAD5AAAA+QAA+QD5+RAnKi4wMzQ1NzY1NDMzMzIwLVZcYmdrbG1tbW1tbGpoZWALDA4ODg8PEBAQEA8PDg0wMzc6Oz09Pj4/Pz08Oz1CRkpNT09PT1BQT05gZWtwdHZ3d3h4eHdla3B2enx+fn5+fmVrcHZ6fH5+fn5la3B2enx+fn5la3B2enx+fmVrcHZ6fH5la3B2enxla3B2emVrcHZla3BiaAIQAmhwdnp8fn5+fn53TjsNYC0JbnZ6fH5+fn5+fXVMOQtcBHN6fH5+fn5+fXtzSjQKBXl8fn5+fn59e3lwRjEFe35+fn5+fXt5dmxBBX1+fn5+fXt5dnNoBX1+fn59e3l2c20DfX5+fXt5dnNt/3x+fXt5dnNtOXt9e3l2c208ent5dnNtS3h5dnNtTXZ2c21Pc3NtVW9tWWpJAgD//wD/AAIA////+voQAAAAAAAAAAD/nLTR1+ju9PT///////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////8AAAAAFhYWnZ3sEOydFgD////////////////07J0VAP///////////////+ucFAD//////////////+ucEwD/////////////6psRAP///////////+qaEAD//////////+mZDgD/////////6JcMAP///////+eWCgD//////+aUCQD/////5ZOmAP///+OR1gD//+KP3AD/4I3cAN+L3d2J2wLPsMAACAQCBAjADgIH"},{"sig":938418901,"v":98,"t":88,"d":"Af///wH///8E////////+fb2+ufX9a/uBO6v1/b/Ro3Y+XaN4wOtLgH///8B////BKm809/mAAAAehcUEAwL+wT7CxB65vsICKT7BYX7AfsD////////////8wPz////9f//9//4Af///wH///8="},{"sig":2390204321,"v":320,"t":412,"d":"B4jQ8//////5Yb3r/////0Ws5Pr//6yf3vn/s5ba+LmO17+JxQX5////44gA////7gD///8A//8A+QAH////////99D///////jY//////nd////+uD///nj//nj+eLhBdD6//////v//////////////////wWjoqKenJv29fX19f/////////v7wAFAO////WbAO////QA9P//APT/APWRAwkJB4EUFhEVF6IDohcRgZwTgZyB0Qfd19zX19zo6P/////////////////////////////////39yQHJPf//////+gg+P//////G/j/////S/n////M+f//2Pn/2/rhB62nopyXkhMXqqSemZQZF6ehm5eOFqOdmfIWlI8nGA0QFAcNEQcRDRQYFhYXFxIPGx0eHR4QER4kJioTFiEtLhIYJjMSGi4TGxY="},{"sig":1214275080,"v":56,"t":34,"d":"Af///wH///8B////Af///wH///8B////A4kmKCaJJiqSFvMD8xYqJu0cKegZ8AL////6+MgCyPj/APoAAf///wH///8="},{"sig":1603938039,"v":534,"t":503,"d":"BOr6+v//+vv///v//////wH///8E///79/H/////////////BP/////x/////////////wTx5dKcWf/7+/n///////8E////+Vn////1////////BFliZF6i9fbz8////////wT////zov////f///////8EotLf6u33+fj7////////BP////vt////9///+v///wTt69zLsvfw4dP69+7///8E///u07L/++Gw//vQ//f/BLKWaRo2sJtwbNC9rff5/wT/+a1sNv/4qBX/+bD/8v8ENl1+m7MVOl19sA8s8vH/BP/xLH2z//FJm//qYv/k/wSzy9vk6Ju2yddieYvk3/8E/9+L1+j/2Jne+9Gh+Mb0BOji3Mes3uDe1qGlpsa89AT0vKbWrO2xo8zmpJvdldQErJJ3dobMycbDm5iVlZPUBNSTlcOG0ZGTwM+Wj9Sc1gSGpbm/vMDFxLuPkI2cqdYE1qmNu7zeuYOu6MZ08dL1BLyvmn5erpyDY3RkT9Lj9QT1409jXvnoMz7/8xT/+P8EXkMlzOo+I9zrFNrn+Pn/BP/55+vq///6+v//+////wJ7PmGTl6QCpJdhnC+MAowvYUpCaQJpQmFsO1kCWTthciyMAowsYYNRcQJxUWGScogCiHJhpnq4Arh6YbllsAKwZWGLaCwCLGhhAHQAAgB0YV5shQKFbGGMSoMCg0phZj57Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8="},{"sig":2992759453,"v":144,"t":144,"d":"BPndx8LC9qqOi+wFK+4I9gT2CCuLwgArYYsubHVdfWwEwMC9vcCSkZGRbm5uenpvBG96bpHAb3pkkm9xG2ckFAR6Rsrl9XVCzOdvPdFpN10EXTfR5/Wj1+n12+328Pb3BEjI5PX6U6ng8lmj313WYQRh1t/y+jDa8fnX8Pnv+PgCesHxAAArAisA8aHt8AK0foVmP2ACYD+FQlhS"}],"stats":{"ray_samples":48,"radius":0.94,"source_meshes":17,"source_tris":1072,"vertices":14181,"tris":17923,"occluded_vertices":7435,"min_visibility":0.0}};
const VESPER_AO_MOBILE={"v":1,"meshes":[{"sig":3740287408,"v":1381,"t":1022,"d":"AqDP/6HSoAL7uKD/0v8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////AqC4+6C1oALAa6DytfsC+///8v/AAv/ywP///wH///8B////Af///wH///8B////Af///wH///8B////AqBrwKNvowJ6rqNQb8ACwPL/UBB6Auk+evoQ/wP/////////9vfpA+3r6en5+Pf///8D//////////n47QPv6uzt+fj4////A//////////5/+8D////7////////wH///8B////AqOueqKwogKhxaKasHoCej7pmmGhAm9oob5h6QPp6evtwcrMSkxvA3R4eW9HS0zNzO0D7ezq783LykcWdAMIMCt0iBoWysrvA+/////K//+I9QgD///sCP//9f///wH///8B////AqLFoaTFpAJ/sKSdxaECoWhvnWZ/AsFEf15mbwNveXh0b3p7f4DBA8HDwcGCg4B0e3QDdCswCHQsMYITwQMVGRLBGhsTBjEIAwjs//8G7/8a8BUD///1Ff//8P///wH///8B////AqSwf6evqALgdKhZr38Cf0TBWSPgAh9k4N0jwQPBwcPB2d3kzuMfA/8AFR/45+Pl5MEDwRIZFeW8t/jt/wP4+Pj/5unturcVAxX1//+6+P/m//gB//j/Af///wH///8CqHTgq3GsAuq2rNhx4ALgZB/YeOoCnq7qR3gfAx8VAP8nIgBmX54D//Ghnv/aX/8A/wH/+P8B///4Afj//wP04vn///n6////Av//////9AL///T///8CrLbqrLarAv/gq/e26gLqrp733f8C9/f/3N2eA56h8f/M1Pvo7PcD///59///7P/7/wH///8DAf///wD///n//wP/+eL0+QMPABwBAyU7LAETKRwAD/QC9P//B+klAv8AJf/p/wKr4P+r5KsC/++r/+T/Af/3/wH///cB9///Af///wP///8B////////AyD7//8h//8W/wEDASw7JRZGVCFRIANGXk8gRl9RO1QlAiUA/0IWRgL/GUb/Fv8Cq+//qu+rAv/kq//v/wH///8B9///Af//9wH/9/8D///7IP//+v///wME////GPr/IvogAyBPXkYiUV8YRQQDKD4vBDxURUdfRgJGGf9DEygC/wAo/xP/Aqvk/6njqQLxu6n24/8C//j39uTxAqGv8dzk9wP3+f//6Oz/zNWhA//0pKH/+dX///8D////BP///////wP7////+f//AP8EAwQvPigAHiv5A/sD9OL0+wARAxcrKAIoAP8M6vQC///0/+r/Aqm78am3qQLrcanUt/EC8a+h1H/rAiBv605/oQOhpPT/aWjpKykgA/8AGSD/+Sn/6f8B////A/b5+/////////sD+/Ti9P/6+f//9gP////2//v/+vn0AvT//////wH///8CqXHrp3WmAn6wplV16wLrbyBVFX4CwUN+3RUgAyAZAP/R1+je3sEDx8nFwefj3vfo/wP/+/n29+jn58THAxUXD8e/v8Tq5/YD9v///+r//7/6FQP///YV///6////Af///wH///8CprB+pbKlAqHGpZyyfgJ+Q8GcY6ECcWihWWPBA8HFyceKj5JteHEDdnx8cXZ5eImSxwPHDxcViRQcdip2AwgxLHYFLSoZHBUDFfb//xnu/wXtCAP//+8I///t////Af///wH///8CpcahpMWiAnuuopvFoQKhaHGbZHsC5kB7tGRxA3F8fHZQV1W5vuYD7ero5sjDvkxVdgN2LDEITBkfyMbtA/Dr7O3PxcaHHwgDCO///4fz/8/48AP////w///4////Af///wH///8Coq57oKyfArpvn1SsewJ7QOZUHroC/+u69x7mA+bo6u3z9/j///8D//////////n47QPt7Ovw+fj4////A//////////5+PAD8P////n//////wH///8B////Af///wKfb7qfbaAC+rSg6G26Arrr/+j/+gH///8B////Af///wH///8B////Af///wH///8B////Af///wKgtPqgtaAC/8+g/7X6Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///w=="},{"sig":3459359146,"v":432,"t":144,"d":"Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////"},{"sig":2354698092,"v":1380,"t":460,"d":"Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B//b/Af/2+gH///8B///2Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af/3/wH/9/8B++7/Af/u9wH6A/sB+wPuAfYE+gH6BAMB/wD2AfYABAH/9P8B//QAAf///wH///QB////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH36P8B/+j6Ae4S9wH3EugBAyzuAe4sEgEEOQMBAzksAQAsBAEELDkB9A0AAQANLAH/6fQB9OkNAf///wH//+kB////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B//n/Af/5+wH///8B//v5Af///wH///8B////Af///wH///8B////Afrt/wH/7foB6A76AfoO7QESO+gB6DsOASxmEgESZjsBOXgsASx4ZgEsZDkBOWR4AQ07LAEsO2QB6Q0NAQ0NOwH/8+kB6fMNAf///wH/+/MB//X7Afv17wH/9f8B//X1Af///wH/+vUB+uz/Af/s+gH76voB+ursAfnt+wH77eoB+/n5Afn57QH79fsB+/X5Afv1+wH79fUB+u/7Afvv9QHtCPoB+gjvAQ407QHtNAgBO2gOAQ5oNAFmnTsBO51oAXi0ZgFmtJ0BZJt4AXibtAE7aGQBZGibAQ0wOwE7MGgB8wQNAQ0EMAH77/MB8+8EAfXp7wHv6QAB9e31AfXt6QH61/UB9dftAey6+gH6utcB6nHsAexxugHts+oB6rNxAfnM7QHtzLMB9e75AfnuzAH13vUB9d7uAe8G9QH1Bt4BCCXvAe8lBgE0VAgBCFQlAWiONAE0jlQBncVoAWjFjgG03p0Bnd7FAZvEtAG0xN4BaIybAZuMxAEwU2gBaFOMAQQhMAEwIVMB7wAEAQQAIQ=="},{"sig":92712469,"v":1364,"t":2018,"d":"Cx32/////////5209v//////////ndr/////////+5ff////////+5fi///////6j+X/////+nzn////7ALj///rCt7/6wvd+wna/9b//wn2m9////////8dduH///////sh4f//////+yP///////ol//////on////+Sn///kr//gq+CglC8aB3////////////9ed4///////////3aTb/////////+Gq1////////+Sw1f//////57PU/////+ey1f///+Wv1v//4qvY/96k4tSUxAn/////////+V/G//////////dF//////////f/////////////////////////////////////Ah8ZERwVCAIJEhDjo+gCAP/0////Av//9P///wH///8B////CRoZFxVIlm9zd335+fn4+Pj39/f////////////////////////////////////////Ky8wbGN4J3xrM///////3ft4Zy///////990Xyf//////3RbD/////9wVwf///9kUt///1xSw/9UTrNSq0wmCgo2TqsHN2d/h+vr6+vr6+v//////////////////////////////////////////jY+Olpe2CbaXjv///////+G1mIv///////+ymJH//////7KXi/////+zlYz///+zk47//7OQlP+xjZazibMJ/////////////////////////////////////////////////////////////////7/CwawAwgnCBMb/////////wQTI////////wQXT///////ABdX/////vwbX////vwfa//+/C9z/vwvdvgy+CM/Mx7y1p6OdlNXS2jYaHB8h1dLaNxsdH9XS2jcbHdXS2jcb1dHZNtPQ2NTR4wjQvrgmLDA1OHPQoyUrMDU5PM8PKS81OT3TEy0zOT3TFTE3PNMWNjvTGTnSG9IIVjs9P0BAPjpQcXd7fH18eXNyeHx+fn57cnh8fn5+cnh8fX5vdXh6bHN1OTyTCJM8dXp+fntzUIM+d3p9e3Rpcj54ent0amxAeHh0anRAdXFpbjxuZ3E4ZHk1iwiIiYmKi5imra8dGhgWFTLDvR0bGBYVMsgdGxgWFTIdGhgWFRwZFxUaFxUCA7sItREnJCEewK+etA0jIB7As6+0Ch4dwLazrwcbv7i2rwW+trivqbS2tK60tK60C/P09PTu9O/09PX1+qaim5uamZOTkpKZDAsKCQgHBQQCAd3c1MnIx8G6uOTk49nTz87C5OTj49PPzuTk4+PTz+Tk4+PY5OTj4+Tk4+PiEwsY8vT09O7l5NUGqPoX8vT09Onk49QGsRby9PTp5OPdzhEW8/Tu5OPd3NUV8+7o493c3RXz6OPd3N0U7uPi3N0T4+Lc3RPi3N0S3N0R4REL6+Dg39re3djX2t7cBAgKCw0ODw8PDQoAAAAAAAAAAAAAAAIEBggICQkJAAABBAUGBwcAAAABAgMEAAAAAAABAAAAAAAAAAAAAAAAAAAACwAAAAAAAQQHCQAK3AAAAAAAAgUHCAAHAAAAAAACBAcFAAAAAAAAAQQEAwAAAAAAAAECAAAAAAAAAHkAAAAAAJIAAAAArwAAAMAAAMwAzAvh4N/e3dzQz8/OzcuIamRpa2loZ2VkY4MAAAAAAABC37yGxcXL0dHS0tOFy8XL0dHS0oTLxdHR0dKDy8XR0dGDy8XR0YLLxdGBy8uBy/kL/9fi4+nu7u7uznHM/+Lo7u7u7u7u1XL/6O7u7u7u7u7V+e7u7u7u7u7v+e7u7u7u7u/57u7u7u7v+e7u7u7v+fTu9PT59PT0+fT0+fT6"},{"sig":2474902149,"v":540,"t":804,"d":"Chf/9OIAAAAAAAAA///57gAAAAAAAP//+fSpAAAAAP////TQAAAA////8ggAAP//+w2FAP/7EJju+w2d+Qmd+Jv39woAAAAAAAAA4vT/FwAAAAAAAADo9xz/AAAAAACd8R8AAAAAAADYIQAAAAAAACMAAAAAACQAAAAAJgAAACcAACgAKCkKAAAAAAAAAOj///8AAAAAAADu////AAAAAAD5////AAAA7vn///8AAAD/////AFEA////v1wA///JWQD/x1YAxVPCCv///+gAAAAAAAAA///uAAAAAAAAAP/5LQAAAAAA///iAAAAAAAA/wAAAAAAAPkAAAAAAPkAAAAA+QAAAPkAAPkA+QEA9AABAPT/CgIGBQMB/0VMTEs/bXV6fX5+fnx2bm11en1+fn58dm11en1+fn58bXV6fX5+fm11en1+fm11en1+Y2lvci80N1xjLQotYzdyfn5+fHZuPzFnOXR+fnx2bmUzaTtzfnx2bmUzazxyfHZuZTRrPHJ2bmU2azptbmU2aDdlZTRkM1wxXSwtVicBBwTGAcYExwrs7Ovq6ejm5OHf3E9PTk1LSkdFQj/FxcXFxcXFxcX//////////////////////////////////////////////wAKAP/////////FP9wA/////////8U7AP/////////LAP////////8A////////////////ov/////R////4///7v/v"},{"sig":670823621,"v":67,"t":47,"d":"A//////07vHCqi4DLqrx/2+z/2D17gH///8B////Af///wH///8D8tbIpKMnBQEJ/wP/CQWk/w8M+xL7Af///wL////4//AB////Af///w=="},{"sig":315111785,"v":166,"t":176,"d":"Bdf6/////9z/////4////+T//+L/4QP////X////////Bfn////hi///+c5P//a+6fS1vK3DyQOL+P/5//8A/wAAA52dmpr//////4sDi///mgD//wD/AAJ7CQh7F9EC0RcIohWcBenj3dfX1///////////////////1wXX/////9fT/////9H///8Z//8f/yUEH5CUoKosHo6ZNSwdKCMgBCAjHZmqGB2PpBIUmwsNDw=="},{"sig":2503177100,"v":42,"t":18,"d":"Af///wH///8B////Af///wH///8B////AiYogSEl7QLtJYHtgfAB//8AAQD/wwH///8B////"},{"sig":1206333367,"v":357,"t":272,"d":"A+rQMlz77Nb/+/8D//vWXP/3LP/x/wNch6i7LFyD8d//A//fg7v/waD7tPUDu8O0j6CyvLSe9QP1nryP7Iy64XrVA49yfa66vL56b9UD1W++rtNqxNNw1gOuyd/nxNDWcH7WA9Z+1ufgjNTunfUD5+LRtdTJs52s9QP1rLO1+rWO/8P/A7WUaz2ObEHD2f8D/9lBPf/hrv/n/wM9GYq0rmOC5+z/A//sgrT/77L/8v8DtM/n77LY7PL1/wP/9ezv//v4////A+/l1Kj4+/////8D////qP///////wOoX2Nc////////A////1z///r///8DXLTg8fr//////wP////x////////A/H5//////////8B////A///+ur///////8D////6v//+////wF9YIEBgWCEAYRgAAEAYCwBLGCvAa9gtgG2YIgBiGB1AXVgjQGNYFkBWWBrAWtgjgGOYKcBp2B9Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8="},{"sig":4214336277,"v":104,"t":88,"d":"A768vb53dncmdxMDE3d3vml7d2t7agPExdP6fHyBfV9xA3FfgfpVH/YB8PID9N2tfvTgovbj+AP446J+56p3t25jA/rz1kT48M347vcD9+7NROzHUsZYXQLxwHbuAPIC8gB2oQAtAoZ9slk9UwJTPbI/ZV8="},{"sig":2855042141,"v":1364,"t":2018,"d":"C/awpPv////////2Hv/aqvv//////////96i+//////////hnvv////////kmPv//////+aH+P/////iBe7////fDe7/+90Q7v/aDP/W/wke////////5Zz2JPv//////+d4J/v//////+gp+v//////Kvr/////Kvn///8p+P//KPj/JfchC////////////+J9xv//////////453X/////////9ql3f///////9Wr4f//////0rDk/////8u05////86y5///06/l/9ir4t2k3pXUxAnGYfj/////////SPj/////////9f//////////////////////////////////////////////Cd/f393d3dzc29oiHhgWFRQUExPQxcPDvLazsv/////////////////////////////////5+RcJFvn//////7AJ2RX5//////+wuBT4//////+xE/j//////0n4/////5P3////e/f//373/4L2hAm0tLOysrGxsbGwlpeYmJeWlJGOl5WUlI+ZlJX///////////////////////////////////+JCYn///////+VjrCJ////////l4qU////////nZn///////+w///////D/////87////V///g/+YJwMHBwsLCwsLCwaEGBgYGBwgJCb7Mzs/Q0tTX////////////////////////////////////+gn6////////1QjB+v///////9UK+v///////9T7////////+///////+//////7////+///////Agff6RILHQIeC+QXiQwC//////8AAgD/////+QH///8B////CxEREhERERAPDg4NDfHw8PDr6urq6t/T9PT07u7u7u7o4vT07u7u7u7u4/Tu7u7u7u7p7+7u7u7u7u/u7u7u7u/u7u7u5+fn5w0NDa2s+AvulgvM0tLR0dHLyATvlwrL0tHR0cXQge+YCcvR0dHFy4HvmAjK0cvFy4LumQfJy8XLg+6ZBsTFy4P5mgW+y4T5lgS9hfmSCYb5loP6iPoLAAAAAAAAboaktdfYAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABAgEBAAEEBAUEAgQHBwcDBQgJAAAABwrlC+UKAAkHBAEAAAAA2OUNAAkHAwAAAAAA4A8ACQYCAAAAANsPAAgFAQAAANoPAAgEAAAA3g4ABgEAAN0NAAQAANgLAAIA2woAANoIANkE4Qv5+fr////////////i3OLj7vP09PT09N3c4uPo8/T09PTd3N3j6O709PTd3N3j5On09N3c3ePk6e7d3N3j5OXd3N3j5N3X3d4AAAB+ddoL4GwAwMLOz9jj4+T022UAws7P0+Pj5OTZZADJz9Pj4+Tk2GQAz9Pj4+Tk12QA0Nnj5OTRaUPR4+Tk1WjO3OTkzmq44eTTabrh0m680XHQCNjX1tDPztLS0sXEqQUHCg0RxcS+Gx4jJ8TDvx0gJMbFwB4hxsXAHsbFwMXEtwjP190yFRUVA93M3DIVFhcXAsUyFRYYGRq3FRYYGhyqFhgbHakYGx2nGh2lHaQImYN4cXVpbHmFNTg8QEA+PjxkbnV4eHd1Z3F4enp6aXR7fX5qdHt+anR7aXNQCFBze35+enU8hTp5fn59eHM5P3x+fnx1bEB9fnx4b0B8fHhyP3t4cj13cjtxVgi1tbS0s7Ktra0bGRYVEw+jqDk2MS0qJbg7NzMvKyY8OTUwLD05NTA9OTU8OGAIgSEfHRs2xre5iB4dGzfIvrmJHBs3ysDAixo3yMLClzbEwMSdwLzCp7e+qrqs"},{"sig":2544764133,"v":540,"t":804,"d":"CgAAAAAAAADo//8YAAAAAAAA7v///wAAAAAA+f///wAAAO75////AAAG/////wCQDf////OcDP//+JwJ//ebBfeZ9goY///oAAAAAAAAABz/7gAAAAAAAAAf+C0AAAAAAP8h3gAAAAAAACIAAAAAAAAiAAAAAAAjAAAAACMAAAAkAAAkACUK///04gAAAAAAAAD///nuAAAAAAAA///59KkAAAAA////9NAAAAD////0AAAA////AE0A//8AW8D/AF7JAFvHWMXCCgAAAAAAAADi9P//AAAAAAAAAOj5//8AAAAAAJ30/wAAAAAAANb6AAAAAAAA+QAAAAAA+QAAAAD5AAAA+QAA+QD5+QonLTE0NjY0MzMxLVZdZGhra2tpZ2MtMjc7PDw6OThcZW1xcnN0cmVudnx+fn5lbnZ8fn5lbnZ8fmVudnxlbnZlbgIKAm52fH5+fnI4Yy0Ddnx+fn59bzRcBXx+fn59emkuBX5+fn16dWMEfn59enVt/359enVtPX16dW1OenVtTHVtVG1JAQD/AAEA//oKAAAAAAD/rtfj9PT/////////////////////////////////////////////////////////////////xcXFT0/sCuxPxf/////////07E7F/////////+tNxf///////+pLxf//////6UrF/////+dIxf///+VFxf//40LF/+E+xd472wHPwAQBBMAH"},{"sig":938418901,"v":70,"t":50,"d":"Af///wH///8D///////z7/W17gPute//YK30b8MuAf///wH///8DqcLU5g8JKxQR+wP7ESvm+wye+wX7Av//////8wLz///2//gB////Af///w=="},{"sig":2390204321,"v":166,"t":176,"d":"BYjj////+VTP+f//3b72/7S39L2yxQP5//iIAP//AP8ABf/////60P////vY////4P//4//i4QPQ////////////A6Oinpv//////wADAP//mwD//wD/kQIJCYEWF6ICoheBnIHRBd3X19fc6P//////////////////JAUk/////+ge/////xf////O///a/+EEraOZlhennZQWn5YZDRERBBERGRYXEBckJxMdLxInFg=="},{"sig":1214275080,"v":42,"t":18,"d":"Af///wH///8B////Af///wH///8B////AoklJokh8wLzISbyJPAB///IAcj/AAH///8B////"},{"sig":1603938039,"v":357,"t":272,"d":"A+r6+//6//////8B////A///+PH///////8D////8f///////wPx4bBZ////////A////1n///////8DWWRgov//+v///wP///qi////////A6LT6O3///////8D////7f//+P///wPt59Oy+O3W////A///1rL/+LH/8v8DspARNrGTcvLt/wP/7XI2/++2/+v/AzZokrO2Ombr5/8D/+dms//Tj//E/wOz0eLoj7DHxLP/A/+zx+j/q9P6nvQD6N/PrNPV0p6R9AP0kdKs7IDF4XDUA6yBcYbFwL1wbNQD1Gy9htNtuNN41gOGpb68uLu0eIjWA9aItLzhnaHusvUDvKqHXqGHYrLB9QP1wWJe+tkw/+r/A145y+owxevq9P8D//Tr6v//+v///wF7YaQBpGGMAYxhaQFpYVkBWWGMAYxhcQFxYYgBiGG4AbhhsAGwYSwBLGEAAQBhhQGFYYMBg2F7Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8="},{"sig":2992759453,"v":104,"t":88,"d":"A/nOwsLyenjwH/YD9h94wgtdeFN9bAPAv7vAe3t7e3tvA297e8Bvd3lsJRQDerbd9XSp4GyvXQNdr+D1x+P16/b3A0jT8vpVyO1bwmEDYcLt+rvs+en4+AJ6wfEAACsCKwDxoe3wArR+hWY/YAJgP4VCWFI="}],"stats":{"ray_samples":48,"radius":0.94,"source_meshes":17,"source_tris":1072,"vertices":8476,"tris":8475,"occluded_vertices":3967,"min_visibility":0.0}};
/* ORION 06B / Local vertex AO baked on the exact procedural craft's triangles. */
const W173={on:true, u:{value:0},ok:false,view:0, stats:null,profile:null};
function v173Signature(m){
 let h=2166136261;
 const feed=n=>{h=Math.imul(h^n,16777619)>>>0;};
 const p=m.geometry.getAttribute('position'), ix=m.geometry.index;
 m.updateMatrix();
 feed(p.count);feed(ix?ix.count:0);
 for(const a of [m.matrix.elements,p.array])for(const x of a)feed(Math.floor(x*10000+.5));
 if(ix)for(const x of ix.array)feed(x);
 return h;
}
function v173Refine(g,def){
 const p=g.getAttribute('position'),normal=g.getAttribute('normal'),uv=g.getAttribute('uv'),ix=g.index;
 const raw=atob(def.d);
 const np=new Float32Array(def.v*3),nn=new Float32Array(np.length),nu=uv?new Float32Array(def.v*2):null;
 const O=new Uint8Array(def.v),I=def.v<65536?new Uint16Array(def.t*3):new Uint32Array(def.t*3);
 let off=0,base=0,it=0;
 const row=(n,j)=>j*(n+1)-j*(j-1)/2;
 const blend=(a,d,c,q,u,v,w)=>a[q]*u+d[q]*v+c[q]*w;
 const read=(a,idx)=>a.array.subarray(idx*a.itemSize,(idx+1)*a.itemSize);
 for(let t=0;t<(ix?ix.count:p.count);t+=3){
  const n=raw.charCodeAt(off++);
  if(!n||n>30)throw Error('Incorrect AO grid');
  const ids=[0,1,2].map(j=>ix?ix.getX(t+j):t+j);
  const [a,b,c]=ids.map(i=>read(p,i)),[na,nb,nc]=ids.map(i=>read(normal,i));
  const ta=uv?ids.map(i=>read(uv,i)):null;
  let v=base;
  for(let j=0;j<=n;j++)for(let k=0;k<=n-j;k++){
   const y=j/n,z=k/n,x=1-y-z;
   for(let q=0;q<3;q++){np[v*3+q]=blend(a,b,c,q,x,y,z);nn[v*3+q]=blend(na,nb,nc,q,x,y,z);}
   if(nu)for(let q=0;q<2;q++)nu[v*2+q]=blend(...ta,q,x,y,z);
   O[v++]=raw.charCodeAt(off++);
   if(j<n&&k<n-j){
    const r0=base+row(n,j)+k,r1=base+row(n,j+1)+k;
    I[it++]=r0;I[it++]=r1;I[it++]=r0+1;
    if(k+1<n-j){I[it++]=r1;I[it++]=r1+1;I[it++]=r0+1;}
   }
  }
  base=v;
 }
 if(off!==raw.length||base!==def.v||it!==I.length)throw Error('AO topology mismatch');
 const mesh=new T.BufferGeometry();
 mesh.setIndex(new T.BufferAttribute(I,1));mesh.setAttribute('position',new T.BufferAttribute(np,3));
 mesh.setAttribute('normal',new T.BufferAttribute(nn,3));mesh.setAttribute('a173',new T.BufferAttribute(O,1,true));
 if(nu)mesh.setAttribute('uv',new T.BufferAttribute(nu,2));
 mesh.computeBoundingSphere();return mesh;
}
function v173Apply(){
 W173.u.value=W173.ok&&V171.on&&W173.on?.98:0;
 const label=W173.on&&W173.ok?'AO nave: sí':'AO nave: no';
 for(const id of ['ao173toggle','ao173quick']){
  const e=v176El(id);if(e){e.textContent=label;e.setAttribute('aria-pressed',String(W173.on&&W173.ok));e.disabled=!W173.ok;}
 }
 document.body.dataset.ao173=W173.u.value?'on':'off';
}
function v173Setup(){
 const meshes=S.ship.children.filter(m=>m.isMesh&&m.children.some(o=>o.isMesh&&o.material.isShaderMaterial));
 const coarse=matchMedia('(pointer:coarse)').matches;
 const bake=coarse?VESPER_AO_MOBILE:VESPER_AO_DATA;
 W173.stats=bake.stats;W173.profile=coarse?'mobile':'desktop';
 W173.ok=false;
 if(meshes.length!==bake.meshes.length||meshes.some((m,i)=>v173Signature(m)!==bake.meshes[i].sig)){v173Apply();return;}
 try{
  const fresh=meshes.map((m,i)=>v173Refine(m.geometry,bake.meshes[i]));
  meshes.forEach((m,i)=>{m.geometry=fresh[i];});
  for(const {alt} of V171.world.ship.values()){
   const hook=alt.onBeforeCompile, sig=alt.customProgramCacheKey();
   alt.onBeforeCompile=function(sh,renderer){
    hook.call(this,sh,renderer);
    sh.uniforms.u173=W173.u;
    sh.vertexShader='attribute float a173; varying float v173AO;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nv173AO=a173;');
    sh.fragmentShader='uniform float u173; varying float v173AO;\n'+sh.fragmentShader.replace('#include <aomap_fragment>',`
     #include <aomap_fragment>
     float localAO=mix(1.,pow(clamp(v173AO,0.,1.),1.10),u173);
     reflectedLight.indirectDiffuse*=localAO;
     reflectedLight.indirectSpecular*=mix(1.,localAO,.88);
    `).replace('(warm+cold+vec3(.025,.055,.07)*side)*diffuseColor.rgb','(warm+cold+vec3(.025,.055,.07)*side)*diffuseColor.rgb*localAO');
   };
   alt.customProgramCacheKey=()=>sig+'|ORION-AO-173-v1';
  }
  W173.ok=true;
 }catch(error){console.warn('AO de nave no disponible',error);}
 v173Apply();
}
function v173Buttons(){
 for(const id of ['ao173toggle','ao173quick'])v176El(id).onclick=()=>{W173.on=!W173.on;v173Apply();};
 v176El('ao173view').onclick=()=>{
  W173.view=1-W173.view;
  v176El('ao173view').textContent=W173.view?'Vista: superior':'Vista: tres cuartos';
 };
 v176El('ao173fly').onclick=()=>{
  if(!F.inspect173||!S)return;
  F.inspect173=false;S.s=W172.start;S.ox=S.tox=0;S.oy=S.toy=0;F.camI=0;F.camRoll=0;F.paused=false;
  document.body.classList.remove('review173');
 };
 v176El('ao173menu').onclick=()=>{if(F.inspect173)end(false,true);};
}

/* V174 / ORION: Pass only for the rehearsal of the waterfall exit. World units in rail space. */
const A174={near:4425,far:4990};
const m174=(color,roughness,metalness=0,env=null,envMapIntensity=.28)=>new T.MeshStandardMaterial({color:new T.Color(color).convertSRGBToLinear(),roughness,metalness,envMap:env,envMapIntensity});
function v174Ship(){
 const env=W.env, ship=new T.Group(); ship.name='ORION 06B / célula de vuelo';
 const bone=m174(0xd2c7af,.66,.08,env,.20), pale=m174(0xeddfc7,.61,.09,env,.20);
 const red=m174(0xa32c31,.44,.2,env,.28), oxide=m174(0x53242e,.60,.24,env,.35);
 const heat=m174(0x474753,.51,.43,env,.62), metal=m174(0x6a7487,.42,.49,env,.55), dark=m174(0x161b29,.78,.26,env,.35);
 const copper=m174(0x84684b,.41,.42,env,.61), glass=m174(0x245068,.21,.45,env,.69);
 const aqua=new T.MeshBasicMaterial({color:new T.Color(.36,1.43,2.38)});
 const bins=new Map();
 function append(g,m,x=0,y=0,z=0,rot=null){
  if(g.index){const a=g;g=g.toNonIndexed();a.dispose();}
  if(rot)g.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(...rot)));
  g.translate(x,y,z);
  if(!bins.has(m))bins.set(m,[]);
  bins.get(m).push(g);
 }
 function plate(pts,th,y,m,b=.032){
  const shape=new T.Shape();shape.moveTo(...pts[0]);for(const p of pts.slice(1))shape.lineTo(...p);shape.closePath();
  const g=new T.ExtrudeGeometry(shape,{depth:th,bevelEnabled:b>0,bevelThickness:b,bevelSize:b,bevelSegments:1,curveSegments:2});
  g.rotateX(Math.PI/2);append(g,m,0,y,0);
 }
 function section(rows,m){
  const sides=[[-.54,-1],[.54,-1],[.95,-.57],[1,.27],[.63,1],[-.63,1],[-1,.27],[-.95,-.57]],p=[],i=[];
  for(const [z,r,h,y] of rows)for(const [x,v] of sides)p.push(x*r,y+v*h,z);
  const N=8;
  for(let n=0;n<rows.length-1;n++)for(let j=0;j<N;j++){const a=n*N+j,b=n*N+(j+1)%N;i.push(a,b,a+N,b,b+N,a+N);}
  for(let j=1;j<N-1;j++){const z=(rows.length-1)*N;i.push(0,j+1,j,z,z+j,z+j+1);}
  let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(i);g=g.toNonIndexed();g.computeVertexNormals();append(g,m);
 }
 section([[-4.82,.65,.29,-.028],[-3.73,1.16,.47,0],[-1.95,1.22,.55,.04],[.70,.96,.58,.05],[2.65,.71,.46,.05],[3.57,.51,.32,.01],[4.62,.24,.18,.01]],heat);
 section([[-4.25,.78,.28,.24],[-3.65,1.01,.36,.25],[-1.70,1.02,.37,.31],[.73,.91,.32,.31],[2.66,.68,.30,.24],[3.54,.48,.13,.20]],pale);
 section([[3.62,.48,.295,.035],[4.61,.26,.18,.015],[5.18,.025,.02,.005]],red);
 plate([[-.30,-3.95],[.30,-3.95],[.32,-1.7],[.19,-.98],[-.19,-.98],[-.32,-1.7]],.06,.661,metal,.02);
 for(let j=0;j<7;j++)append(new T.BoxGeometry(.45,.018,.036),dark,0,.689,-3.31+j*.21);
 const c1=new T.SphereGeometry(1,20,12,0,Math.PI*2,0,Math.PI/2).scale(.61,.44,1.24);
 append(c1,metal,0,.49,1.72);
 const c2=new T.SphereGeometry(1,24,14,0,Math.PI*2,0,Math.PI/2).scale(.538,.47,1.13);
 append(c2,glass,0,.55,1.77);
 for(const side of [-1,1]){
  const X=(x,z)=>[x*side,z], L=p=>p.map(([x,z])=>X(x,z));
  // Leading spar, upper skin, and split trailing control surface occupy different strata.
  plate(L([[.60,.92],[1.67,.67],[5.34,-2.36],[5.71,-3.03],[4.82,-3.72],[1.18,-3.78],[.74,-2.94]]),.26,.04,heat,.075);
  plate(L([[1.0,.62],[1.74,.47],[5.11,-2.32],[4.86,-2.92],[2.11,-3.16],[1.06,-2.69]]),.155,.145,bone,.046);
  plate(L([[1.41,-2.75],[3.66,-2.86],[4.77,-2.79],[4.73,-3.33],[3.31,-3.53],[1.65,-3.47]]),.13,.098,metal,.044);
  plate(L([[4.05,-1.63],[5.28,-2.38],[5.55,-2.91],[5.21,-3.20],[4.12,-2.60],[3.87,-2.10]]),.12,.166,red,.042);
  plate(L([[2.66,-2.27],[3.71,-2.47],[4.12,-2.84],[2.75,-2.91],[2.58,-2.71]]),.049,.195,heat,.012);
  plate(L([[1.25,-.40],[3.73,-1.71],[3.63,-1.89],[1.23,-.63]]),.048,.195,pale,.013);
  plate(L([[1.18,-1.12],[3.51,-2.58],[3.43,-2.74],[1.15,-1.32]]),.045,.197,oxide,.009);
  // Raised heat ribs and ceramic intake surrounds.
  for(let j=0;j<4;j++)append(new T.BoxGeometry(.37,.025,.068),dark,.99*side,.604,-1.82+j*.17,[0,side*.26,0]);
  append(new T.BoxGeometry(.19,.035,.23),copper,3.54*side,.145,-2.83);
  // Tall original twin fins as thick, chamfered sections, with smaller rudder plates.
  const tail=new T.Shape();tail.moveTo(0,-.16);tail.lineTo(.18,.75);tail.lineTo(.43,1.69);tail.lineTo(1.48,1.62);tail.lineTo(1.98,-.19);tail.closePath();
  const tall=new T.ExtrudeGeometry(tail,{depth:.155,bevelEnabled:true,bevelThickness:.063,bevelSize:.046,bevelSegments:2});
  append(tall,pale,side*1.01,.41,-4.27,[0,-side*1.31,side*-.27]);
  const cap=new T.Shape();cap.moveTo(.39,1.43);cap.lineTo(.455,1.692);cap.lineTo(1.48,1.644);cap.lineTo(1.54,1.43);cap.closePath();
  const tip=new T.ExtrudeGeometry(cap,{depth:.187,bevelEnabled:true,bevelThickness:.020,bevelSize:.014,bevelSegments:1});tip.translate(0,0,-.015);
  append(tip,red,side*1.01,.41,-4.27,[0,-side*1.31,side*-.27]);
  // Twin nozzles: compression section, raised ribs, separate rim and recessed aperture.
  const cylinder=(r1,r2,d,cy,cz,mat,open=false)=>append(new T.CylinderGeometry(r1,r2,d,18,1,open).rotateX(Math.PI/2),mat,.72*side,cy,cz);
  cylinder(.54,.40,1.52,-.13,-4.03,heat);
  cylinder(.57,.52,.52,-.13,-4.58,metal,true);
  cylinder(.48,.53,.19,-.13,-4.89,dark,true);
  append(new T.TorusGeometry(.497,.056,8,24),copper,.72*side,-.13,-4.96);
  append(new T.TorusGeometry(.383,.041,6,22),metal,.72*side,-.13,-4.92);
  append(new T.CircleGeometry(.345,24).rotateY(Math.PI),aqua,.72*side,-.13,-4.97);
  for(let j=0;j<11;j++){
   const k=j/11*Math.PI*2;append(new T.BoxGeometry(.11,.11,.44),j%3===0?copper:heat,
    .72*side+Math.cos(k)*.49,-.13+Math.sin(k)*.49,-4.55,[0,0,k]);
  }
 }
 for(const [m,gs] of bins){
  let buffers=gs.reduce((n,g)=>n+g.attributes.position.array.length,0);
  const P=new Float32Array(buffers),N=new Float32Array(buffers);let q=0;
  for(const g of gs){P.set(g.attributes.position.array,q);N.set(g.attributes.normal.array,q);q+=g.attributes.position.array.length;g.dispose();}
  const b=new T.BufferGeometry();b.setAttribute('position',new T.BufferAttribute(P,3));b.setAttribute('normal',new T.BufferAttribute(N,3));
  ship.add(new T.Mesh(b,m));
 }
 return ship;
}
function v174Schist(seed){
 const ring=9,P=[],C=[],I=[],row=[[-1,.56],[-.72,.91],[-.41,.97],[-.24,.80],[-.14,1.0],[.22,.91],[.37,.79],[.62,.74],[.85,.56],[1,.31]];
 const cl=[new T.Color(0x26373e),new T.Color(0x40525b),new T.Color(0x827c6a),new T.Color(0x9b8064),new T.Color(0x635659)];
 const sx=seed*.113;
 for(let j=0;j<row.length;j++){
  const [y,r]=row[j];
  for(let k=0;k<ring;k++){
   const a=k/ring*Math.PI*2,geo=.84+hash(k+seed,j%3)*.33,tilt=Math.cos(a+sx)*.095;
   P.push(Math.cos(a)*r*geo+y*.16,y+tilt+hash(k+50,j)*.09,Math.sin(a)*r*geo+y*.07);
   const v=cl[j===0?0:j===1||j===3?1:j===5||j===7?3:j===2||j===6||j===8?2:4].clone();
   v.multiplyScalar(.79+.31*hash(j+88,k+seed));C.push(v.r,v.g,v.b);
   if(j<row.length-1){const a=j*ring+k,b=j*ring+(k+1)%ring;I.push(a,a+ring,b,b+ring,b,a+ring);}
  }
 }
 for(let k=1;k<ring-1;k++){let q=(row.length-1)*ring;I.push(0,k,k+1,q,q+k+1,q+k);}
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.setIndex(I);g=g.toNonIndexed();g.computeVertexNormals();
 return g;
}
function v174Walls(){
 const root=new T.Group(),m=new T.MeshStandardMaterial({color:0xaeb5b4,vertexColors:true,roughness:.95,metalness:0,side:T.DoubleSide});
 m.extensions={derivatives:true};
 m.onBeforeCompile=sh=>{
  sh.uniforms.stoneColor174={value:W.rock};
  sh.vertexShader='varying vec3 worldStone174;\n'+sh.vertexShader.replace('#include <project_vertex>',`
   worldStone174=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
   #include <project_vertex>
  `);
  sh.fragmentShader='varying vec3 worldStone174;uniform sampler2D stoneColor174;\n'+sh.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   vec3 surf=abs(normalize(cross(dFdx(worldStone174),dFdy(worldStone174))));
   vec3 w=pow(surf,vec3(3.));w/=max(.001,w.x+w.y+w.z);
   vec3 pr=worldStone174*vec3(.039,.064,.039);
   vec3 rock=texture2D(stoneColor174,pr.zy).rgb*w.x
      +texture2D(stoneColor174,pr.xz).rgb*w.y+texture2D(stoneColor174,pr.xy).rgb*w.z;
   float luma=dot(rock,vec3(.2126,.7152,.0722));
   diffuseColor.rgb*=mix(vec3(.19,.28,.30),rock*.63+vec3(.044,.075,.091),.80)*(.81+.28*luma);
   diffuseColor.rgb*=mix(.67,1.,smoothstep(1.,27.,worldStone174.y));
  `);
 };
 m.customProgramCacheKey=()=> 'ORION-174-slate-world-triplanar';
 // Distinct half-profiles: slab tips reach the visual canyon, never the player rail.
 const pieces=[];
 for(const sign of [-1,1]){
  for(let j=0;j<10;j++){
   const h=hash(j+31,sign*4),u=hash(j+44,sign*8),s=4507+j*28+h*16;
   const w=Math.max(26,canyonW(s));
   pieces.push([s,sign*(w-1.6+h*5),-1.3,4.4+h*4.2,3.8+u*5.5,8+u*7,sign,u]);
  }
  for(let i=0;i<12;i++){
   const v=hash(i+44,sign),p=hash(i+24,sign),s=4509+i*26+(v-.5)*12;
   const band=1-smooth(clamp((s-4770)/63,0,1));
   const center=(s<4710?canyonW(s)+4:canyonW(s)+2);
   const width=6.9+5.4*v,h=(27+26*p)*(.5+band*.5),len=10+12*p;
   pieces.push([s,sign*(Math.max(31,center)+width*.70),h*.50-3,width*.93,h,len*1.14,sign,v]);
   if(i%2===0)pieces.push([s+6,sign*(Math.max(31,center)+width*.8+6),h*.79,width*.9,h*.75,len*1.48,sign,p]);
   if(i%2===1)pieces.push([s-8,sign*(Math.max(28,center)+2.4),3.7,4.7+v*2,6+10*p,11+v*4,sign,p]);
  }
 }
 // Outer cliffs silhouette after the last bend, leaving sky in the direction of climb.
 for(const k of [[4782,-1,48,13,51,25],[4810,-1,64,18,72,37],[4842,1,68,16,53,35],[4877,1,84,21,66,34],[4878,-1,86,22,81,40]]){
  const [s,sign,x,w,h,l]=k;pieces.push([s,sign*x,h*.49-1,w,h,l,sign,.64]);
 }
 const d=new T.Object3D();
 for(let variant=0;variant<3;variant++){
  const list=pieces.filter((_,i)=>i%3===variant);const mesh=new T.InstancedMesh(v174Schist(13+variant*71),m,list.length);
  list.forEach(([s,x,y,rx,h,rz,side,v],i)=>{
   const p=toWorld(s,x,0),f=fr(s);d.position.set(p[0],y,p[2]);
   d.scale.set(rx,h*.50,rz);d.rotation.set((v-.5)*.24,f.h+(v-.5)*.67,side*(.04+v*.12));d.updateMatrix();mesh.setMatrixAt(i,d.matrix);
   mesh.setColorAt(i,new T.Color().setRGB(.83+.29*v,.84+.21*v,.92+.12*v));
  });
  mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true;mesh.frustumCulled=false;root.add(mesh);
 }
 root.visible=false;F.sc.add(root);return{root,pieces:pieces.length,mat:m};
}
function v174Setup(){
 if((!F.run172&&!F.full176)||F.inspect173)return;
 const old=S.ship.children.filter(o=>o.isMesh&&!S.ship.flames.includes(o));
 const neo=v174Ship(), stone=v174Walls();
 S.ship.add(neo);
 W.hero174={old,neo,stone,on:true};
 const base=V171.world.alt,m=base.clone(),hook=base.onBeforeCompile;
 const fade={value:0};W.hero174.fade=fade;
 m.onBeforeCompile=function(sh,r){
  hook.call(this,sh,r);sh.uniforms.u174=fade;
  sh.fragmentShader='uniform float u174;\n'+sh.fragmentShader.replace('#include <output_fragment>',`
   float ll=dot(outgoingLight,vec3(.2126,.7152,.0722));
   outgoingLight=mix(outgoingLight, mix(outgoingLight,vec3(ll*.88,ll*.99,ll*1.05),.61)*.71,u174);
   #include <output_fragment>
  `);
 };
 m.customProgramCacheKey=()=> 'ORION-canyon-v174-wet-exit';
 W.hero174.m=m;v174Apply();
}
function v174Apply(){
 const H=W?.hero174;if(!H)return;
 H.neo.visible=H.on;for(const m of H.old)m.visible=!H.on;
 W.canyon.material=H.on?H.m:(V171.on?V171.world.alt:V171.world.prev);v175Apply();
 const b=v176El('a174toggle');if(b){b.textContent=H.on?'Arte: nuevo':'Arte: anterior';b.setAttribute('aria-pressed',String(H.on));}
}
function v174Frame(sp,sd){
 const H=W?.hero174;if(!H?.on){if(H){H.stone.root.visible=false;H.fade.value=0;}return;}
 for(const f of S.ship.flames){f.scale.z*=.62;f.material.opacity=.38;}
 const s=S.s, near=smooth(clamp((s-4210)/140,0,1)), cut=1-smooth(clamp((s-4790)/220,0,1));
 H.fade.value=near*cut;
 H.stone.root.visible=s>A174.near-65&&s<A174.far;
 // Cool water corridor, then warm side key from the far opening. Never touch global exposure.
 const reveal=smooth(clamp((s-4503)/84,0,1))*(1-smooth(clamp((s-4770)/180,0,1)));
 const cool=H.fade.value*(1-reveal);
 W.hemi.color.lerp(new T.Color(0x9fcddd),cool*.58+reveal*.30);
 W.hemi.groundColor.lerp(new T.Color(0x344557),H.fade.value*.76);
 W.hemi.intensity*=1-.15*H.fade.value;
 W.sun.color.lerp(new T.Color(0xffbf7c),reveal*.88);W.sun.intensity*=1+reveal*.24-cool*.20;
 const side=frame(s).r;
 W.sun.position.x+=(-side[0]*80-sd.x*36)*reveal;
 W.sun.position.z+=(-side[2]*80-sd.z*36)*reveal;W.sun.position.y+=43*reveal;
 const f=W.seaU;f.glit.value*=1+reveal*.64-cool*.18;
 if(F.review174)document.body.dataset.arte174=String(H.on);
}
function v174Review(set){
 if(!F.review174||!W.hero174)return;
 F.paused=true;F.camI=0;F.camRoll=0;F.wet175=set===1;
 if(set===1){S.s=4547;S.ox=S.tox=5.6;S.oy=S.toy=1.6;}
 else{S.s=4674;S.ox=S.tox=-.4;S.oy=S.toy=3.0;}
 S.wet=0;S.white=0;S.trauma=0;S.trail=[[],[]];S.brecha.route='clean';S.brecha.next=set===1?0:2;
}
function v174Buttons(){
 v176El('a174toggle').onclick=()=>{if(W?.hero174){W.hero174.on=!W.hero174.on;v174Apply();}};
 v176El('a174entry').onclick=()=>v174Review(1);
 v176El('a174hero').onclick=()=>v174Review(2);
 v176El('a174fly').onclick=()=>{
  if(!F.review174)return;F.review174=false;F.wet175=false;A175.detail=false;F.cam.fov=62;F.cam.updateProjectionMatrix();document.body.classList.remove('review174');
  F.camI=0;F.camRoll=0;S.s=W172.start;S.cp=W172.start;S.brecha=v172Fresh();S.ox=S.tox=S.oy=S.toy=0;F.paused=false;
 };
 v176El('a174back').onclick=()=>{if(F.review174)end(false,true);};
}

const AO175_DESKTOP={"v":1,"meshes":[{"sig":609698189,"v":6306,"t":6899,"d":"BAoCDhQT1gCh0O7x9NjsEgQS7PTQEwDx//QK9f8P9BADJCkwJ01HRmxbfQN8WUQkZVY6TDQXA6ZsQhqrb0aqbJgDmm1GFFo+ACcAAANuKwAgSSAAFg4SAwULACUAAGsAAAAE7gCgAAD796oR//+q8frDBMP6qhEAAKgYDX4WDgAPAAMAAAAAG4QASBRpA2sSAAAnAAAD9O0DnFgieKRnNKttqwOqbTR4bEMAQgAUA35kSBFwYVJMVRwDHlNSEylPMjA5JwUTFPf////iAPv///v7///7///oABEFEQD/////Ev/////3////////////BCMO////NRj7/zca+i0UFwQTEvr//3n4///A+v/u+v8EmQAcHUUAADAvAAAwAAAABAAAMS9JCRUrZRMaMgBHFgQwXnCL3WAAP60A3AAAAAAEAAAAptoAAADw+fn58+/5BQAAAOzs9AwLBQAACQAAAAwCAA4MAAUADAAAAPQABAAAAAAAAADtAADvAPQEAADo//oAAAD/AAAA8y3qBOg+AP/16e8A59nz+f/t4QRpbkYZDgAAKkYAAF4AAJkEpABfRg4AcjZLWGY6U2ZSBBGL1u35LBL4+jga+DUaJgQoG/f5/xL5//r///////8B////Af///wH///8G4vL5///////y+f////Py+f//7fP5/+7z+e7z7gZKSklIR0g3YGFhYWBfZmdnZ2cyMzIxREVFSEgWBiZHRjhnYDpOXkY5ZlTlq0Y1X4B1QVppIjxqYJwG3d7Z4d7f5+ng6ubizurYzQAA+QAAAOEAAO+j+Qb1dAAAANzh3+8AAADm9fkAAAD6+QAA+vkA+vn7B/Tu9PT5////AAAAAACc/wAAAAAAnAAAAAAAAAAAAAAAAAAA9Af0AAAAAJz///MAAACc//fzAACc/+L0AJz/APmc/wD//9z/8/sG9e7//////+qj+v///+Pt9f//+QAAIfDZ8Ozo3wbO4vMA+f//0ufvAPn70eXMAADT5wAA0OQA0d3nBg4s7otpa508WJ5bFhFHSEhJSTo7PT5mZmZjY1IGU2RmPkoUpFNkZj5DXVJkZjhCUmRnW1JlX1JUPQb/+fPz8/T0+Pj5+fn5+/v7+/v/////////////Bv////r39e7////6+PX////7+P////v///////8B////Af///wX////////////////////////2/+4F6P//////////////////////////BTn1/////1bu////Xu3//03r/zDxnAWd8f/////0//////////////////8F5PT19fT01tx2AAAAAAAAAAAA+fn7Bfr5AAAA+vr0AADiAAAAANruAACj+wX75gAro9T0LGJ4+UpUhJNJT3nvGvsF+xp5k/nU5VWL+QAAa/kAMfkAoADYBf//AMQA//r5wAAAAAAAAAAAANPj5wXl4wAAAP/64wAAivriAAD63AD61vkFpff/////KPP///9H7v//Xe7/Vu08BTzs//////L//////////////////wXu///////2//////r///////////8B////Af///wH///8B////Af///wH///8B////A/r6+v8AAAAAAPoD+gAA//kA//n//wPe+P//ANz/AOPdA93j///3//////8D/////wB/AAAM+QP5AAD/+W//+vn/Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8DGsrIFNNvmxzX7wHAuboDGtMc79Yl7Brq5QHAKrkDGtYa5cM/rLEdTAHAxSoCGtdMS/VBAcDGxQIaS0HbZtwBwCHGARrc7gHAuiEJ+gAAAAB6AGiKkfkAAAAAAHOYqfgAAAAAdJ618wAAAHKfuugAAHCeu9UAap27kWSZu1iTuYe1qgz6AAAAAAAAAAAA3Oj6+QAAAAAAAAAA3Ojv7gAAAAAAAAzc6O/dAAAAAAAd4unv3AAAAAAv3Onv3AAAADri6e/cAABK4unv3EFR4unv3Gni6e/c/+nv1tfvxeTLCt////+5ubm5+gD6/////7m5ubkA9f////+/ubno9f////////r1////////+v//////+v///////////////////wr6AAAAAAAAANjd3wAAAAAAAAAAxKkAAACEAABUAAAAAIQAAAAAAACEAAAAAABJAAAAABsAAABPEwBbaEdze2iMf5EM39zlAAAAAAAAAAAA+v/3uQAAAAAAAAAA6P+5uQAAhAAAAADc/7m5AIQAAAAAAP+5AAAAAAAAALm5AAAAAAAAubkAAAAAALm5AAAAALm5AAAAubkAAOIAAAAA+gkdEAHz+v//////JxoC9Pv/////MBwA9fv///8yGQD2+///MRYA9vv/MBUA9v8wFEj3MBTuMA0nAf///wr/////////////v/////////////////////////////////////////////////////////////////////////8Kv7////////////8dpf//////////Mcz7////////PuH6+/////9A6fj5////ANv09fn/AAAA//cAAAAACQgEFBIdDP/////////////5v7////////////////////////////////////////////////////////////////////////////////////////////////////////8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8I///////////////////////////////////////////////////////////TCNP//////////8b/////////wf///////73//////7b/////u////wf//wv/Cgj////////////////////////////////////////////////////////6+TQINPn/////////Ofn///////8/+f//////RPn/////TPn///9J+P//Sfj/TPhOCP//////////////////////////////////////////////////////////QAhA//////////87/////////zb///////8w//////8s/////yj///9U//+5/64DgMgAAAAAAEE4rgOuOAAAszext3y7AxggL0hHdI3cxJADkMSNSG3SkmbWegNdV05SWk09WSF4A3ghPVJvHEtkFlkJwcTExsjIysvMzdXX2dvc3t/g4dvd3+Dh4+Tk3t/h4uPk5d/g4uPk5N/h4uPk4OHi49/h4d3f2gnb3eHi4uPk4+DM3eDh4uPj5OPh3eDh4uPk5OTc4OLj4+Tk3N/i4+Tk3uDi4+Td4OHi3d/g3N7aCaeajHxJaHWAh42vo5ONZnmHkpqsno3tcoGNmKeZhkp4iJOjk4Fofo2ejX11hZmHynmUgl6Ofo8Jj35eeYWNk5iajX52gIqSmJ2goG+Fj5adoqWmgpSboaapq5Kfpaqtr52prrGyprG0tq63ubS7uAmGg4B9eXZybmllmJWRjYmFgX14npuXk4+Lh4OhnpqXk4+Lo6CcmJSQpaGempamo5+bqKSgqKSgCaaqpqGblpGJf2yipqKdmJKNhXqfop6ZlI6IgZufm5WQioSXm5eRi4aUl5KNh5CTjoiMj4qIioQDlp+kp7qZHvv7/wP/+wSt//mW//r/A2F6kZews7f///8D//+3l///xv///wN3aFlJ5Ozx////A///80P///T///8B////Af///wH///8DJjQ7Ojk9Pj5AQAM6Nx4nMicfHhYVAyceNzoeLTt+NCYB5uTmAcC9vAKSBgaSAI8CjwAGAAAAAgAAqwAAAAEAAAABz8fMA+3t7Ovp6ejp6N8DlgAACpEAAJEAkQORAAAKAAAJAA0OAQAAAAMAAACiAACjAKSlAeHe4QHh3t4BlyCXAZcgCAEAnwABAJ+iAeXj4wHj4+IBlxOjAaMTBwEAuQABALm0AeLc4gHi3N8DAgAAJQAAAI8QkQOREAAlDBIbDhMOAwAAAK8BBAQEBQMDAwUErQMEtQG1sgT///////////////8GFgAEABb///8AHP//AA7/AAAABP////jy////9v/7+QAAAAQAAPn28gAA9fEADu8AFQAE8urQKUzx5RYv7+LNFRYABAAWzS9MAB4lSwAAPgAAAARMZX2KiktleoI+YHUABAAEAAR1gooADISDAA6KAAsABIqCa3ebg3dheIqBcwsAAAQAAHN4mwAAWJEAAG0AAAAEm7XHzciRrLvAbYOUAAgABAAIlMDIAASWvwAylAAAAATIvayWfL+0pI6UiXsAAAAEAAB7jnwAAGt3AABYAAAABHxlTzkkd2JMNlhGMQAAAAQAADE2JFgAIiYAABMAAAAEJBcMAgAmGQ0DEwgAAAMABAADAAMAAA0AAAASAAADAAEAAAAEAAAAAAAAANYAACvXAAAABAAAAPj7AAAA5tfa6AAAAAQAAOjm+wAA6fYAm/MAAAAE+/bt3sr28uvd8/P2AAAABAAA9t3KAAjzxgAW8gAbAATKIT1VasYuSWDy7+obHgAEAB7qYGoAAOJvAADgABQABGqAgntpb3h2bODf4RQUAAQAFOFsaQAW5V0AFeQAGAAEaUqpzuFdQqbQ5OvwGAAABAAA8NDhAADy5wAH+AAUAATh8Pj7/+fw9vv4+vsUHAAEABz7+/8ADf//AAD7AAAABP////////////v/+wB/AAQAf/v//wAP//8AF/8AFQAE////////////////FQAABAAA////AAD//wAA/wAGAALaVjnRcMYCxnA5soaVApWGOXCQkQKRkDmfgZsCm4E5eW6UApRuObmXzQLNlznRqMoCyqg5vKOqAqqjOZiQgAKAkDlsbxECEW85AAZvAm8GOWNSUwJTUjk7YVcCV2E5Xl1WAlZdOXVHpAKkRzm+K9IC0is52D7eAt4+OdxW2gEw60QBM+swATjrMwEA6zgBAOsAAQDrAAEA6wABMesAATLrMQE36zIBP+s3ATDrPwE16zABNus1AT3rNgEs6z0BOessAUTrOQE+JVYBViU/AQBsAAEAbH4BAAAAAQAAAAEeFwABABdKAXsATQFNAAABAAAAAQAAAAG/2K4BrtjqAQBYAAEAWGsBER4+AT4eFwERCAUBBQhrASgLegF6CwABXCBwAXAgKwHw9gQBBPbqAQVyAAEAclABGqtFAUWrOwEKAgcBBwI1AeusZQFlrAABgTJzAXMyLwH///8B////AQCOAAEAjncBFaxdAV2sRwFnPQoBCj2nAT2rogGiq7EBhjiFAYU4JwH///8B////AQSQAAEAkJIBFqtHAUerPAE+RQoBCkWwAcK37QHtt7gBjDSFAYU0NAH///8B////AQB4AAEAeIsBGqx3AXesSAGWTAoBCkywAUm2oAGgtrUBgDOMAYwzMgHA2d8B39nvAQCUAAEAlCoBAhosASwaJgE/RgsBC0awAZhDxwHHQ30BfDqKAYo6NwmQhWQATwAAAAD6p5RrAAAAAAD/tJpoAAAAAP+5mGMAAAD5uJVgAADvt5NdANW2kVqXtY5QsYOrCf///7m5ubm5cJD///+5ubm5d3r///+5ubltXf///7m5fDn////3oxb////AAP//1gD/5gDwAFEE0QAA///cAAD/3AD/4vr6CpBjuQAAAIkAAADRhwAAAAAAAAAA7msAAAoAAAAA+QAAhAAAAAD5AIQAAAAA+UwAAAAA+QAAAAD5AAAA+QAA+QD5+grRAAAAiQAAALljkAAAAAAcALm5uQAAAAAAubm5ubkAubm5ubm5uQC5yrm5ubkAubm5ubnWubm5ufbz/8r///////8J///////51QgZIf/////58wwgLP////nzDCM0///59AwjN//69AkjOPv1BSM59gEgOe4cOBE1Kwkh8///////////F+7/////////DOv///////8A8///////APL/////APf///9A+f//N/v/Jf+0Af///wr////////////3If//////////+xr//////////wz/////////AP////////b///////v///////////////////8KIff////////////v////////////////////////////////////////////////////////////////////////A7CzuLpIR0YAAEwDTABGuqAceQCuAAORcWB83MTRR3AUAxRw0XwkjNYylEgDeG9mWmAXE15MWwNbTBNaWD4WVn9TCDAvLygksVMBBPr6+fn5+Pn4/////////////////////////////////////wj/////////+AT/////////+P////////////////////////////////////8IKjA2O0VHR0ZO+Pn5+Pj4+fr/////////////////////////////////////CP/////////6Tv/////////6/////////////////////////////////////wg+OTUxLSlOsq36+vv///////////////////////////////////////////8I//////////+t////////////////////////////////////////////////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////A//////7//+1uJkDl7n//6Gw/6adqQP/////+/v/p65nA2eu//92t/+Tw5YD/////////93odQN66P//a+r/Wu5KCdvc3d7e3d/f3t7e39/g4ODf3+He3+Dh4uLi4t7f4OHi4+Pe3+Dh4uPe3+Dh4t7f4OHc3t/W2MIJwNfe4OHi4+Pi4MLY3+Li4+Tk4sPa4OPj5OXlxdvi5OTl5cfd4+Tl5cje4+Xmyt/k5svg5czhzAmVh2l8i5mkq7G2lYVvfo2cp660m4pSeYeXpKyfj9h2gpKfo5WEcXyMp5qIYnirno5WrqOUsqekCaSnlFZ4jJ+stLaamvR1hpqosrmQiW+AlKSut4JgeY+gq7RGdIebp7BngJWjrG+Onqh9mKSHno0Jp6SgnZmWko6Khq6rqKShnZmVka6rp6SgnZmVrKmmo5+bmKuopKGemqmmo5+cp6ShnqShnp6biwmHl5iYlpORjop/hJOVlJKPjYqGgI+RkI6LiYZ9i42MioeFeYeJiIaDdYOFhIFyf4GAbnt8andmAf///wH///8B////Azo8NSU/PTo/PkAEJSIfFhQalhAUGBoaISEnBBQWHyIlGyovMiw2OTc7OgHh3uQB5N7eAZcJlwGXCRsBAKwAAQCspQHt6fABz8fLA5EAAA6RAACRAJYDlgAADgAADQAICgMAAACbAAAAAAAAAQAAAAG7t74C3djU29bZApAAAJIAkgKSAAAEAAYBAAACAgAApQCwuAHg3t0B3d7cA5EKCwqQERIAAAIDAgASCgAAEwAZJwMAAAC0AAAAAAAAAwAAALQAALcAt7QB4N3iAeLd3wGoBpYBlgYNAQS3AAEAt64E////////////////BhYABAAW////ABz//wAO/wAAAAT///////////////8AAAAEAAD///8AAP//AA77ABUABP//9/Hk///57vv6+hUWAAQAFvru5AAf+eMAAPQAAAAE5M+zQWHjy65D9PLvAAcABAAH70NhABXuWgAX5wAUAARhc3EAAFpueHfn4eIUAAAEAADidwAAAN5tAADhAAcABAAAAAA4bV4AAOHh4gcWAAQAFuIAOAAW6RMAQNsAAAAEOFVqd4ATLUlf2wQYAAAABAAAGF+AAAEsawAPPgAFAASAIwAAAGtyAAA+T1sFBAAEAARbAAAAAF0AAABWAAAABAAAAAAAAOoAAFb/AAAEAAQABAAAAAAJAAAAEAAAAQAEAAAKEx8AAwwXAAAAAQAABAAAABcfAAAGIAAnEAAAAAQfNkxjeyA2TWMQIzYAAAAEAAA2Y3sAAEd3AABYkwAABHuWrL3Gd5KmtlhvggAAAAQAAIK2xgAAjb4AAJMAAAAExszFuJ++w7ytk5ePAAwABAAMj62fAACClQAAbwAUAASfgWJ8iZV4YXZvXHgUCgAEAAp4dokADoKAAAyIABgABImOgm5PgIN6ZYiBcRgAAAQAAHFlTwAAW00AAD8AAAAETzHG4/RNMtPpPyPSAAoABAAK0un0AAPo8QAA7wAAAAT0+P////H3+//v9fgAfwAEAH/4//8AD/r/ABf7ABUABP////////////v//xUAAAQAAP///wAA//8AAP8ABgAC2ls820HdAt1BPNcs0QLRLDy9Q6ICokM8dFgpAilYPBpbLgIuWzwiTCkCKUw8MwEqAioBPABzAAIAczxqkYECgZE8maSpAqmkPLyoygLKqDzRl80CzZc8um2UApRtPHqCmgKagjyhkJECkZA8b4qVApWKPLFxxgLGcTzRW9oBMOxEATPsMAE77DMBQew7ASvsQQE27CsBN+w2ATHsNwEy7DEBN+wyAQDsNwEA7AABAOwAAQDsAAE97AABLOw9ATnsLAFE7DkB////Af///wEAZgABAGZ/ARarAAEAqwEBQ0QKAQpEqwHEeH8Bf3iNAYcpiwGLKSkB0P/WAdb//wEAGgABABpmARSsJwEnrCABAAAKAQoAsAHcGbMBsxlKAZAghgGGIDABGQEAAQAB8AEAdU8BT3VnAQNFDAEMRQcBAAALAQsAqwF9AGgBaAAAAQAAgQGBACABeFhpAWlYUwEAngABAJ55AQAwQgFCMDEBLAMAAQADDwE8M2wBbDMAAQAAAAEAAAAB+//3Aff/+QEEXwABAF8fARarRwFHqzwBCwIAAQACeQGfos0BzaKPAYw0hQGFNDQB////Af///wEAgQABAIFgARqsdwF3rEgBlkQJAQlEsAFKtpABkLayAYAzjAGMMzIB////Af///wEAkwABAJOSARarRQFFqzsBP0YLAQtGsAGTrewB7K2vAYY0iwGLNDc="},{"sig":235706444,"v":3462,"t":3848,"d":"A2Z2gH9la1Vue2MDY3tVf3R3Xn9ofwJ3iYh8jGACYIyIaYFGAhUcLwIA3ALcAC80ADwCW2N01GjzAvVodNVhvwP79Ovp/+kA/+HoA+jhAOnuAAD4AP8Cwu3/keQfAh/k/+j//wIIsM5YAhICEgLOHwEKAl5mQ3yHeQJ5h0OKf4cFfUmTkpOMXVewvcRzmrrEd5+8W1d9BX1XvMTEjEq2xczHk77M0ZnC0ZjGmAWDQG9sbGSFMTs0TYEgT1tzAmJeJkAFPyZjW01kIGZuZE5faXVpT252QGw8BQAAGwAARwAiAACBAAAAAAAAADQAQwVDAAAAh0cAEQAAKxZJAABaAACtnb4FeTNttO7H7V2WzPROiLXefarPoMbABb/Fzt70x9zj7Pi28PX6ovv/3v//9gXq9fv////s8/n//wAAAIQAAADv9PsF+/QAhP////mE+f////n/////////Af///wX///////r////68P///93/86z6s8kFy8W/urq/tHynhgAAAAAAAQACAWAABQBgAgAAwAkAAADDIAAAAABpAABdPwU9KGBEPDBcKWdpaW8IZm5+IVSEMYQFhDFUbWkwOzZgcmhxN2hzbk1tZlVeBoyOiouNi4rCxcfKzc/P0tbZ3NLW2dzP0tXExZgGmMXV3NzPipfI19/eyJPG2uLekcjc4o/J3IrKiQZkYl9dXltaSUxPUlRVYmNlZ2hyc3NzdHJxbGo8BjxqcXNnVFtCa3BxZUVOaW9uVVFmbFpRYlhNTjsGQQAAAFgcAAoAAAAAAAAAAAAAAAAAAAAAmaWpvga+qJgAAAAAvquTAAAAwKyWbgDArpqswrLBxc7cBsXT//////+txf////+dlv///8F0///j6P////oB////Af///wb////////6///////0/////wD///8I//8A/+/6Bvr7///////w9f/////u4v///7Z4//+apf+3yckGycT//////9X///////v//////////////////wa/vMLCw8bbqqSrrbCyAAAAAEQAAAAAAAAAAgBCBkIAAAAystsAAAAAm9IAAAAAxQAAALZRAAAkAAAGMEBHSUlHNmVmZmRiXnFvb29uc3JycWZmZU12XgZehmVxbl83XE9mcGtKWlJnbldbVWdcVVhYVUxRBYq1tKaVgc/Wyryt4dvRxODaz9LNigWKzc/ErYG3x8KzlLW5sp6mqZ6WlYIFW6OlloVwS5KcjXxZe41+W2t4UlU8BTRNb3d2bDdaaGxnQVNeXjxLUTVALAUAAAAAAAAAAAAAAAAAAAC33ePQ7t4F4PTuAAAA9vnuAAD6+e4A+vnu+vn6Bf////v/////+/r3///67///+f/7/wX///n0////3u77/wAA9P8AAP+W//8F+eNQLSLU8DBgcWIFVH6JBFB17iL4BfgidYli1ONVgnQiUGZxOjNYOiUj3QX/+wAAQfr/++gA4v//+vT///r///8F///7+e7////6+f//+vr/+/v/////Bd72+vr6/9Hv9PT0xejo6AAAAAAAAAUAAADu+f8AAADu/wAAAO4AAAAAAAAFNzxFPzgvTlZnYFhbcYN7XICXT5tRBUeMkXRPJ5ycgmM8o4xxT5N7XIFlawOAh4RSmqGbm52AA4Cdm1KHmF2EXVEDa3BsP19hW0lHKQM7WWpKP1lEPjkoAgAAAEj0+gL69AD67vkB////Af///wPj+///KNz/KeTdA93k///4//////8B////Af///wL///pLAAACAAD6AO4AAiQpF1NYawJxZSB4OEYDZnd1Z4gGcEpkSgEAAAADZohKSok/MAEsFAIAAL4AmgADZokBFHk6KT2kxwIAAGwAp74DZnk9x0hF0ADRpgIAAGwAbmwCZgimV1pJAQDAbAJmV0luP0oBAADABv///////+7//////+//////7/////D///H/8vQG7v///////////////////////////////////wY0QUFBQUE3NUFBQUFANkFBQUE2QUFBN0FBN0E4BjdBQUFBQTQ3QUFBQUE7QUFBQTtBQUE7QUE+QT4B49/jAeTg4AGSAJABkAAGAQCkAAEAqqsG4N/e3dzb2uDf3t3c2+Df3t3c39/e3d/e3t7duga63d7d3Nvaudzd3NvauNzc29q329vattrastmtBpA0Dw8QEROQNRAREhOPNRAQEo80EBCPNA+MMWAGYDEPEBITEx8NDxESFAAOEBITAA8REwAQEgIQAwYKCgkJCXLECwoKCgpzCgoKCgoKCgkJCgkJBQUABgAFCQkKc8QABQkJc8UABQlyxQAFcsQAbsRfwLIBnZKuAZuElQFLAFcBVwAAAQChAAEAREgG0dDPzs3My9fW1dPS0dfW1dPS19bV09fW1dfW2Qbh3t3c29vU3t3c29va3dzb29rc29va29va29raBow2EhITFBSRNhISExWRNhISE5E2ERKRNRGRM5EGkTMREhMVFCwPERMVFgkQEhQWChEUFQoSFQsTCwYHBwgICAlhCgoLCwsLCgoLCwsKCgoLCQoKCAgBBgAFBQUEYK8ABAQEYK8AAwNgrwABYK8AXq5XrqgF////////////////+///9fb/wfoAAf///wH///8F////////+//////p7vb/v8bTbQArAf///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8C//////+UA5T///+x//+4/70D//////////HwwAO+7///qe3/o+vrA/////////rk2zsDO9v6/xrS+RTIDQP/////9vX0trQCAwS19P8Cs/QAswAD/////+3v75KWAAMAku3/AJvwRaIABQDgMzxETWtTVgAA8/Lz6f///////wX////pAEz////pAP///+r///////8FFxoZn2VpAAABBATe2NjY////////Bf///9gDZf///9kL////3f///////wVxaGZcMRYAAAAAANLNx8P///////8F////wwAW////vAD///+f////////BREIBwMDAAAAAAAAlpaRkf///////wX///+XAAL///+FAP///3n///////8FAAAAACUtAAAAAACZoK64+/v7////Bf//+68AIf//+60A////qv///////wbz////////8///////9P/////0////9P//9P/0Bv////////P///////////////////////////8GPEFBQUFAMUFBQUFAMUFBQUAyQUFBM0FBNEE0NQYxQEFBQUE8QEFBQUE7QUFBQTtBQUE7QUE7QTs8Br6+ubi3trXk5OPj4uLo5+fn5ujo5+fo6Ofp6OgG6Ojn5+bitejn5+bl4Ofn5uXj5+bl5Obl5OXl5QZmIgAAAAAAjTIODg4PjzMPDw+PNA8PjzUQkDWPBo81EA8PDwA1EBAREQ8QERESEhASEhIRExMTFBMGAAAAAABXqAAAAAAAYgAAAAAAAAAAAAAAAAABAAYAAQAAAGKoAQEAAGO0AAEBZLUAAWS2AWW2ZLe2Ad7a4AHf2t4BlAWTAZMFAAEArgABAK6tAeXj4AbQ1dTT0tHQz9TT0tHQztPS0dDN0tHQzNHQy9DKBpEuCwwMCwuRMg8PEBCRNREREpE2EhKRNhKRNo0GjTYSEhIQCzYSEhMTERISExQUEhMVFRMVFhQWFAYAAAAAAFunAAAAAABfAAAAAAAAAAAAAAAAAAAABgQEBAQCAFMEBAQDAVUEBAMCVwQDAlgDAlgCWFgBo5qWAayvngFeAE4BTgAAAQBSAAEArqoFeh2r9f//YRvb//91oPf/Zuz/6/ktBv/////gHXr/////zjf////7uP////j///////8Geh3g/////0a2/////27z////3v////v//////wX/3IAMAF7xp8U2ANNPZ02jaldViisGXgCD5////wB44f///2zb////1P////v//////wb////ngwBe////xkIA///vjwT//9VH//em/+T/BHqAhouQFBMTFPj39v///wX////ZR5H////bSP///9z///////8FjY6QkpSVSUpKSUne3dzb////////Bf///9hKmv///9lK////2f///////wWVlZSUlJNHRkVDQdva2tn///////8F////2UGT////2D/////X////////BZKQjoyKiDc2NTQz0tLS0v///////wX////RMoj////PMP///87///////8FenZxbWhkEQ8NDAqys7S29/j4////BP//3wBj///dAP//2////wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Av//////AAMA+///APv/APsAA//////////09AcDB/T//wz0/wbzAAP/////////7u0AAwDt//8R7P8X6xcD/////////+PfEQMS4v//EOL/D+AOA//////x7+6+tAADAL3w/wC58AC5AAUgGhUQCgvBwMC9vnZ1c3FxcHBNS8AFxElvcb4AykVvcbLOQW5x0j1t1TnZBQAAAADGaHRCQkRDPjs1OEA+PAUE/wX/Azs5RGn/ATkGRv8ANwf/ADX/AP8Fd3NwclE5REZJW2gHBwcKIhwUAAD/Bf8AFApoOf8ADgx2/wAIDP8AMP8A/wUlGhoYFhCGhX10awkJCQkwDxIAAPkF+QARCWoQ+QATCFv4ABUH+AAW+AD3BQAAAAAAJRXjYWRmAAAAAEFDRQAAuwW+AEQAZA67AEQAZrcARC+zAESvAKs="},{"sig":3905047979,"v":1243,"t":967,"d":"AwAA//8AAP8AAAADAAD//wD//////wMAuf//ANb/APlXA3n5//////////8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////A1b///8A//8A7QADAPP//+j//////wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8CcoVxkWxZAf///wJykVmPUy8B////AnKPL28AoQH///8Ccm+haZOTAf///wJyaZN1ADIB////AXIyWQH///8B////Af///wH///8B////BAAAAABbAAAAAAAAAAAAAAJbfnZjcVsEdgAAAACCAAAAAAAAAAAABAAAAAB2AAAAgAAAfgB0WwH///8B////Au/tAO4A7gLuAAAAAAACFR0jIyoiAiIqIyguLQH///8B////AscJFrYTuwK7ExYRIR4COT9ETlNPAU9EVwPy8e/t7u3r6ObcA9zm6+3Y1ufMAAADnoBFVIpsIQAAAAMAACFUAA0nDhMTA3d4eXhVWVgJBw4DDgdYeAsDYAgABQLe2ADf2OAC4NgA2AAAAgAjKAc7EAIQOyg+REoCHBYOLyczAjMnDiocHwLk2gDh3eQC4NgA1QAAAhA/Sgs+CwILPko0SkICLiMXLiMoAiwoGyQbGwTv3tfiAPTu3eL///////8E////3AD///8A////////BAAAAAMFAAAAAGIAAN207wTvtAAABegAAADcAgAABgAEBAMBAAAAAAAAAAAALCwSBBUvAAAAGSgAAB0AACAAJAP/hITQhISEhISEA9CEhP/zhPn57f8D/+Li+eLi4uLi4gP54uL/8+L5+fn/Af///wH/+f8B+f/5Afn//wH///8B////A////////////+ID4v///4r//7//8wH///kD+f///1z//1z/+QH///8D/////9b//8X/+QEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAMYGh0gJiswJisXAxgtMSEcMTUgNSIDSlRUTGh1dmh1QwNDdXZMTXZrTGtEAyYiHxw2Mi02MhwDHTMuHRouKhgqFQH///8B////Af///wH///8EVQAAAAAAAAAAAAAAAAAABAAAAAB1AAAAgwAAAAAAAAJ1fFVzZGAEVXB8f3UAAAAAAAAAAAAAAuLeAOLe5ALk3gDdAAACETxHBjYAAgA2Rx9CJwIzKBwvJxsCGyccFhwPA+nVyQDs5tn08fkD+fHZAPjrAPfq9gMAAA0TAAANjmqmA6ZqDRN9HhNHKFMDDQsJBgsIBFBhegN6YQQGe10BeWR5Af///wL/+/r/9foCqxYkqxe3ArcXJA0lGgJQVVhRVTwCPFVYQldGAf///wH///8C6AAA5QDwAvAAAOgAAAIjKzAkKhYCFiowHS8iBP////////////////Tz7gTu7vr//+Pi+v/X4vriAAAE6+PcAADergEGYwAAAAAABAAAAAYAAAAACgMAAAYABwQYHCAjJiws0QAAAAAAAAMEBAAAACMCAAAAAQAAAAAAAt3XANvX3QLj2QDbAAACDDRACTwNAg08QDxHRwIwKCE0KzQCMSkeKSEhA/+EhMqEhISEhIQDyoSE//OE//nz/wP/4uL54uLi4uLiA/ni4v/54v/5//8B8///Afn//wH5//8B////Af///wH///8D////////////6APo////hP//xf/uAf//+QP5////XP//XP//Af///wP/////yv//yv/5AQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAyAhIyQtMDMtMBkDGTAzJBs0Nx43IANLVFVManV1a3ZDA0N2dUxNdmlMaEADJyUhHTYyLjUxGwMcMi8eGi4qFyoT"},{"sig":4067715219,"v":4855,"t":2796,"d":"Af///wH///8B////Af///wX2+wAABST4AAAFJQAABSQABSQEIyIHJAYAAPv6+fgKAAD6+vn4AADt+vn4AAD6+fgA+vn4+fn4+fj3Afj2+Af2+Pn6+fn5+Pr6+vr6+vn7+/v7+voAAO37+wAAAAAAAAAKBiQF9fX19PT08O/v7urs7Ovr6uno5eTfBd/k6Ovq9N3f5+rp1t3l6tPb5NzZvAW1rKWTjYmPiH1zeYV6bxt40BZKERAFEBEWG3mJEBMYHiIOExofDBAaCw4JBSAfGhWKOSIiIR8dFRQTEQcFAwB8ywXLfAMRHTnN6AIQHM/MAQ/RzgDU0NYC4+K05ODlAuXgtOPP3AIQDQkNCyYCJgsJBmmRAs7R1NPW1wLX1tTa2d0B49bjAePW1gExhTEBMYWFAdbh1gHW4eAB4t3eAt7e3dzZsQIsBpQKDA0CDQyUD2oNAtrc3tTZywLL2d7R29UF4N7Z1+K55uLg397s7Ovr8O/v8fH3Bffx7+veufbw7erd9vDs4vXw7PXw9QUMDQ4ODg1KDxASEn/YFRWMgnqclbYFtpV6FRINr4UaFxGtfRoap3wcmx+OBcjLzdDS0wJ78cvMCQkJCRQTEiUjHgUeIxIJzNMdIhEJzhwfEQgRHRCQG0QB////Af///wLMsaTNtdEC0bWkt6WkAioi2ygjKAIoI9sj3NwBAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAPQAAQD0+QEAAAABAAD0AQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQDzAAEA8wABAP8AAQD/8wEA/wABAP//AQD/AAEA//8BAP8AAQD//wEA/wABAP//AQD/AAEA//8BAP8AAQD//wEA/wABAP//AQD/AAEA//8BAP8AAQD//wEA+QABAPn/AfT/+QH5//8BAP/0AfT//wEA7gABAO7/AQAAAAEAAO4BAAAAAQAAAAEAAAABAAAAAQDzAAEA8wABAP8AAQD/8wHz/wABAP//Af//8wHz//8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B+f//Af///wH///8B////Af///wH///8B7v//Af///wEA/+4B7v//AQC/AAEAv/8BAP8AAQD/vwHz/wABAP//Af//8wHz//8B////Af///wH///8B////Af///wH///8B////Af///wH/8/8B//P/Af///wH/+/MB////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wG///8B////Af//vwG///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af/p/wH/6fsB89//Af/f6QH74vMB8+LfAfvv+wH77+IB++v7Afvr7wH74PsB++DrAf/v+wH77+AB////Af//7wH///8B////Af///wH///8B////Af///wH///8B////Af/3/wH/9/oB////Af/79wH/9v8B//b7Af/4/wH/+PYB////Af/6+AH///8B////Af///wH///8B++//Af/v+wHpYvsB+2LvAd8k6QHpJGIB4iffAd8nJAHvIeIB4iEnAesl7wHvJSEB4CLrAesiJQHvVuAB4FYiAf/07wHv9FYB////Af/79AH/9fsB+/XvAfvw/wH/8PUB+uL7Afvi8AH34PoB+uDiAfvm9wH35uAB9tz7Afvc5gH44/YB9uPcAfrw+AH48OMB+/X6Afr18AH78fsB+/H1Ae/X+wH71/EBYinvAe8p1wEkXmIBYl4pASdwJAEkcF4BIWcnASdncAElbyEBIW9nASJbJQElW28BViYiASImWwH001YBVtMmAfvv9AH079MB9djvAe/YygHwn/UB9Z/YAeJU8AHwVJ8B4JniAeKZVAHmpuAB4KaZAdyX5gHml6YB41jcAdxYlwHwyOMB48hYAfXW8AHw1sgB8cz1AfXM1gHXB/EB8QfMASlO1wHXTgcBXpApASmQTgFwsF4BXrCQAWe1cAFwtbABb69nAWevtQFbjG8Bb4yvASZLWwFbS4wB0wkmASYJSwHvytMB08oJBQAAAP///wAAAPn/AAAA/wAA+wC0AAP//7AA+twAAAAAAf///wf/////////////////////////////////9fT04o0AAAAAAAABTlVNAVVSVQFSTk4BTlJVAwAASvkAAEsFBwYDBAUj8QUJ3wjq5wM8RkVBHC8wJCchAyEnMEElIywgDwoDF2pubhFqbghqAAMAZ2ptZ2ptcm1wAgAAzrl94QLih9ne2+8CAAAAF1FRAlFRAGp2eAIAcXeJgnwCen90dXhxBOfl49ns5+Xj2evl4+vl7wTv5ePZ7Orj2e3j2end5eAERFJdZWxIV2FqPUxWMD0iBCI9VmpsLUdecDVOYzxTQQRwb21qZ3RycG1qaWdeXU8DT2BsZ09faE9cTQT06une3/Tq5t7r6ubr6uoE6urm3t/p5t7h5N7k3OboBCItNTtAKTU9RC88RTZEOQQ5REVEQElNTUlSVVJZWl4EUVFQUE5YWFdWX15dZWRmBGZkXVZOZWNcVGRhWmJfYALd1e7TyAACAL61ALCdAkleaUNWAAIAVmkDYQACa2diZ2MAAgBnZ0FkRwUGCAgJC68JCQgJDAkICAgAAAAAAAAFAAAACwruAADACvoAwAD6uQD6APr3BTE4PDw5Mz1HSklGPUdKST1HSj1HOwU7R0pJRjNESklGQ0dJRkNFRkNCQ0AFD+1cXFxcGfdramgZ92tqGfdrGfcVBRFxaWlpX3FpaWloaWlpaGlpaGloaAH///8B////Af///wH///8C/+7K//D/Av/wyvfP5QLKR3DPMeUC5TFwyWCDAnCGfWB+gwGDfX8CfW1Rg3p/An96UYRejgJRLQZeMo4CjjIGptfsAga30tfq7ALs6tLo3MoC0sKT3LDKAsqwk4tacgKTVUxadnICcnZMcVdHAkwh7le+RwJHvu7T7PEC7v//7PrxAvH6/////wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAQABAAENAQEMDQENDCUBDAwlASUMJQEMBiUBJQYNAQYHDQENBwABBw8AAQAPAAEPDgABAA4AAQ4VAAEAFQABFQ0AAQANAAENDgABAA4AAQ4LAAEACwABCxMAAQATDQETDw0BDQ8lAQ8VJQElFSUBFQglASUIDQEIDA0BDQwAAQwAAAEAAAABAAAAAQAAAAEAAAABAAAAARATAAEAEwABExQAAQAUAAEUEwABABMAARMYAAEAGAEBGB8BAQEfDAEfHwwBDB8MAR8fDAEMHwYBHx8GAQYfBwEfIAcBByAPASAhDwEPIQ4BISMOAQ4jFQEjIBUBFSANASAgDQENIA4BIB8OAQ4fCwEfHwsBCx8TAR8gEwETIA8BICEPAQ8hFQEhHhUBFR4IAR4dCAEIHQwBHRsMAQwbAAEbFAABABQAARQQAAEAEAABqagQARCoEwGoqxMBE6sUAaurFAEUqxMBq6oTAROqGAGqqhgBGKofAaqqHwEfqh8BqqsfAR+rHwGrrB8BH6wfAaysHwEfrCABrKwgASCsIQGsrSEBIa0jAa2sIwEjrCABrKwgASCsIAGsrCABIKwfAaytHwEfrR8Bra0fAR+tIAGtrCABIKwhAaysIQEhrB4BrKseAR6rHQGrqh0BHaobAaqpGwEbqRQBqakUARSpEAH4+KkBqfioAfj2qAGo9qsB9verAav3qwH39asBq/WqAfXzqgGq86oB8/aqAar2qgH2+KoBqvirAfj2qwGr9qwB9visAaz4rAH4+KwBrPisAfj4rAGs+K0B+PitAa34rAH4+KwBrPisAfj4rAGs+KwB+PisAaz4rQH4+K0BrfitAfj4rQGt+KwB+PisAaz4rAH4+KwBrPirAfj4qwGr+KoB+PiqAar4qQH4+KkBqfipAbS5+AH4ufgBubj4Afi49gG4sPYB9rD3AbCh9wH3ofUBoZf1AfWX8wGXmvMB85r2AZqk9gH2pPgBpK/4Afiv9gGvsvYB9rL4AbK0+AH4tPgBtLT4Afi0+AG0uvgB+Lr4Abq5+AH4ufgBubn4Afi5+AG5tPgB+LT4AbS0+AH4tPgBtLT4Afi0+AG0tPgB+LT4AbS0+AH4tPgBtLT4Afi0+AG0tPgB+LT4AbS0+AH4tPgBAAC0AbQAuQEAALkBuQC4AQAAuAG4ALABAA2wAbANoQENJaEBoSWXASUllwGXJZoBJQ2aAZoNpAENAKQBpACvAQAArwGvALIBAACyAbIAtAEAALQBtAC0AQAAtAG0ALoBAAC6AboAuQEAALkBuQC5AQANuQG5DbQBDSW0AbQltAElJbQBtCW0ASUNtAG0DbQBDQC0AbQAtAEAALQBtAC0AQAAtAG0ALQBAAC0AbQAtAXu//8AAADg8wAAAMsAAACmAAC1AAAH/////////+7/////////////////////////////////////AwC2//8A4voAAAAH//////kAAAD/////9AAA/////+IA/////43////////////uBVVVVVVUTlVVVVRRVVVUSlVTQ1IhFAFOUk4BUlVVAVVSTgTj2dXO6Ozj393x69/x6/EE8evf3ejv393n393l3eLgBDlHUVlfNkROVS88Rik1IgQiNUZVXy09TVs0RFI7SUAEZGNiYF5kY2JgXl1cV1dQBFBXXGBeUFZbXlBVWU9TTgPv6eTl6+fk6+frBOvo5ePl6eXj6Ojj7OPu7AQiLTU8QDA9Rk49TFVHV0QERFdVTkBTYl1TXWpjZnFsBFFRUVBPX15eXGtqaXVzcQRxc2lcT3BxZ1pubmRsa2kC3dHstagAAgCm5ADS0AJVbXojUwACAFN6AH4AAn55c4qEAAIAhHVzfXcDCQoJ6AwLCAAAAAMAAAvqAF3xV+P2AyIjIQkjJiIhJzwDPCciCUYuEkYvQAMAaGlrA2lpDGkUAxNqaWxqaWhpaGgFAAAAsAD3AAAAswAAAACzCAgICAkABQAHCm8AwQAKDgDCAA4PwgAQwgC/ngU8REVFQ0A9R0pJRj1HSkk9R0o6QgwFDEJKSUZAEEVJRkMTRUZDE0JDEj4NBRV3amttbRd3amttF3dqaxd3ahRyAAUA72dlZmfUYmVmZyBiZmciY2cjZCMCAACWXk21Ar1X37fe7AIAAAAIGT8CPxkAVB1hAgAbIzQ8ZwJlQiJiQl4B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8C//nv////Av//7////wLv4tX///8C///V////AtXj7v///wL//+7///8C7vDe////Av//3v/7/wLeuAT79f8C//UE+t3yAgQtTt028gLyNk6tXI0CTm1/XH2NAo19f4SBgAJ/h3KBe4ACgHtyfl+EAnJLwl80hAKENMLHzOUCwu37zPDlAuXw+/b7/wH///8B////Af///wH///8BDxEAAQARAAERCwABAAsAAQsOAAEADgABDg4AAQAODQEOEg0BDRIlARIIJQElCCUBCAYlASUGDQEGAA0BDQAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAUAAQAFAAEFBwABAAcAAQcSAAEAEg0BEg8NAQ0PJQEPFSUBJRUlARULJQElCw0BCw4NAQ0OAAEODQABAA0AAQ0TAAEAEwABEw8AAQAPAAEhIA8BDyARASAfEQERHwsBHx8LAQsfDgEfHw4BDh8OAR8gDgEOIBIBIBwSARIcCAEcGwgBCBsGARsUBgEGFAABFBAAAQAQAAEQEAABABAAARATAAEAEwABExQAAQAUAAEUGQABABkFARkdBQEFHQcBHR8HAQcfEgEfHxIBEh8PAR8iDwEPIhUBIiAVARUgCwEgIQsBCyEOASEgDgEOIA0BICANAQ0gEwEgIRMBEyEPAaysIQEhrCABrKwgASCsHwGsrB8BH6wfAaysHwEfrB8BrKwfAR+sIAGsrCABIKwcAayqHAEcqhsBqqkbARupFAGpqRQBFKkQAampEAEQqRABqaoQARCqEwGqqxMBE6sUAauoFAEUqBkBqKoZARmqHQGqqh0BHaofAaqsHwEfrB8BrKsfAR+rIgGrqyIBIqsgAautIAEgrSEBra0hASGtIAGtrCABIKwgAaysIAEgrCEB+PisAaz4rAH4+KwBrPisAfj4rAGs+KwB+PisAaz4rAH4+KwBrPisAfj4rAGs+KwB+PisAaz4qgH4+KoBqvipAfj4qQGp+KkB+PipAan4qQH4+KkBqfiqAfj4qgGq+KsB+PirAav4qAH4+KgBqPiqAfj4qgGq+KoB+PiqAar4rAH4+KwBrPirAfj4qwGr+KsB+PirAav4rQH4+K0BrfitAfj4rQGt+KwB+PisAaz4rAG0uvgB+Lr4Abq5+AH4ufgBubn4Afi5+AG5tPgB+LT4AbS0+AH4tPgBtLT4Afi0+AG0tPgB+LT4AbS0+AH4tPgBtLT4Afi0+AG0tPgB+LT4AbS0+AH4tPgBtLr4Afi6+AG6ufgB+Ln4Abm5+AH4ufgBubT4Afi0+AG0tPgB+LT4AbS0+AH4tPgBtLT4Afi0+AG0tPgB+LT4AbS0+AH4tPgBtLT4Afi0+AG0tPgB+LT4AQAAtAG0ALoBAAC6AboAuQEAALkBuQC5AQANuQG5DbQBDSW0AbQltAElJbQBtCW0ASUNtAG0DbQBDQC0AbQAtAEAALQBtAC0AQAAtAG0ALQBAAC0AbQAtAEAALQBtAC6AQAAugG6ALkBAAC5AbkAuQEADbkBuQ20AQ0ltAG0JbQBJSW0AbQltAElDbQBtA20AQ0AtAG0ALQBAAC0AbQAtAEAALQBtAC0AQAAtAG0ALQ="},{"sig":208060769,"v":756,"t":252,"d":"AZaXVgFWl1YBlJRWAVaUVgH///8B////AQAAAAEAAAABgXx1AXV8bgGGgX0BfYF9AZWVVQFVlVYBk5NVAVWTVQH///8B////AQAAAAEAAAABgHxyAXJ8agGBfHoBenx1AZCRVQFVkVUBk5NVAVWTVQH///8B////AQAAAAEAAAABgHxwAXB8ZwGBfHYBdnxxAYyMVAFUjFQBk5NVAVWTVQH///8B////AQAAAAEAAAABf3xtAW18ZAGBfHMBc3xtAYmJVAFUiVQBj49UAVSPVAH///8B////Abm5cwFzuXMBfnxpAWl8YQGBfHABcHxoAYOEUwFThFMBi4tTAVOLUwH///8B////AQAAAAEAAAABfnxlAWV8XwGBfG0BbXxkAYCBUgFSgVIBh4ZSAVKGUgH///8B////AQAAAAEAAAABgoFfAV+BXwGAfGoBanxgAUE9NQE1PS4B9/f1AfX39QH///8B////AYsRhwGHEV4B3pHaAdqRfwGE2XEBcdnUAUI+NgE2Pi4B9/f0AfT39AH///8B////AYsRhwGHEZwB35PbAduTgQFoumABYLqtAUVAOAE4QDQB9vb0AfT29AH///8B////AY0TiAGIEwsB35rcAdyagwFouWABYLmtAVZCOgE6QjYB9vb0AfT29AH///8B////AY8UigGKFA0B8LrtAe26rQFuumABYLqtAQAA/wH/AP8BAAD/Af8A/wEAAP8B/wDoAQAA6AHoALIBAACyAbIAowEAAKMBowDAAQAAwAHAAO0BAADtAe0AxgEAAMYBxgB4AQCReAF4kZ4BkQCeAZ4A8AEAAPAB8AD/AQAA/wH/AP8BAAD/Af8A/wEAAP8B/wD/AQAA/wH/AP8BAAD/Af8A/wEAAP8B/wD/AfXy8gHy8vABQ0wzATNMNQH///8B////AQaLSwFLi4YBjOJ+AX7i4AHThs4BzoZyAfb29AH09vQBP04zATNONwH///8B////AQuMnAGcjIcBkuOCAYLj4AG3ea4BrnllAfb29AH09vQBS1A0ATRQOQH///8B////AQyOAAEAjokBk+SEAYTk4QG3c64BrnNmAfb28wHz9vMBTVs2ATZbQAH///8B////AQ6RCgEKkYsBufCtAa3w7QG3eK4BrnhnAQAA/wH/AP8BAAD/Af8A/wEAAP8B/wD/AQAA/wH/AP8BAAD/Af8A/wEAAP8B/wD/AQAA/wH/AP8BAAD/Af8A/wEAAP8B/wD/AQAA/wH/AP8BAAD/Af8A8gEAAPIB8gC+AQAAvgG+AKIBAACiAaIAtAEAALQBtADnAQAA5wHnAP8BAAD/Af8A/wEAAP8B/wD/"},{"sig":189430999,"v":1944,"t":648,"d":"Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH/8f8B//H7Af/x/wH/8fEB//f/Af/38QH/+f8B//n3Af/5/wH/+fkB//n/Af/5+QH///8B//v5Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af/2/wH/9v8B++7/Af/u9gHx7vsB++7uAfGo8QHxqO4B9wDxAfEAqAH5APcB9wAAAfkA+QH5AAAB+aL5AfmiAAH79PkB+fSiAf/1+wH79fQB//n/Af/59QH///8B///5Af8//wH/PwAB////Af/6PwH///8B////Af/4/wH/+PoB//j/Af/4+AH/+f8B//n4Af/0/wH/9PkB+/X/Af/19AH///8B+/r1Af/5+wH7+foB/z//Af8/+QH/AP8B/wA/AfYA/wH/AAAB7gD2AfYAAAHuAO4B7gAAAagA7gHuAAABAACoAagAAAEAAAABAAAAAQAAAAEAAAABogAAAQAAAAH0AKIBogAAAfUA9AH0AAAB+QD1AfUAAAH/APkB+QAAAT8AAAEAAAAB+gA/AT8AAAH66PoB+ugAAfjm+gH65ugB+OP4Afjj5gH55/gB+OfjAfTg+QH54OcB9eD0AfTg4AH64vUB9eLgAfkA+gH6AOIBPwD5AfkAAAEAAD8BPwAAAQAAAAEAAAABAEoAAQBKAAEAAAABAABKAQAAAAEAAAABAAYAAQAGAAEAAAABAAAGAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQBKAAEASgABAAAAAQAASgEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAHoAAABAAAAAeYA6AHoAAAB4wDmAeYAAAHnAOMB4wAAAeAA5wHnAAAB4ADgAeAAAAHiAOAB4AAAAQAA4gHiAAABAAAAAQAAAAEAAAABAAAAAQAFAAEABQABShEAAQARBQEAIEoBSiARAQAmAAEAJiABBi0AAQAtJgEANQYBBjUtAQAuAAEALjUBACgAAQAoLgEAFgABABYoAUoMAAEADBYBAABKAUoADAEAAAABAAAA"},{"sig":2575602301,"v":2577,"t":3529,"d":"B/////v04wAA///7+OUAAP//+e3LAP/5784A+vDUAPPcAOOuswH///8IAP//////////3//////////2////////+///////////////////////////Cv////////////oA///////////7AP//////////0P/////////j////////7///////+P/////7/////////////wc2IUZYXmFiTDwgS1pfYlA7MlBbYFMzPFRcVCpFWFEcS04zRjQKTFRZXV9hYmJjY2NNVFldX2FiYmNjTVRZXV9hYmJiTVRZXV9hYmJNVFldX2FhTVRZXV9gTVRZXV5NVFpcTVRYTlNNCGNjY2NjY2NeNmNjY2NjY2I3Y2NjY2NjUGNjY2NjW2NjY2NgY2NjYmNjY2NjYwo2WmNjY2NjY2NjYyhdY2NjY2NjY2MxX2NjY2NjY2NIYWNjY2NjYlVjY2NjY2JbY2NjY2FfY2NjX2FjYl1jYVlgVEwK///////////////////////////////////////////////////////////////////////////////////////RCtH/////////////Of///////////wD//////////wD/////////AP///////wD//////wD/////AP///wD//wD/AArFnGEAAAADBAYHCcWXYQAAAQMFBwjFnGIAAAEDBQfFnGIAAAEEBsWcYgAAAQTFnGIAAALFnGIAAMWXYwDFl2PFlwAKAJdjAAACBAYHCAkAYwAAAgQGBwkKUAAAAgQGCAkKAAACBQYICQoAAwUHCAkKAAUHCAoLAAcJCgtiCQoLBwsMCAwKCigpKissLC0uLi8vKiwsLS4vLzAxMSssLS0uLzAwMSssLS4uLzAwKywtLi8vMCwtLS4vMCwtLi4vLC0uLywtLi0uKwErLzIC6gAA7wPoAugDAAAKCAIAADEWHQ8CDx0xFlZiAk1PUXx6hgKGelGKdIIG3QAAAAAAAPPs6ujk4e/s6ufk7uzq5+7s6vHu8Qbx7urn5OEA7+ro5OHf7ujk4dzo5uHc5uHc5N/fBgAMAAAAAGCoCzE3OjuoDDY+QagMOECoDDaoC6gGqAs2QEE7YAkwPkNCOyY3QURBLjpCRDE6QTE6MAaSjIuLiIWBFRMQDQsKGhcVEhAbGRYTGhcUFRMQBhATFBMQCoENEBIRDp4LDg8PowkLDaQGCqIFn5oD7ujh3u3n5N7aAAMA2uTeAtXeAc0AA6gnMjGnIyxtPQADAD0sMSxMLUVgVAMSDgiTDQcDamplA2VqA5NjaZZfZloHAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/CDQAAAAAAAAAAC0AAAAAAAAAJQAAAAAAh8oAAAAAAAAAAAAAAAAAAAAAAAAAAAgAAAAWJy84P0QAAAAnLTY/RfmnACkyPUR5ACouOEIAACw1PwAAMTsAADcAAAAIAAA3Oz9CREVEAD1CRUdJSks7SEtNTk5PRFBSU1NTS1dYWFhRXF1dVmFhW2ZgCGVlZmZmZWVkY2tra2tqamlobW1tbW1sa29wb29vbnFxcXBwcnJxcHBwbm1quwjUbnBxcG5saWQWbW9xb21raABqbm9vbWoAZmxubmwAY2ttbQDTamsBCWgCAAQCwrKH8+z6Av/ykv/s+gJeEx6cIboCuiEeCjAUAisyN0ZHLAIuSDYxSDMHAEXg8/////8AAOn3////AMfy+P//ANTz+f8A2/T6AN31reO1CP////////+SAP///////8/G///////tc//////6ov////+/////5f//9////wH///8K///////////////////////////////////////////////////////////////////4/////+7/+vnn7qrNXgAAB01iYV5VQCc7UWJfWUcmQVRgXE0tQVNdUjc6UlZAMU5IJEIuMQg7NWFjY2NjY2N3VGJjY2NjYxleY2NjY2NBYWNjY2NOYmNjY1xjY2NgY2NiY2MKY2NjY2JhYF5aVU1jY2NiYWBeWlVOY2NiYWBeWlVPYmJhYF5aVU9hYWBeWlVPYWBeWlVPX15aVk9dWlZPWVZPVE9OCk1VWl5gYWJjY2NjYGFiY2NjY2NjY2JjY2NjY2NjY2FjY2NjY2NjX2NjY2NjY1xiY2NjY1JgY2NjRFxgYy48XC4ZOwMAAAAAamtr1tPtA+3TawDr0WjpzOgDACtBTjUaI5klqAOoJSNOKC0nMS0yA2JfXFchHRoKBBEDEQQaVwoAGAWJjwbw7+zr6uno7u3s6+rp7u3s6+ru7ezr7u3s7u3XBtft7Ovq6egA7Ovq6egA6+rp6ADq6egA6egA6AAGqAklLzExMKgKLzc6O6gMNj5BqAw4QKgMNqgLAAYACzZAQTswDDA+Q0M6ADdBREIAOkFEADtBADtmBgwJBgQBAJERDgwIBQMVEg8LCBYTDwwVEg8RDo8Gjw4PDAgDkY0LCwkGlIoHCAeXhwQGmIoDl4eUhgLpAAbqAOAC4AAGAAcAAg4XaRMeAAIAHmkAWjYCjYeAgnxTAlN8gFV5VgrRMwAAAAAAAAAAAP////////////////////////////////////////////////////////////////////////8K/////////////wD/////////////////////////////////////////////////////////////////////////CgAAUQAAAABiCgsNwKJpAgUHCQsNDsCiaAIFBwkLDMCiaAIEBwkLwKJoAgQHCcCiaAIEBsCiaAEEwKJnAcCiZ8CiwArAomcBBAYJCwwODaJnAQMGCAoMDhBlAQMGCAoMDg8AAwYICgwNDwEFCAoLDQ8EBwkLDQ4GCQsMDgcLDA4JDA4KDQsKKisrLC0uLy8wMDArKywtLi8wMTEyKissLS4vMDAxKissLS4vLzAqKywtLi4vKSorLC0uKSorLC0pKissKSorKCkmCiYpKywtLi8wMTIwJyosLS4vMDExMigrLS4vMDExMiksLS4vMDEyKS0uLzAxMSouLzAxMSsvMDAxLC8wMSwwMC0wLQL////088ACv/P/rvGMAsAKFZwgXgJeIBURMBwCLTI0SEkqAipJMzFINQg9NzDiAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAIAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABjAAAACAAANz9GTVNYXAAAOkJJUVhdAAA3PUVMVAAANDlARwAAMDU6cwAkMYW5AAAAAAgAAAAxOkdUXVwAACw1QU5ZYgAnMTxJVF0PLjdDT1koMj1KVCw5RE8yP0o4Rj8I4CUAAAAAAAAAcXBvbm1rarVzcnFxcG9ucnJycXFwcXFxcHBub29ubGxsaGljB2RrbW9vbWwCZWttbm5rTGZqbG1taWZqbG1rZmpra2VpamVoZA=="},{"sig":1066564629,"v":943,"t":1141,"d":"Bv//////+8D/////+sH/////yv///87//9P/1dcGwPv///////v//////////////////////////wazhISEhISEhISEhISEhISEhISEhISEhISEhISEBoSEhISEhLOEhISEhISEhISEhISEhISEhISEhIQB493jAeLc4gEAAAABAAAAAckAwgGwAAcG2dnX19fX1tjX19fX09rZ2dnY3Nzb29zc29PSfgZ+1d3c2tfXqtTc3NnX4dPc29ln09vbLdLbANEABgBaAAAAAAAAZgIBAQEAUwAAAHV5FBR1eRRqcAIGAnAUFAABAFwMFBQAAgANExMAAA4TEwAMEwALAAbHFwAAAAAAzBwAAAAAwyEQCgoQEBAQEBAQBQUABgADDAsGAAAAAgsKBQAAAQoJBAAACQkAAAkAAAAB6gJyAWEEXgEAAAYBBgAAAQAAAAEAAAAGyMfGxcTEw9LS0dDPz9PS0dHQ09LS0dTT0tTTzAbe39/e3d3R3N/e3d3c297d3dzb3d3c2t3c2tzXBm1wDQ0MCwp4cRQSEhF4chQUEnl0FRR6dRV6dQAGAHUVFBIRClYWFRMREQAVExIRABQSEgATEgASAAYAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAQEAAQFoBsUFBAMDAwMJBQQDBAMABQQEAwAEBAQABAQABAAGz////////87//////83/////z////9b//93/2wb////////P////////////////////////////BoSEhISEhLmEhISEhISEhISEhISEhISEhISEhIQGuYSEhISEhISEhISEhISEhISEhISEhISEhISEhAZ8fHuUuY9J3Nvb2tnZ5ubl4+Lm5uXj5eTk2djfBtrU3Nzb1TjZ09vb2tPY09va2djS2tnY0tnS0dEGAGEAAAAAAG5xDgwLC3p1FRYUenUWFgBYAABkAAYAZAAWFAsAVgMAFRMLAAIAFBMAAQATAAEAAAEABgAAAAAAAAABAQEBAQEGBwcHBwcHBwfSHADOGsMGsxgLBQUAABcAAAUFAAAAAAUFAAAABQAAAAAAAAHY1tgB29fXAQAAAAEAAAABtQK6AcEAAAbd3dzZ2NfX4+Lh4ODf4+Lh4ODj4uHg4+Lh4+LXBsbS0tLS0dDF0dHR0NHF0dHQ0MTQz9DDz8/BzsEGAFUAAAAAAHV4ExMTEnV4ExMTdXYSE3V1EnV0cAZwdBITExIAbRASEhISCRISERIMERESChARChAKBskTAAAAAAADAwIBAQADAgIBAAMCAQECAgECAQABAgAAAWxphwFffQABEQAAAQAAAAEAAAABAAAA"},{"sig":1616780997,"v":2664,"t":888,"d":"AQAAAAEAAAABAAAAAQAAAAFhYWEBYWFhAScoHAEcKB4BAAAAAQAAAAEAAAABAAAAATc8rQGtPLUBPFq1AbVa1QFasdUB1bHyAbHE8gHyxOsBxKjrAeuoqQGoYKkBqWB3AWBcdwF3XE0BXK1NAU2t4QGt1eEB4dX7AdXl+wH75f8B5eT/Af/k/wHk5v8B/+b/Aebp/wH/6f8B6eb/Af/m/wHm6f8B/+n/Aenr/wH/6/8B6+n/Af/p/wHp6/8B/+v/Aevp/wH/6f8B6eT/Af/k/wHk3v8B/97/Ad66/wH/uuwBum3sAextzAFtN8wBzDetAR9INwE3SDwBSA88ATwPWgEPfVoBWn2xAX1isQGxYsQBYpfEAcSXqAGXHqgBqB5gAR5XYAFgV1wBV2FcAVxhrQFhoq0BraLVAaIh1QHVIeUBIaHlAeWh5AGhjOQB5IzmAYyi5gHmoukBoh3pAekd5gEdsuYB5rLpAbKD6QHpg+sBg7TrAeu06QG0FekB6RXrARWx6wHrsekBsYTpAemE5AGEr+QB5K/eAa8S3gHeEroBEm+6AbpvbQFvH20BbR83AQAAHwEfAEgBAABIAUgADwEAAA8BDwB9AQABfQF9AWIBAQ1iAWINlwENC5cBlwseAQsSHgEeElcBEg1XAVcNYQENFGEBYRSiARQQogGiECEBEBMhASEToQETEKEBoRCMARAOjAGMDqIBDhGiAaIRHQERER0BHRGyARERsgGyEYMBERKDAYMStAESE7QBtBMVARMRFQEVEbEBEQ+xAbEPhAEPDIQBhAyvAQwCrwGvAhIBAgASARIAbwEAAG8BbwAfAXl4AAEAeAABeHoAAQB6AAF6ewABAHsAAXt7AAEAewEBe3sBAQF7DQF7ew0BDXsLAXt7CwELexIBe3sSARJ7DQF7ew0BDXsUAXt5FAEUeRABeXkQARB5EwF5eRMBE3kQAXl5EAEQeQ4BeXsOAQ57EQF7exEBEXsRAXt7EQERexEBe3sRARF7EgF7exIBEnsTAXt7EwETexEBe3sRARF7DwF7ew8BD3sMAXt5DAEMeQIBeXkCAQJ5AAF5eQABAHkAAfX1eQF59XgB9fR4AXj0egH083oBevN7AfPzewF783sB8/J7AXvyewHy9XsBe/V7AfX1ewF79XsB9fN7AXvzewHz83sBe/N7AfP0ewF79HkB9PR5AXn0eQH09XkBefV5AfX1eQF59XkB9fV5AXn1ewH19XsBe/V7AfX1ewF79XsB9fV7AXv1ewH19XsBe/V7AfX1ewF79XsB9fV7AXv1ewH19XsBe/V7AfX1ewF79XkB9fV5AXn1eQH19XkBefV5Af//9QH1//UB///1AfX/9AH/+PQB9PjzAfjp8wHz6fMB6dPzAfPT8gHTv/IB8r/1Ab/e9QH13vUB3vP1AfXz8wHz//MB8//zAf//8wHz//QB///0AfT/9AH///QB9P/1Af//9QH1//UB///1AfX/9QH///UB9f/1Af//9QH1//UB///1AfX/9QH///UB9f/1Af//9QH1//UB///1AfX/9QH///UB9f/1Af//9QH1//UB///1AfX/9QH///UB9f/1AfT2/wH/9v8B9vf/Af/3/wH3+P8B//j4Afjf+AH43+kB36TpAemk0wGkWdMB01m/AVmcvwG/nN4BnOreAd7q8wHq+/MB8/v/Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B//j/Af/4/wH49P8B//T/Aa219AH0tfYBtdX2AfbV9wHV8vcB9/L4AfLr+AH4698B66nfAd+ppAGpd6QBpHdZAXdNWQFZTZwBTeGcAZzh6gHh++oB6vv7Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af/s/wH/7P8B7Mz/Af/M+AHMrfgB+K30AYhWgwGDVkwBAJgAAQCYkwECOF4BXjgDAXMVAAEAFQEBaEh2AXZIXwEAAAABAAAAAVVtcwFzbXgBAAAAAQAAEQEYAFQBVAAAAT4UBgEGFAABSQAAAQAAUAEpKjEBMSowAf///wH///8BAJMAAQCTkAEWrGQBZKxCAWFKCgEKSqsBta1KAUqtrwGGNoUBhTY1Af///wH///8BAEcAAQBHcAEUpTsBO6UkAVFGCgEKRqsB96ZhAWGmrwGLJYwBjCUtAQAAAAEAAAABAAAAAQAAAAFhYWEBYWFhASknHgEeJxwBAAAAAQAAAAEAAAABAAAAAenm/wH/5v8B5un/Af/p/wHp5v8B/+b/Aebp/wH/6f8B6ev/Af/r/wHr6P8B/+j/Aejm/wH/5v8B5tn/Af/Z/wHZsP8B/7DxAbBS8QHxUs4BUjzOAc48sQE8PLEBsTyuATxtrgGubcsBbbzLAcu87AG83OwB7Nz/Adzo/wH/6P8B6On/Af/p/wHp6/8B/+v/Aevp/wH/6f8B6eb/Af/m/wHm6v8B/+r/Aerm/wH/5v8B5uv/Af/r/wHr6f8B/+n/AYap6QHpqeYBqR7mAeYe6QEesekB6bHmAbF05gHmdOkBdLXpAem16wG1HusB6x7oAR6x6AHoseYBsW7mAeZu2QFua9kB2WuwAWsUsAGwFFIBFEtSAVJLPAFLLDwBPCw8ASxcPAE8XG0BXBhtAW0YvAEYqbwBvKncAamD3AHcg+gBg7ToAei06QG0FekB6RXrARWx6wHrsekBsYXpAemF5gGFs+YB5rPqAbMZ6gHqGeYBGbLmAeay6wGyhusB64bpARQQhgGGEKkBEBCpAakQHgEQER4BHhGxAREQsQGxEHQBEBF0AXQRtQERELUBtRAeARAMHgEeDLEBDAexAbEHbgEHAG4BbgBrAQAAawFrABQBAAAUARQASwEAAEsBSwAsAQAALAEsAFwBAAlcAVwJGAEJCRgBGAmpAQkPqQGpD4MBDxKDAYMStAESE7QBtBMVARMRFQEVEbEBERSxAbEUhQEUEIUBhRCzARASswGzEhkBEhAZARkQsgEQFLIBshSGAXl5FAEUeRABeXsQARB7EAF7exABEHsRAXt7EQERexABe3sQARB7EQF7exEBEXsQAXt7EAEQewwBe3sMAQx7BwF7ewcBB3sAAXt5AAEAeQABeXkAAQB5AAF5eQABAHkAAXl5AAEAeQABeXsAAQB7CQF7ewkBCXsJAXt7CQEJew8Be3sPAQ97EgF7exIBEnsTAXt7EwETexEBe3sRARF7FAF7exQBFHsQAXt5EAEQeRIBeXkSARJ5EAF5eRABEHkUAfX1eQF59XkB9fV5AXn1ewH19XsBe/V7AfX1ewF79XsB9fV7AXv1ewH19XsBe/V7AfX1ewF79XsB9fV7AXv1ewH19XsBe/V7AfX1ewF79XkB9fV5AXn1eQH19XkBefV5AfX1eQF59XkB9fV5AXn1ewH19XsBe/V7AfX1ewF79XsB9fV7AXv1ewH19XsBe/V7AfX1ewF79XsB9fV7AXv1ewH19XsBe/V7AfX1ewF79XkB9fV5AXn1eQH19XkBefV5Af//9QH1//UB///1AfX/9QH///UB9f/1Af//9QH1//UB///1AfX/9QH///UB9f/1Af//9QH1//UB///1AfX/9QH///UB9f/1Af//9QH1//UB///1AfX/9QH///UB9f/1Af//9QH1//UB///1AfX/9QH///UB9f/1Af//9QH1//UB///1AfX/9QH///UB9f/1Af//9QH1//UB///1AfX/9QH///UB9f/1Af//9QH1//UB///1AfX/9QH///UB9f/1Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B//b/Af/2/wH29P8B//T/AfT2/wH/9v8B9vr/Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH/8f8B//H/AfHO/wH/zv8BzrH/Af+x9gGxrvYB9q70Aa7L9AH0y/YBy+z2Afbs+gHs//oB////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8BAIcAAQCHjgEWrJMBk6w/Aa5MCgEKTLABZKJtAW2ipgGLLoUBhS45Aer/7AHs//8BAGUAAQBlGwEPnFIBUpwAAUIOCgEKDqoBSh0AAQAdVAGKKoYBhiowAUyjcAFwozQBAIYAAQCGlgEWrBEBEawAASwYAAEAGEoBvFROAU5UZAFtAAABAAAAAf///wH///8BAJAAAQCQhwEarEwBTKw8AVFGCgEKRqsB/7RyAXK0swGLJYwBjCUt"}],"stats":{"ray_samples":48,"radius":0.78,"source_meshes":9,"source_tris":4168,"vertices":24750,"tris":20968,"occluded_vertices":15998,"min_visibility":0.0}};
const AO175_TOUCH={"v":1,"meshes":[{"sig":609698189,"v":3435,"t":2624,"d":"AgoOE+70EgIS9BMK/xACJC8nZ1V9AnxTJF06FwKmXxqtYpgCmmIURwAAAm4UIDIEEgIFACV8AAAC7qAA/6rDAsOqAH4OAAIAVAAuAGkCawAAFQDtApxEeKhbqwKqW3hfABQCflwRVV4cAh5dEzA5JwMT3P//+v//+v8RAxH////d//////8DI9j//zfT/zLUFwMT1P//nP//0f//A5k5AEUANAAAIwADACMASRMAZQBEFgMwaUvdbiWCAAAAAwAAe9oAAObq5fkDAADp9AsAAAwAAAMAAAD0AAAA4wD0AwAA//oAAPn08eoD6O/59ebw4zbs4QNpaxkOAHQ7AICZA6SBPA5RZkhSZlIDEa3i+THO+jfRJgMo0Pr/2P/7////Af///wH///8B////BOL2//////b//+32/+737gRKSkhHN2ZnZmYyMjFHRxYEJkg4ZzpoSDlcgEdaaTecBN3Y4eHn6t7l9/kAAOAA+QT1AADI4eMAAAD6rwD6+fsE9PP5//8AAAD/AAAAAAD0BPQAAP//8wD/9Pn/AP/u+wT17v///+OZ///5ACHu5N8EzuwA+v/c6wD50+EA0QDnBA5Qi2qdS0pKSDo8PmZmUgRTZz5EpFNnPS9SZ1tRXD0E//Pz8/T6+vr6////////BP//+vbu///79v//+////wH///8B////A//////////5/+4D6P///////////wM5////Xv//Pf+cA53///////////8D5PX09AAAAADj+wP62AD6+l0AcQD7A/toLNQAcY4AYvsD+2KO1GiDADIA2AP/+VX/AAAAAADnA+UAAP/6AAD6APkDpf///0D//17/PAM8////////////A+7////4//////8B////Af///wH///8B////Af///wH///8B////Avr6/wAA+gL6AP/58/8C3v//APbdAt32/////wL///8AAPkC+QD/+fP/Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wL////z//8B////Af///wH///8C////8///Af///wH///8B////Af///wH///8CGt4UvMXvAcC5ugIavO+h6uUBwCq5Ahqh5ddgTAHAxSoCGtdMS/VBAcDGxQEaQdwBwCHGARrc7gHAuiEF+gAAAHOR+AAAf7PuAH27wHW7ZLiqB/oAAAAAAOL6+QAAAADi79wAAADi79wAAOLv3Azi79zd79bvywbf//+5ueL6//+5ufv1//////X////6////////BvoAAAAA5d8AAIQAtAAAhAAAAEkAABsAWD19b5EH3+QAAAAAAPr/uQCEAADi/7kAAAAAuQAAAAC5AAAAuQAAAAD6BR0E9////y8E+f//MQD5/zAA+jGCJwH///8G////////v////////////////////////////wa/+f//////K/v/////Pvn7//8A9Pb/AADzDQkdB/////////S//////////////////////////////////////wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wX//////////////////////////9MF0///////xf////+9////zv//Cf8KBf//////////////////////////NAU0//////88/////0X///9J//9N/04F//////////////////////////9ABUD//////zj/////L////yn//7X/rgKAAgBpea4CrnkAtoS7AhglSHdxkAKQcUhOiXoCXVJSYkl4AnhJUmkyWQXBxMfJy83a3eDi5N7h4+Xg4uTf4doF2+Di4+PM3eHj5OPd4uPk3uHj3eDaBaePOm6BjaySYYWZpYZ1j51+gJO2jwWPtoCPmY1ji5iipYygqa2hsLSvurgFhoF7dG1lnZeQiYGinJWOpZ+YqKGgBaannpSHbJ+gl42AmZmPhZKSiIuKhAKWoqfs6P8C/+mt/+r/AmGLl+zt/wL/7Zf/8/8Cd2BJ+Pr/Av/7Q//7/wH///8B////Af///wImOTo8P0ACOi8nKRoVAicvOhk5JgHm5OYBwL28AZIGjwGPBgABAKsAAQAAAAHPx8wC7ezr6ejfApYACpEAkQKRAAoAOg4CAAAAIAAAAgAAogCjpQHh3uEB4d7eAZcglwGXIAgBAJ8AAQCfogHl4+MB4+PiAZcTowGjEwcBALkAAQC5tAHi3OIB4tzfAgIAJZARkQKRESUNFQ4CAACvBAUDAgMFrQK1sgL//////wACAP//AP8AAv//8v/5AAIA+fIA7wAC8tBM780AAgDNTAA+AAJMfYo+dQACAHWKAIoAAoprm4pzAAIAc5sAbQACm8fIbZQAAgCUyACUAALIrHyUewACAHt8AFgAAnxPJFgxAAIAMSQAEwACJAwAEwAAAQAAAAEAAAACAAAAANcAAgAA+9foAAIA6PsA8wAC++3K8/YAAgD2ygDyAALKPWry6gACAOpqAOAAAmqCaeDhAAIA4WkA5AACaanh5PAAAgDw4QD4AALh+P/4+wACAPv/APsAAv////v7AAIA+/8A/wAC//////8AAgD//wD/AAHaOcYBxjmVAZU5kQGROZsBmzmUAZQ5zQHNOcoByjmqAao5gAGAOREBETlvAW85UwFTOVcBVzlWAVY5pAGkOdIB0jneAd452gEw60QBM+swATjrMwEA6zgBAOsAAQDrAAEA6wABMesAATLrMQE36zIBP+s3ATDrPwE16zABNus1AT3rNgEs6z0BOessAUTrOQE+JVYBViU/AQBsAAEAbH4BAAAAAQAAAAEeFwABABdKAXsATQFNAAABAAAAAQAAAAG/2K4BrtjqAQBYAAEAWGsBER4+AT4eFwERCAUBBQhrASgLegF6CwABXCBwAXAgKwHw9gQBBPbqAQVyAAEAclABGqtFAUWrOwEKAgcBBwI1AeusZQFlrAABgTJzAXMyLwH///8B////AQCOAAEAjncBFaxdAV2sRwFnPQoBCj2nAT2rogGiq7EBhjiFAYU4JwH///8B////AQSQAAEAkJIBFqtHAUerPAE+RQoBCkWwAcK37QHtt7gBjDSFAYU0NAH///8B////AQB4AAEAeIsBGqx3AXesSAGWTAoBCkywAUm2oAGgtrUBgDOMAYwzMgHA2d8B39nvAQCUAAEAlCoBAhosASwaJgE/RgsBC0awAZhDxwHHQ30BfDqKAYo6NwWQawAAAPqydAAA/7htAPa2aMq1XKsG//+5ubmEkP//ubm3a///udo5///uGP/5AP8AUQLRAP/c//oGkLkAAAAA0XYAAAAA9QCEAAD5TAAA+QAA+QD5+gbRAAAAALmQAAAAubmEALm5ubkAubm59Lm5////Bf////YMIf//9hEz//cQOPkJOU84KwYh////////Ef//////AP////8A////QP//Lv+0Af///wb///////8h//////8R/////9X////7////////BiH///////////////////////////////////8CsLa6ZndMAkx3ugCHAAKRS3x3chQCFHJ8K4xIAnhqWmRPWwJbT1pXNVMFMC8nQQAE////////////////////Bf//////BP///////////////////wUqND5GR07///////////////////8F//////9O////////////////////BT42MCqqrf///////////////////wX//////63///////////////////8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8C////7O6ZApfu/6ToqQL////r7WcCZ+3/ifGWAv////f4dQJ69/9j+0oF293e39/e3uDh4uLe4OLj3uDi297CBcDd4ePk4MPf4+TkxuHk5cnj5svkzAWVUoSerbaasIKerqGFeZSojnSvmaQFpJl0lK62klWJp7hAfaCxaZarf6ONBaehm5SNhq6oopuVq6agmaijnaOdiwWHmJaSjn+BkY+LhnqKiIR0g4Fte2YB////Af///wH///8COjklPzxAAiUfFBgaJwIUHyUsOToB4d7kAeTe3gGXCZcBlwkbAQCsAAEArKUB7enwAc/HywKRAA6RAJYClgAOADoKAgAAmwEAAAIAOwAAAAABu7e+Ad3U2QGQAJIBkgAGAQAAAgEApbgB4N7dAd3e3AKRCwqQEQICAhEKABQnAgAAtAAAAAIAALQAt7QB4N3iAeLd3wGoBpYBlgYNAQS3AAEAt64C//////8AAgD//wD/AAL//////wACAP//APsAAv/35Pv6AAIA+uQA9AAC5LNh9O8AAgDvYQDnAAJhcQDn4gACAOIAAOEAAgAAOOHiAAIA4jgA2wACOGqA2xgAAgAYgAA+AAKAAAA+WwACAFsAAFYAAgAAAFYAAAEAAAACAAofAAAAAgAAHwAQAAIfTHsQNgACADZ7AFgAAnusxliCAAIAgsYAkwACxsWfk48AAgCPnwBvAAKfYolveAACAHiJAIgAAomCT4hxAAIAcU8APwACT8b0P9IAAgDS9ADvAAL0///v+AACAPj/APsAAv////v/AAIA//8A/wAB2jzdAd080QHRPKIBojwpASk8LgEuPCkBKTwqASo8AAEAPIEBgTypAak8ygHKPM0BzTyUAZQ8mgGaPJEBkTyVAZU8xgHGPNoBMOxEATPsMAE77DMBQew7ASvsQQE27CsBN+w2ATHsNwEy7DEBN+wyAQDsNwEA7AABAOwAAQDsAAE97AABLOw9ATnsLAFE7DkB////Af///wEAZgABAGZ/ARarAAEAqwEBQ0QKAQpEqwHEeH8Bf3iNAYcpiwGLKSkB0P/WAdb//wEAGgABABpmARSsJwEnrCABAAAKAQoAsAHcGbMBsxlKAZAghgGGIDABGQEAAQAB8AEAdU8BT3VnAQNFDAEMRQcBAAALAQsAqwF9AGgBaAAAAQAAgQGBACABeFhpAWlYUwEAngABAJ55AQAwQgFCMDEBLAMAAQADDwE8M2wBbDMAAQAAAAEAAAAB+//3Aff/+QEEXwABAF8fARarRwFHqzwBCwIAAQACeQGfos0BzaKPAYw0hQGFNDQB////Af///wEAgQABAIFgARqsdwF3rEgBlkQJAQlEsAFKtpABkLayAYAzjAGMMzIB////Af///wEAkwABAJOSARarRQFFqzsBP0YLAQtGsAGTrewB7K2vAYY0iwGLNDc="},{"sig":235706444,"v":1868,"t":1530,"d":"AmZ8f3qDYwJjg396gn8Bd4hgAWCIRgEVL9wB3C88AVt08wH1dL8C++3p/wLoAugC6fQA/wHC/x8BH///AQjOEgESzgoBXkN5AXlDhwN9ipCMX6/GZrF9A32xxoyKxs+a0JgDg3FtZII4VW5cQAM/XVZkVnFiR3Q8AwAcAEcAAABsAEMDQwAARwQAAIQAvgN5WdPHQp3niczAA7/L58fr9KT/5PYD6vr//wAA/wAA+wP7AP//////////Af///wP////6///0/5/JA8vCub86AAACAgADAAIAwCIAAAAAPwM9WUIwa15wgD2EA4Q9cDBtW3FvZl4EjIuLjYrL0NTW0tfcys2YBJjN3NaKktLh1ZHW4orYiQNkX15aYmVodHE8AzxxZ1tOb1VRWDsDQQBYAAAAAACZvgO+mAAAwJYAwsHcA8X///+d///j//oB////Af///wT/////+v///9z//wj/1voD+v///+7//5r/yQPJ////+///////A7/Cw9sAAEQAAEIDQgAy2wAAxVEAAAMwR0k2cW9uZmVeA15lbjdaZ1dVWFEDireggd7Uvd3RigOK0b2BuruboZyCA1upkHBWln5acTwDNGl3bEJfYTpMLAMAAAAAAAAAw/LeA+DyAAD59AD68/oD///7///78P/5/wP/+vr/AAD/AP//A/kALdQAbYMAYfgD+GGD1AB5NTM13QP/AAD6//rj//v/A///8///+v/7//8D3vr6/8nu7gAAAAMAAO7/AAD0AAAAAzdGPS9YfHBZm1EDR5ZpJ6aASI1gawKAiFKeoYACgKFSh19RAmtwP1ZUKQI7ZEo/PygCAAAASPT6Avr0APru+QH///8B////AuP//zH33QLd9/////8B////Af///wL///pLAAACAAD6AO4AAiQpF1NYawJxZSB4OEYCZoRna21KAQAAAAJma0puJRQBAL4AAmZuFG5kxwEAbL4CZm7HCNOmAQBsbAFmpkkBAMBsAWZJSgEAAMAE/////+7////v///w//H0BO7//////////////////wQ0QUFBNzZBQUE2QUE3QTgEN0FBQTQ6QUFBO0FBPEE+AePf4wHk4OABkgCQAZAABgEApAABAKqrBODe3dza4N7d3N/e3d/eugS63t3c2rjd3Nq33Nq22q0EkBAPEBOQERETjxAQjg9gBGAPEBMTAA8SFAAQEwARAwQKCQk4xAsKCjgKCgkJCQAEAAkJOMQACTjFADfEJcSyAZ2SrgGbhJUBSwBXAVcAAAEAoQABAERIBNHQzszL19XT0tfV09fW2QTh3dzb1N3c29rc29rb2toEjBISFBSREhIUkRISkRCRBJEQEhQUCBEUFgoTFQoUCwQHCAgJYQoKCwsKCgsJCQEEAAUFLK8AAyyvACuvI66oA//////////f/wAB////Af///wP/////8vb/pbMrAf///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8C//////+UApT//7f/vQL////6+cACvvn/p/jrAv////XwOwI78P8c6Q0C////4N0CAgTe/wHdAAL////NzQACAM3/ANEAAwBiPU2tkmT///8D//9kTP//AP///wMXGZJpAK4A////A///AGX//wD///8DcWZNFgAADf///wP//w0W//8p////AxEIAwAWIEX///8D//9WAv//AP///wMAAAAtRFBa////A///WSH//1////8E8//////z////9P//9P/0BP/////z/////////////wQ8QUFBMUFBQTJBQTNBNDUEMUFBQTxBQUE7QUE7QTs8BL65uLe15+fn5ujo5+no6ATo6Ofmtejn5uPn5uTm5eUEZgAAAACPDw4PjxAPkBGPBI8RDw8AERARERASEhITEwQAAAAiqAAAAC4AAAAAAAAEAAAALqgBAS+1ADC2L7e2Ad7a4AHf2t4BlAWTAZMFAAEArgABAK6tAeXj4ATQ1NPR0M/T0dDN0dDL0MoEkQoMCwuREBASkRISkRKNBI0SEhILEhIUExIUFRQWFAQAAAAbpwAAAB8AAAAAAAAEBAQEAVMEBAJWBANYA1hYAaOalgGsr54BXgBOAU4AAAEAUgABAK6qA3pu+/9o3f9G/y0D///gev//uP///wN64P//bv//+///A/+mBF7fAGKPgSsDXoP//2z///v//wP//4Ne/+8E/6b/A3qCiZC4s67///8D//+ukf//sf///wONkJOVtbKw////A///rZr//67///8DlZSUk7GvrP///wP//6yT//+p////A5KPjIijo6T///8D//+jiP//n////wN6c2tkg4WI////A///hmP//4H///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wL//////wACAP//AP8AAv//////BwIH//8I/wAC////+/oAAgD6/xX6FwL////39BECEvT/EPQOAv///97cAAIA3f8A3AADIBUQC1NPS2dmwAPEZkwAzWJP017ZAwAAH2goXAAwLP8D/ysAaf8oAP8l/wN3cW45AQCJFhP/A/8TiTn/D2b/BP8DJRoXEHt/gwAA+QP5AIIQ+DWI+BL3AwAAACVuzUlMTrsDvk1HDrhPTbFRqw=="},{"sig":3905047979,"v":769,"t":397,"d":"AgD//wD/AAIA//////8CAP//AP9XAnn//////wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8CVv//AP8AAgD//////wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8BcnFZAf///wFyWS8B////AXIvoQH///8BcqGTAf///wFykzIB////AXIyWQH///8B////Af///wH///8B////AgAAWwAAAAFbdlsDdgAAAG0AAAAAAAMAAAB2AACAAHhbAf///wH///8B7wDuAe4AAAEVIyIBIiMtAf///wH///8Bxxa7AbsWHgE5RE8BT0RXAvLw7e3p3ALc6e3S4QACnj1UlwAAAgAAVAkAEwJ3eHgAAA4CDgB4CQAFAd4A4AHgAAABACgQARAoSgEcDjMBMw4fAeQA5AHgAAABEEoLAQtKQgEuFygBLBsbAu/XAP///wL//wD///8CAAAFYgDvAu8ABdwAAAIEAQAAABICFQAAHQAkAv+E0ISEhALQhP/5//8C/+L54uLiAvni//n5/wH///8B//n/Afn/+QH5//8B////Af///wL//////+IC4v//hP/zAf//+QL5//9c//kB////Av///7n/+QEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAIYHCAmLRcCGC8hHjUiAkpWTGl5QwJDeUxObUQCJiEcNi8cAh0wHRkqFQH///8B////Af///wH///8CVQAAAAAAAwAAAHUAAHMAAAABdVVgA1V2fnUAAAAAAAAB4gDkAeQAAAERRwABAEcnATMcGwEbHA8C6dQA8u35AvntAPfm9gIACROTAKYCpgATPQBTAg0KBgAAegJ6AAZ5AHkB////Af///wGrJLcBtyQaAVBYPAE8WEYB////Af///wHoAPAB8AAAASMwFgEWMCIC///////uAu76/9f6AALr3ABjAAABAAAHAhggJgAAAwIEACMBAAAB3QDdAeMAAAEMQA0BDUBHATAhNAExHiEC/4TKhISEAsqE//n//wL/4vni4uIC+eL/+f//AfP//wH5//8B+f//Af///wH///8B////Av//////6ALo//+E/+4B///5Avn//1z//wH///8C////v//5AQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAiAiJC4yGQIZMyQdOCACS1ZMbHhDAkN4TE5pQAInIx02MBsCHDIeGCoT"},{"sig":4067715219,"v":4015,"t":1686,"d":"Af///wH///8B////Af///wP2/wAk/wAkACQiBCQA6Pr4AAD5+AD5+Pn49wH49vgE9vn5+fj7+/v6AADoAAAkA/X19PTt7Ovp598D3+fr9Njk6tLevAO1ppKJh3gvdRQQAxAUL4kOGCALFgkDIB8MORkYFgIAywPLABY5zgAV0gDWAeO05QHltNwBEAkmASYJkQHO1NcB19TdAePW4wHj1tYBMYUxATGFhQHW4dYB1uHgAeLd3gHe3bEBLJQNAQ2UDQHa3ssBy97VA+Da17ns6+Lw8PcD9/Diufbv4PXt9QMMDg4NexMVkYC2A7aAFQ2uLRehHY4DyM3Q0wcHBhkXHgMeFwbTHBUCEBREAf///wH///8BzKTRAdGkpAEq2ygBKNvcAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQD0AAEA9PkBAAAAAQAA9AEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEA8wABAPMAAQD/AAEA//MBAP8AAQD//wEA/wABAP//AQD/AAEA//8BAP8AAQD//wEA/wABAP//AQD/AAEA//8BAP8AAQD//wEA/wABAP//AQD/AAEA//8BAPkAAQD5/wH0//kB+f//AQD/9AH0//8BAO4AAQDu/wEAAAABAADuAQAAAAEAAAABAAAAAQAAAAEA8wABAPMAAQD/AAEA//MB8/8AAQD//wH///MB8///Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Afn//wH///8B////Af///wH///8B////Ae7//wH///8BAP/uAe7//wEAvwABAL//AQD/AAEA/78B8/8AAQD//wH///MB8///Af///wH///8B////Af///wH///8B////Af///wH///8B//P/Af/z/wH///8B//vzAf///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8Bv///Af///wH//78Bv///Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH/6f8B/+n7AfPf/wH/3+kB++LzAfPi3wH77/sB++/iAfvr+wH76+8B++D7Afvg6wH/7/sB++/gAf///wH//+8B////Af///wH///8B////Af///wH///8B////Af///wH/9/8B//f6Af///wH/+/cB//b/Af/2+wH/+P8B//j2Af///wH/+vgB////Af///wH///8B////Afvv/wH/7/sB6WL7Afti7wHfJOkB6SRiAeIn3wHfJyQB7yHiAeIhJwHrJe8B7yUhAeAi6wHrIiUB71bgAeBWIgH/9O8B7/RWAf///wH/+/QB//X7Afv17wH78P8B//D1Afri+wH74vAB9+D6Afrg4gH75vcB9+bgAfbc+wH73OYB+OP2Afbj3AH68PgB+PDjAfv1+gH69fAB+/H7Afvx9QHv1/sB+9fxAWIp7wHvKdcBJF5iAWJeKQEncCQBJHBeASFnJwEnZ3ABJW8hASFvZwEiWyUBJVtvAVYmIgEiJlsB9NNWAVbTJgH77/QB9O/TAfXY7wHv2MoB8J/1AfWf2AHiVPAB8FSfAeCZ4gHimVQB5qbgAeCmmQHcl+YB5pemAeNY3AHcWJcB8MjjAePIWAH11vAB8NbIAfHM9QH1zNYB1wfxAfEHzAEpTtcB104HAV6QKQEpkE4BcLBeAV6wkAFntXABcLWwAW+vZwFnr7UBW4xvAW+MrwEmS1sBW0uMAdMJJgEmCUsB78rTAdPKCQMAAP//AAD/APUAAv//APQAAAH///8E//////////////X0AAAAAU5VTQFVUlUBUk5OAU5SVQIAAPkAAAYCBADxBsznAjxHQQACIQIhAkEiGgoCF2xuDWwAAgBobW1tcAEAzuEB4tnvAQAAUQFRAHgBAHd8AXp0cQLn4+zr4+8C7+Ps4+ngAkRdbD1WIgIiVmw1Y0ECcG1namdPAk9nZ09jTQP06eTf8Onf6+nqA+rp39/m3+Ld5egDIi85QCs6RTNFOQM5RUVATFBMVlheA1FRUE5aWlhjYmYDZmJYTmRgVmNdYAHd7gACAL61ALCdAkleaUNWAAIAVmkDYQACa2diZ2MAAQBnRwMGCAqvCQgJAAAAAwAACu4AXPpY+vcDMTs8Mz1JSD1JOwM7SUgzRkhDRUNAAw9dXFwZamkZahUDEWlpX2lpaGloaAH///8B////Af///wH///8B/8r/Af/K5QHKcOUB5XCDAXB9gwGDfX8BfVF/AX9RjgFRBo4BjgbsAQbS7AHs0soB0pPKAcqTcgGTTHIBckxHAUzuRwFH7vEB7v/xAfH//wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAQABAAENAQEMDQENDCUBDAwlASUMJQEMBiUBJQYNAQYHDQENBwABBw8AAQAPAAEPDgABAA4AAQ4VAAEAFQABFQ0AAQANAAENDgABAA4AAQ4LAAEACwABCxMAAQATDQETDw0BDQ8lAQ8VJQElFSUBFQglASUIDQEIDA0BDQwAAQwAAAEAAAABAAAAAQAAAAEAAAABAAAAARATAAEAEwABExQAAQAUAAEUEwABABMAARMYAAEAGAEBGB8BAQEfDAEfHwwBDB8MAR8fDAEMHwYBHx8GAQYfBwEfIAcBByAPASAhDwEPIQ4BISMOAQ4jFQEjIBUBFSANASAgDQENIA4BIB8OAQ4fCwEfHwsBCx8TAR8gEwETIA8BICEPAQ8hFQEhHhUBFR4IAR4dCAEIHQwBHRsMAQwbAAEbFAABABQAARQQAAEAEAABqagQARCoEwGoqxMBE6sUAaurFAEUqxMBq6oTAROqGAGqqhgBGKofAaqqHwEfqh8BqqsfAR+rHwGrrB8BH6wfAaysHwEfrCABrKwgASCsIQGsrSEBIa0jAa2sIwEjrCABrKwgASCsIAGsrCABIKwfAaytHwEfrR8Bra0fAR+tIAGtrCABIKwhAaysIQEhrB4BrKseAR6rHQGrqh0BHaobAaqpGwEbqRQBqakUARSpEAH4+KkBqfioAfj2qAGo9qsB9verAav3qwH39asBq/WqAfXzqgGq86oB8/aqAar2qgH2+KoBqvirAfj2qwGr9qwB9visAaz4rAH4+KwBrPisAfj4rAGs+K0B+PitAa34rAH4+KwBrPisAfj4rAGs+KwB+PisAaz4rQH4+K0BrfitAfj4rQGt+KwB+PisAaz4rAH4+KwBrPirAfj4qwGr+KoB+PiqAar4qQH4+KkBqfipAbS5+AH4ufgBubj4Afi49gG4sPYB9rD3AbCh9wH3ofUBoZf1AfWX8wGXmvMB85r2AZqk9gH2pPgBpK/4Afiv9gGvsvYB9rL4AbK0+AH4tPgBtLT4Afi0+AG0uvgB+Lr4Abq5+AH4ufgBubn4Afi5+AG5tPgB+LT4AbS0+AH4tPgBtLT4Afi0+AG0tPgB+LT4AbS0+AH4tPgBtLT4Afi0+AG0tPgB+LT4AbS0+AH4tPgBAAC0AbQAuQEAALkBuQC4AQAAuAG4ALABAA2wAbANoQENJaEBoSWXASUllwGXJZoBJQ2aAZoNpAENAKQBpACvAQAArwGvALIBAACyAbIAtAEAALQBtAC0AQAAtAG0ALoBAAC6AboAuQEAALkBuQC5AQANuQG5DbQBDSW0AbQltAElJbQBtCW0ASUNtAG0DbQBDQC0AbQAtAEAALQBtAC0AQAAtAG0ALQBAAC0AbQAtAPu/wAA0wAAmgAABP/////u/////////////wIA//8A9AAE////AAD///8A///u///uA1VVVU5VVUtVPBQBTlJOAVJVVQFVUk4D49jT6PHi3vHq8QPx6t7o6t7m3uPgAzlKVl80RVArOyIDIjtQXy9FWDlMQANkYmFeYmFfWllQA1BZX15QV1xPVU4C7+Xl6+XrAevl7AIiNUA9VUQCRFVAXWNsAlFRT2tpcQJxaU9uZGkB3ewAAQDk0AFVegABAHoAAX5zAAEAdXcCCQroAAAAAgAA6gDR9gIiIgkABzwCPAcJRh1AAgBqawdqFAITaWxpaGgDAABJ9wAASggJAAMACQDBAA/CAMKeAzxFRUA9SUg9SQwDDElIQBJIQxNDDQMVamxtF2psF2oAAwBnZWcgZWcjZyMBAJa1Ar1X37fe7AIAAAAIGT8CPxkAVB1hAgAbIzQ8ZwFlIl4B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B/+//Af/v/wHv1f8B/9X/AdXu/wH/7v8B7t7/Af/e/wHeBP8B/wTyAQRO8gHyTo0BTn+NAY1/gAF/coABgHKEAXLChAGEwuUBwvvlAeX7/wH///8B////Af///wH///8BDxEAAQARAAERCwABAAsAAQsOAAEADgABDg4AAQAODQEOEg0BDRIlARIIJQElCCUBCAYlASUGDQEGAA0BDQAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAUAAQAFAAEFBwABAAcAAQcSAAEAEg0BEg8NAQ0PJQEPFSUBJRUlARULJQElCw0BCw4NAQ0OAAEODQABAA0AAQ0TAAEAEwABEw8AAQAPAAEhIA8BDyARASAfEQERHwsBHx8LAQsfDgEfHw4BDh8OAR8gDgEOIBIBIBwSARIcCAEcGwgBCBsGARsUBgEGFAABFBAAAQAQAAEQEAABABAAARATAAEAEwABExQAAQAUAAEUGQABABkFARkdBQEFHQcBHR8HAQcfEgEfHxIBEh8PAR8iDwEPIhUBIiAVARUgCwEgIQsBCyEOASEgDgEOIA0BICANAQ0gEwEgIRMBEyEPAaysIQEhrCABrKwgASCsHwGsrB8BH6wfAaysHwEfrB8BrKwfAR+sIAGsrCABIKwcAayqHAEcqhsBqqkbARupFAGpqRQBFKkQAampEAEQqRABqaoQARCqEwGqqxMBE6sUAauoFAEUqBkBqKoZARmqHQGqqh0BHaofAaqsHwEfrB8BrKsfAR+rIgGrqyIBIqsgAautIAEgrSEBra0hASGtIAGtrCABIKwgAaysIAEgrCEB+PisAaz4rAH4+KwBrPisAfj4rAGs+KwB+PisAaz4rAH4+KwBrPisAfj4rAGs+KwB+PisAaz4qgH4+KoBqvipAfj4qQGp+KkB+PipAan4qQH4+KkBqfiqAfj4qgGq+KsB+PirAav4qAH4+KgBqPiqAfj4qgGq+KoB+PiqAar4rAH4+KwBrPirAfj4qwGr+KsB+PirAav4rQH4+K0BrfitAfj4rQGt+KwB+PisAaz4rAG0uvgB+Lr4Abq5+AH4ufgBubn4Afi5+AG5tPgB+LT4AbS0+AH4tPgBtLT4Afi0+AG0tPgB+LT4AbS0+AH4tPgBtLT4Afi0+AG0tPgB+LT4AbS0+AH4tPgBtLr4Afi6+AG6ufgB+Ln4Abm5+AH4ufgBubT4Afi0+AG0tPgB+LT4AbS0+AH4tPgBtLT4Afi0+AG0tPgB+LT4AbS0+AH4tPgBtLT4Afi0+AG0tPgB+LT4AQAAtAG0ALoBAAC6AboAuQEAALkBuQC5AQANuQG5DbQBDSW0AbQltAElJbQBtCW0ASUNtAG0DbQBDQC0AbQAtAEAALQBtAC0AQAAtAG0ALQBAAC0AbQAtAEAALQBtAC6AQAAugG6ALkBAAC5AbkAuQEADbkBuQ20AQ0ltAG0JbQBJSW0AbQltAElDbQBtA20AQ0AtAG0ALQBAAC0AbQAtAEAALQBtAC0AQAAtAG0ALQ="},{"sig":208060769,"v":756,"t":252,"d":"AZaXVgFWl1YBlJRWAVaUVgH///8B////AQAAAAEAAAABgXx1AXV8bgGGgX0BfYF9AZWVVQFVlVYBk5NVAVWTVQH///8B////AQAAAAEAAAABgHxyAXJ8agGBfHoBenx1AZCRVQFVkVUBk5NVAVWTVQH///8B////AQAAAAEAAAABgHxwAXB8ZwGBfHYBdnxxAYyMVAFUjFQBk5NVAVWTVQH///8B////AQAAAAEAAAABf3xtAW18ZAGBfHMBc3xtAYmJVAFUiVQBj49UAVSPVAH///8B////Abm5cwFzuXMBfnxpAWl8YQGBfHABcHxoAYOEUwFThFMBi4tTAVOLUwH///8B////AQAAAAEAAAABfnxlAWV8XwGBfG0BbXxkAYCBUgFSgVIBh4ZSAVKGUgH///8B////AQAAAAEAAAABgoFfAV+BXwGAfGoBanxgAUE9NQE1PS4B9/f1AfX39QH///8B////AYsRhwGHEV4B3pHaAdqRfwGE2XEBcdnUAUI+NgE2Pi4B9/f0AfT39AH///8B////AYsRhwGHEZwB35PbAduTgQFoumABYLqtAUVAOAE4QDQB9vb0AfT29AH///8B////AY0TiAGIEwsB35rcAdyagwFouWABYLmtAVZCOgE6QjYB9vb0AfT29AH///8B////AY8UigGKFA0B8LrtAe26rQFuumABYLqtAQAA/wH/AP8BAAD/Af8A/wEAAP8B/wDoAQAA6AHoALIBAACyAbIAowEAAKMBowDAAQAAwAHAAO0BAADtAe0AxgEAAMYBxgB4AQCReAF4kZ4BkQCeAZ4A8AEAAPAB8AD/AQAA/wH/AP8BAAD/Af8A/wEAAP8B/wD/AQAA/wH/AP8BAAD/Af8A/wEAAP8B/wD/AfXy8gHy8vABQ0wzATNMNQH///8B////AQaLSwFLi4YBjOJ+AX7i4AHThs4BzoZyAfb29AH09vQBP04zATNONwH///8B////AQuMnAGcjIcBkuOCAYLj4AG3ea4BrnllAfb29AH09vQBS1A0ATRQOQH///8B////AQyOAAEAjokBk+SEAYTk4QG3c64BrnNmAfb28wHz9vMBTVs2ATZbQAH///8B////AQ6RCgEKkYsBufCtAa3w7QG3eK4BrnhnAQAA/wH/AP8BAAD/Af8A/wEAAP8B/wD/AQAA/wH/AP8BAAD/Af8A/wEAAP8B/wD/AQAA/wH/AP8BAAD/Af8A/wEAAP8B/wD/AQAA/wH/AP8BAAD/Af8A8gEAAPIB8gC+AQAAvgG+AKIBAACiAaIAtAEAALQBtADnAQAA5wHnAP8BAAD/Af8A/wEAAP8B/wD/"},{"sig":189430999,"v":1944,"t":648,"d":"Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH/8f8B//H7Af/x/wH/8fEB//f/Af/38QH/+f8B//n3Af/5/wH/+fkB//n/Af/5+QH///8B//v5Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af/2/wH/9v8B++7/Af/u9gHx7vsB++7uAfGo8QHxqO4B9wDxAfEAqAH5APcB9wAAAfkA+QH5AAAB+aL5AfmiAAH79PkB+fSiAf/1+wH79fQB//n/Af/59QH///8B///5Af8//wH/PwAB////Af/6PwH///8B////Af/4/wH/+PoB//j/Af/4+AH/+f8B//n4Af/0/wH/9PkB+/X/Af/19AH///8B+/r1Af/5+wH7+foB/z//Af8/+QH/AP8B/wA/AfYA/wH/AAAB7gD2AfYAAAHuAO4B7gAAAagA7gHuAAABAACoAagAAAEAAAABAAAAAQAAAAEAAAABogAAAQAAAAH0AKIBogAAAfUA9AH0AAAB+QD1AfUAAAH/APkB+QAAAT8AAAEAAAAB+gA/AT8AAAH66PoB+ugAAfjm+gH65ugB+OP4Afjj5gH55/gB+OfjAfTg+QH54OcB9eD0AfTg4AH64vUB9eLgAfkA+gH6AOIBPwD5AfkAAAEAAD8BPwAAAQAAAAEAAAABAEoAAQBKAAEAAAABAABKAQAAAAEAAAABAAYAAQAGAAEAAAABAAAGAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQBKAAEASgABAAAAAQAASgEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAHoAAABAAAAAeYA6AHoAAAB4wDmAeYAAAHnAOMB4wAAAeAA5wHnAAAB4ADgAeAAAAHiAOAB4AAAAQAA4gHiAAABAAAAAQAAAAEAAAABAAAAAQAFAAEABQABShEAAQARBQEAIEoBSiARAQAmAAEAJiABBi0AAQAtJgEANQYBBjUtAQAuAAEALjUBACgAAQAoLgEAFgABABYoAUoMAAEADBYBAABKAUoADAEAAAABAAAA"},{"sig":2575602301,"v":1199,"t":1331,"d":"BP//+NoA//rmAPvrAPAAswH///8FAP//////7v/////7////////////Bv///////wD//////8z/////6P////j///////8ENj9bYkw8Sl1TL1JTm000BkxYXWFiY2NNWF1hYmNNWF1hYk1YXWBNWFxNV00FY2NjY2M2Y2NjY0ljY2NcY2NiY2NjBjZiY2NjY2NFY2NjY2NMY2NjYltjY2FgY11jWEwG////////////////////////////////////0QbR////////AP//////AP////8A////AP//AP8ABsWcAAAEBwnFnAABBQjFnAABBcWcAALFnADFnAAGAJwAAgUICQUAAgYICgACBgkKAAYJCwAJCwcMCgYoKissLi4vKywuLzAxKy0uLzAsLS4wLC4vLC4rASsvMgHqAOgB6AAIAQAxDwEPMWIBTVGGAYZRggTdAAAAAO/r6OPu6+fv6/EE8evn4wDv6OPf6OPc5d/fBAAAAABgqDA8QKg0QKgvqASoL0BAYCE7RD8uPkQxPjAEko2Lh4EZFREOGxcTGBQQBBAUEw6BDBAQogkNpAWhmgLu5t7q5QACAOXeAtwAAqguMaIPAAIADzE9EVQCEgyTAABlAmUAk2GPWgUAAAAAAAAAAAAAAAAAAAAAAAAAAD8FNAAAAAAAKgAAAADzAAAAAAAAAAAABQBhIi07RL9XKThFAH0yQgCWPACeAAUAnjxCRUSgR0pMTUVTVFRPXFxYY2AFZWZmZmVjbG1sbGpwcG9ucnJwb267BdRvcW5rZABtcG1qAGxubABpbAJiBAHCh/oB/5L6Al4THpwhugK6IR4KMBQBKzcsAS42MwQA3Pj//wDl+/8A8/8A9LUF/////+4A/////2////+N///f//v/Af///wb////////////////////////////4//rn0soABE1iXDc7U15GQlNQNkshMQU7XGNjY2MXYmNjYzJjY2NaY2NhY2MGY2NiYV9ZTWNjYV9ZTmJhX1lPYV9ZT15ZT1hPTgZNWV9hYmNjY2NjY2NjYGNjY2NcY2NjSWJjOVU7AgAAAKif7QLtnwDqnegCADdOehKoAqgSTi4SMgJiXVcAABECEQBXB3+PBPDs6+no7uzr6e7s6+7s1wTX7Ovp6ADr6egA6egA6AAEqCIvMTCoLzs/qDRAqDAABAAwQD8wADxEPgA/RAA/ZgQMCAQAkRMPCgYWEgwUEI8EjxAMBpGLCgiWhwaYiJeGAekG4AHgBgABDmkAAQBpNgGNgFMBU4BWBtEAAAAAAAD///////////////////////////8G////////AP///////////////////////////wYAAAAAAAoNwJADBwoNwJADBwrAkAIGwJACwJDABsCQAgYKDQ2QAgYKDQ8ABgkMDwQJDA4HCw4JDQsGKistLi8wMCosLi8wMSosLS8wKSstLikrLCkqJgYmKiwuMDEwJywuLzEyKS0vMDEqLzAxLDAxLDAtAf//wAG//4wCwAoVnCBeAl4gFREwHAEtNCoBKjM1BT0u4gAAAAAAAAAAAAAAAAAAAAAAAAEAAAAFAJ5ATFVcAKBATVgAmjlEAHMyxVcABQBXMkRYXFwsPFBfFjRHWCs+UDRIPwXgAAAAAABycXBubHJycXBvb29qa2MFZGxub2kCZWxubWZma21rZmprZWlk"},{"sig":1066564629,"v":540,"t":521,"d":"BP/////A////wv//zv/V1wTA//////////////////8Es4SEhISEhISEhISEhISEBISEhISzhISEhISEhISEhAHj3eMB4tziAQAAAAEAAAAByQDCAbAABwTZ19fX1tjX19Tc29vb2n4Eftzc19e729zXZ9rbCtkABAACAAAAAAoAAHUgFHIeAgQCHhQAAAUSEwAAERMAEQAExwAAAADHBwAAEBAQDQ0ABAAICwAAAAcKAAAGCQAFAAHqAnIBYQReAQAABgEGAAABAAAAAQAAAATIx8XEw9PS0M/T0tHU0swE3t/e3dHc3t3c293c2tzXBG0YDQsKeB0SEnkgFHogAAQAIBQSCgAVEhEAExIAEgAEAAAAAAAAAAAAAAAAAQFoBMUFAwMDAAQEAwAEBAAEAATP/////8v////P///Y/9sE/////8//////////////BISEhIS5hISEhISEhISEhAS5hISEhISEhISEhISEhIQEfHuU2knl5OPh5uXj4t7fBNrU3Ns42dPb2djS2dfR0QQACgAAAHgeExF6IRYACwAEAAsWEQACABQRAAATAAAABAAAAAAABQUFBQcHB9AJwwSzBwUDAAYABQQAAAUAAAAB2NbYAdvX1wEAAAABAAAAAbUCugHBAAAE3dzZ2Nfj4uDf4+Lg4+LXBMbS0tHQxdHR0MTQ0MPOwQQAAAAAAHUfExJ1HhN1HHAEcBwTEgAVEhISDBESChEKBMkAAAAAAwIBAAMCAQIBAAECAAABbGmHAV99AAERAAABAAAAAQAAAAEAAAA="},{"sig":1616780997,"v":2664,"t":888,"d":"AQAAAAEAAAABAAAAAQAAAAFhYWEBYWFhAScoHAEcKB4BAAAAAQAAAAEAAAABAAAAATc8rQGtPLUBPFq1AbVa1QFasdUB1bHyAbHE8gHyxOsBxKjrAeuoqQGoYKkBqWB3AWBcdwF3XE0BXK1NAU2t4QGt1eEB4dX7AdXl+wH75f8B5eT/Af/k/wHk5v8B/+b/Aebp/wH/6f8B6eb/Af/m/wHm6f8B/+n/Aenr/wH/6/8B6+n/Af/p/wHp6/8B/+v/Aevp/wH/6f8B6eT/Af/k/wHk3v8B/97/Ad66/wH/uuwBum3sAextzAFtN8wBzDetAR9INwE3SDwBSA88ATwPWgEPfVoBWn2xAX1isQGxYsQBYpfEAcSXqAGXHqgBqB5gAR5XYAFgV1wBV2FcAVxhrQFhoq0BraLVAaIh1QHVIeUBIaHlAeWh5AGhjOQB5IzmAYyi5gHmoukBoh3pAekd5gEdsuYB5rLpAbKD6QHpg+sBg7TrAeu06QG0FekB6RXrARWx6wHrsekBsYTpAemE5AGEr+QB5K/eAa8S3gHeEroBEm+6AbpvbQFvH20BbR83AQAAHwEfAEgBAABIAUgADwEAAA8BDwB9AQABfQF9AWIBAQ1iAWINlwENC5cBlwseAQsSHgEeElcBEg1XAVcNYQENFGEBYRSiARQQogGiECEBEBMhASEToQETEKEBoRCMARAOjAGMDqIBDhGiAaIRHQERER0BHRGyARERsgGyEYMBERKDAYMStAESE7QBtBMVARMRFQEVEbEBEQ+xAbEPhAEPDIQBhAyvAQwCrwGvAhIBAgASARIAbwEAAG8BbwAfAXl4AAEAeAABeHoAAQB6AAF6ewABAHsAAXt7AAEAewEBe3sBAQF7DQF7ew0BDXsLAXt7CwELexIBe3sSARJ7DQF7ew0BDXsUAXt5FAEUeRABeXkQARB5EwF5eRMBE3kQAXl5EAEQeQ4BeXsOAQ57EQF7exEBEXsRAXt7EQERexEBe3sRARF7EgF7exIBEnsTAXt7EwETexEBe3sRARF7DwF7ew8BD3sMAXt5DAEMeQIBeXkCAQJ5AAF5eQABAHkAAfX1eQF59XgB9fR4AXj0egH083oBevN7AfPzewF783sB8/J7AXvyewHy9XsBe/V7AfX1ewF79XsB9fN7AXvzewHz83sBe/N7AfP0ewF79HkB9PR5AXn0eQH09XkBefV5AfX1eQF59XkB9fV5AXn1ewH19XsBe/V7AfX1ewF79XsB9fV7AXv1ewH19XsBe/V7AfX1ewF79XsB9fV7AXv1ewH19XsBe/V7AfX1ewF79XkB9fV5AXn1eQH19XkBefV5Af//9QH1//UB///1AfX/9AH/+PQB9PjzAfjp8wHz6fMB6dPzAfPT8gHTv/IB8r/1Ab/e9QH13vUB3vP1AfXz8wHz//MB8//zAf//8wHz//QB///0AfT/9AH///QB9P/1Af//9QH1//UB///1AfX/9QH///UB9f/1Af//9QH1//UB///1AfX/9QH///UB9f/1Af//9QH1//UB///1AfX/9QH///UB9f/1Af//9QH1//UB///1AfX/9QH///UB9f/1AfT2/wH/9v8B9vf/Af/3/wH3+P8B//j4Afjf+AH43+kB36TpAemk0wGkWdMB01m/AVmcvwG/nN4BnOreAd7q8wHq+/MB8/v/Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B//j/Af/4/wH49P8B//T/Aa219AH0tfYBtdX2AfbV9wHV8vcB9/L4AfLr+AH4698B66nfAd+ppAGpd6QBpHdZAXdNWQFZTZwBTeGcAZzh6gHh++oB6vv7Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af/s/wH/7P8B7Mz/Af/M+AHMrfgB+K30AYhWgwGDVkwBAJgAAQCYkwECOF4BXjgDAXMVAAEAFQEBaEh2AXZIXwEAAAABAAAAAVVtcwFzbXgBAAAAAQAAEQEYAFQBVAAAAT4UBgEGFAABSQAAAQAAUAEpKjEBMSowAf///wH///8BAJMAAQCTkAEWrGQBZKxCAWFKCgEKSqsBta1KAUqtrwGGNoUBhTY1Af///wH///8BAEcAAQBHcAEUpTsBO6UkAVFGCgEKRqsB96ZhAWGmrwGLJYwBjCUtAQAAAAEAAAABAAAAAQAAAAFhYWEBYWFhASknHgEeJxwBAAAAAQAAAAEAAAABAAAAAenm/wH/5v8B5un/Af/p/wHp5v8B/+b/Aebp/wH/6f8B6ev/Af/r/wHr6P8B/+j/Aejm/wH/5v8B5tn/Af/Z/wHZsP8B/7DxAbBS8QHxUs4BUjzOAc48sQE8PLEBsTyuATxtrgGubcsBbbzLAcu87AG83OwB7Nz/Adzo/wH/6P8B6On/Af/p/wHp6/8B/+v/Aevp/wH/6f8B6eb/Af/m/wHm6v8B/+r/Aerm/wH/5v8B5uv/Af/r/wHr6f8B/+n/AYap6QHpqeYBqR7mAeYe6QEesekB6bHmAbF05gHmdOkBdLXpAem16wG1HusB6x7oAR6x6AHoseYBsW7mAeZu2QFua9kB2WuwAWsUsAGwFFIBFEtSAVJLPAFLLDwBPCw8ASxcPAE8XG0BXBhtAW0YvAEYqbwBvKncAamD3AHcg+gBg7ToAei06QG0FekB6RXrARWx6wHrsekBsYXpAemF5gGFs+YB5rPqAbMZ6gHqGeYBGbLmAeay6wGyhusB64bpARQQhgGGEKkBEBCpAakQHgEQER4BHhGxAREQsQGxEHQBEBF0AXQRtQERELUBtRAeARAMHgEeDLEBDAexAbEHbgEHAG4BbgBrAQAAawFrABQBAAAUARQASwEAAEsBSwAsAQAALAEsAFwBAAlcAVwJGAEJCRgBGAmpAQkPqQGpD4MBDxKDAYMStAESE7QBtBMVARMRFQEVEbEBERSxAbEUhQEUEIUBhRCzARASswGzEhkBEhAZARkQsgEQFLIBshSGAXl5FAEUeRABeXsQARB7EAF7exABEHsRAXt7EQERexABe3sQARB7EQF7exEBEXsQAXt7EAEQewwBe3sMAQx7BwF7ewcBB3sAAXt5AAEAeQABeXkAAQB5AAF5eQABAHkAAXl5AAEAeQABeXsAAQB7CQF7ewkBCXsJAXt7CQEJew8Be3sPAQ97EgF7exIBEnsTAXt7EwETexEBe3sRARF7FAF7exQBFHsQAXt5EAEQeRIBeXkSARJ5EAF5eRABEHkUAfX1eQF59XkB9fV5AXn1ewH19XsBe/V7AfX1ewF79XsB9fV7AXv1ewH19XsBe/V7AfX1ewF79XsB9fV7AXv1ewH19XsBe/V7AfX1ewF79XkB9fV5AXn1eQH19XkBefV5AfX1eQF59XkB9fV5AXn1ewH19XsBe/V7AfX1ewF79XsB9fV7AXv1ewH19XsBe/V7AfX1ewF79XsB9fV7AXv1ewH19XsBe/V7AfX1ewF79XkB9fV5AXn1eQH19XkBefV5Af//9QH1//UB///1AfX/9QH///UB9f/1Af//9QH1//UB///1AfX/9QH///UB9f/1Af//9QH1//UB///1AfX/9QH///UB9f/1Af//9QH1//UB///1AfX/9QH///UB9f/1Af//9QH1//UB///1AfX/9QH///UB9f/1Af//9QH1//UB///1AfX/9QH///UB9f/1Af//9QH1//UB///1AfX/9QH///UB9f/1Af//9QH1//UB///1AfX/9QH///UB9f/1Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B//b/Af/2/wH29P8B//T/AfT2/wH/9v8B9vr/Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH/8f8B//H/AfHO/wH/zv8BzrH/Af+x9gGxrvYB9q70Aa7L9AH0y/YBy+z2Afbs+gHs//oB////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8B////Af///wH///8BAIcAAQCHjgEWrJMBk6w/Aa5MCgEKTLABZKJtAW2ipgGLLoUBhS45Aer/7AHs//8BAGUAAQBlGwEPnFIBUpwAAUIOCgEKDqoBSh0AAQAdVAGKKoYBhiowAUyjcAFwozQBAIYAAQCGlgEWrBEBEawAASwYAAEAGEoBvFROAU5UZAFtAAABAAAAAf///wH///8BAJAAAQCQhwEarEwBTKw8AVFGCgEKRqsB/7RyAXK0swGLJYwBjCUt"}],"stats":{"ray_samples":48,"radius":0.78,"source_meshes":9,"source_tris":4168,"vertices":17190,"tris":9877,"occluded_vertices":10555,"min_visibility":0.0}};
/* V175 / New 06B hull: mesh-derived ambient visibility + short-lived spray sheen. */
const A175={on:true,detail:false,ao:{value:0},wet:{value:0},warm:{value:0},stats:null,profile:null,ready:false};
function v175Setup(){
 const H=W?.hero174;if(!H)return;
 const t=matchMedia('(pointer:coarse)').matches;
 const set=t?AO175_TOUCH:AO175_DESKTOP;
 A175.ready=false;A175.stats=set.stats;A175.profile=t?'táctil':'normal';
 const meshes=H.neo.children.filter(m=>m.isMesh&&m.material.isMeshStandardMaterial);
 if(meshes.length!==set.meshes.length||meshes.some((m,i)=>v173Signature(m)!==set.meshes[i].sig)){
  console.warn('Acabado de salida omitido: malla distinta de la horneada');return;
 }
 const next=meshes.map((m,i)=>v173Refine(m.geometry,set.meshes[i]));
 meshes.forEach((m,i)=>{
  const old=m.geometry;m.geometry=next[i];old.dispose();
  const mat=m.material,glass=mat.roughness<.30,paint=mat.roughness>.37&&mat.metalness<.32;
  const response=glass?.11:paint?.52:.32;
  mat.onBeforeCompile=shader=>{
   shader.uniforms.u175AO=A175.ao;shader.uniforms.u175Wet=A175.wet;shader.uniforms.u175Warm=A175.warm;
   shader.vertexShader='attribute float a173; varying float v175AO; varying vec3 v175XYZ;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nv175AO=a173;v175XYZ=position;');
   shader.fragmentShader='uniform float u175AO;uniform float u175Wet;uniform float u175Warm;varying float v175AO;varying vec3 v175XYZ;\n'+shader.fragmentShader
    .replace('#include <roughnessmap_fragment>',`
     #include <roughnessmap_fragment>
     float film= u175Wet * ${response.toFixed(2)} * (.82+.18*sin(v175XYZ.z*13. + sin(v175XYZ.x*8.)));
     roughnessFactor=mix(roughnessFactor,max(.17,roughnessFactor*.42),film);
     diffuseColor.rgb*=1.-film*.23;
    `)
    .replace('#include <aomap_fragment>',`
     #include <aomap_fragment>
     float partAO=mix(1.,pow(clamp(v175AO,0.,1.),1.16),u175AO*.97);
     reflectedLight.indirectDiffuse*=partAO;
     vec3 cold175=vec3(.62,.95,1.21), honey175=vec3(1.13,.97,.72);
     reflectedLight.indirectSpecular*=mix(1.,partAO,.86)*mix(vec3(1.),mix(cold175,honey175,u175Warm),film*.83);
    `)
    .replace('#include <output_fragment>',`
     float edge175=pow(1.-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.),3.);
     outgoingLight+=film*edge175*partAO*mix(vec3(.026,.078,.099),vec3(.111,.069,.026),u175Warm);
     #include <output_fragment>
    `);
  };
  mat.customProgramCacheKey=()=> 'ORION-salida-175-'+response.toFixed(2);
 });
 A175.ready=true;v175Apply();
}
function v175Apply(){
 const H=W?.hero174;
 A175.ao.value=A175.ready&&A175.on&&H?.on?1:0;
 if(!A175.ao.value){A175.wet.value=0;A175.warm.value=0;}
 const b=v176El('a175finish');if(b){b.disabled=!A175.ready;b.textContent=A175.on?'Acabado: sí':'Acabado: no';b.setAttribute('aria-pressed',String(A175.on&&A175.ready&&!!H?.on));}
}
function v175Frame(){
 const H=W?.hero174;if(!H?.on||!A175.on||!A175.ready){A175.wet.value=0;A175.warm.value=0;return;}
 const s=S.s,delta=s-W172.gate;
 const approach=.11*smooth(clamp((delta+96)/96,0,1));
 const tail=delta<0?0:Math.exp(-delta/137)*smooth(clamp(delta/13,0,1));
 const hard=(F.review174&&F.wet175)||S.brecha?.route==='wet';
 A175.wet.value=clamp(approach*(1-smooth(clamp(delta/46,0,1)))+tail*(hard?1:.35),0,1);
 A175.warm.value=smooth(clamp((delta-20)/139,0,1));
}
function v175Buttons(){
 v176El('a175finish').onclick=()=>{A175.on=!A175.on;v175Apply();};
 v176El('a175detail').onclick=()=>{
  if(!F.review174)return;A175.detail=!A175.detail;F.camI=0;F.camRoll=0;
  v176El('a175detail').textContent=A175.detail?'Vista: detalle':'Vista: vuelo';
 };
}

window.v173InitUI=v173Buttons;window.v174InitUI=v174Buttons;window.v175InitUI=v175Buttons;
/* Extra visual banks as an optional layer in the entire 06B. */
function phaseBanksSetup(){
 const H=W?.hero174;if(!F.full176||!H)return;
 const root=new T.Group(), obj=new T.Object3D(), m=H.stone.mat;
 const feet=[];
 for(const side of [-1,1]) for(let i=0;i<34;i++){
  const h=hash(i+301,side*11),u=hash(i+74,side*7);
  const rail=2485+i*56+h*26;
  const wall=canyonW(rail);
  const lateral=side*Math.max(24.5,wall+1+h*3);
  feet.push([rail,lateral,-1+u*1.1,3.8+u*3.1,2.4+h*4.4,6.8+8.1*u,side,h]);
  if(i%4===0){
   const H2=10+12*h;
   feet.push([rail+5,side*(Math.max(28,wall)+10+u*5),H2*.87,5.6+u*3.0,H2,10.4+h*6.2,side,u]);
  }
 }
 for(let k=0;k<2;k++){
  const batch=feet.filter((_,i)=>i%2===k), mesh=new T.InstancedMesh(v174Schist(209+k*79),m,batch.length);
  for(let i=0;i<batch.length;i++){
   const [s,x,y,rx,ry,rz,side,v]=batch[i],p=toWorld(s,x,0);
   obj.position.set(p[0],y,p[2]);obj.scale.set(rx,ry,rz);obj.rotation.set((v-.5)*.11,fr(s).h+(v-.5)*.5,side*.075);obj.updateMatrix();
   mesh.setMatrixAt(i,obj.matrix);mesh.setColorAt(i,new T.Color().setRGB(.83+.19*v,.91+.11*v,.95+.16*v));
  }
  mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true;mesh.frustumCulled=false;root.add(mesh);
 }
 root.visible=false;F.sc.add(root);W.phase176Banks=root;H.stone.pieces+=feet.length;
}
function phaseBanksFrame(){
 if(!W.phase176Banks)return;
 const H=W.hero174,s=S.s;
 W.phase176Banks.visible=H.on&&s>2170&&s<4410;
 if(!H.on)return;
 const gorge=smooth(clamp((s-2310)/230,0,1))*(1-smooth(clamp((s-4210)/180,0,1)));
 H.fade.value=Math.max(H.fade.value,gorge*.48);
 // Cool shadow in the earlier stone corridor, without eating the rings.
 W.hemi.groundColor.lerp(new T.Color(0x476367),gorge*.34);
}
function phaseLabJump(s){
 if(!F.lab176)return;
 F.paused=true;document.body.classList.add('abfz');
 const st=S;if(!st)return;
 S.E.forEach(e=>{if(e.mesh)F.sc.remove(e.mesh);});S.E=[];
 if(S.boss){F.sc.remove(S.boss.G);S.boss=null;}
 S.s=s;S.cp=secAt(s).s+10;S.sec=secAt(s).id;
 S.ox=S.tox=s===4405?4.6:s===4674?-.5:0;S.oy=S.toy=s===4674?3.0:s>=11300?3.6:0;
 S.inv=0;S.trail=[[],[]];S.wet=0;S.white=0;S.trauma=0;S.talkT=0;S.bannerT=0;S.brecha=v172Fresh();
 if(s>=4500){S.brecha.route='clean';S.brecha.next=s>=4674?2:0;}
 F.camI=0;F.camRoll=0;F.cam.fov=62;F.cam.updateProjectionMatrix();
 while(S.ev<EV.length&&EV[S.ev][0]<s)S.ev++;
 while(S.ev>0&&EV[S.ev-1][0]>s)S.ev--;
 if(s>=11300){
  spawnBoss();S.boss.dist=103;S.boss.s=s+103;S.boss.oy=5.0;
  S.boss.G.position.set(...toWorld(S.boss.s,S.boss.ox,S.boss.oy));
  for(const p of S.boss.parts)partPos(S.boss,p);
 }
}

/* Vesper complete / coast and ascent using existing geometry and atlas. */
function phaseAtmoSetup(){
 if(!W||W.phaseAtmo||!W.islandBase||!W.puffs||!W.cfU)return;
 const island=W.islandBase.clone();
 island.onBeforeCompile=sh=>{
  sh.uniforms.phaseRockTex={value:W.rock};
  sh.vertexShader='varying vec3 vPhaseIsland;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvPhaseIsland=(modelMatrix*vec4(position,1.)).xyz;');
  sh.fragmentShader='varying vec3 vPhaseIsland; uniform sampler2D phaseRockTex;\n'+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    vec3 p=vPhaseIsland;
    float grain=dot(texture2D(phaseRockTex,p.xz*.052 + vec2(p.y*.012,0.)).rgb,vec3(.2126,.7152,.0722));
    float seams=smoothstep(.57,.84,sin(p.y*.46+sin(p.x*.081+p.z*.039)*1.01));
    float wet=1.-smoothstep(.2,8.8,p.y);
    float rim=(1.-smoothstep(.10,2.1,abs(p.y-1.10)))*(.61+grain*.39);
    diffuseColor.rgb*=mix(vec3(.63,.73,.85),vec3(.45,.69,.72),wet)*(.71+.56*grain)*(1.-seams*.15);
    diffuseColor.rgb+=vec3(.039,.052,.054)*rim;
  `);
 };
 island.customProgramCacheKey=()=> 'ORION-complete-shore-v1';
 const puff=W.puffs.material;
 W.phaseAtmo={island,puff,used:false,origVs:puff.vertexShader,origFs:puff.fragmentShader,cloudBlend:{value:0},lift:{value:0},
  lit:W.cfU.lit.value.clone(),shd:W.cfU.shd.value.clone(),newLit:new T.Vector3(1.36,1.20,1.13),newShd:new T.Vector3(.29,.34,.48),fog:W.cfU.fogD.value,seaNormals:W.seaU.nStr.value,seaFog:W.seaU.fogD.value};
}
function phaseAtmoFrame(active=true){
 const q=W?.phaseAtmo;if(!q)return;
 if(q.used!==active){
   q.used=active;
   const u=q.puff.uniforms;
   if(active){
     for(const m of W.islands)m.material=q.island;
     u.phaseCloud={value:0};u.phaseLift={value:0};q.cloudBlend=u.phaseCloud;q.lift=u.phaseLift;
     q.puff.vertexShader='varying float vPhaseCloudHeight;\n'+q.origVs.replace('vD=d;','vD=d;vPhaseCloudHeight=ip.y;');
     q.puff.fragmentShader='uniform float phaseCloud,phaseLift; varying float vPhaseCloudHeight;\n'+q.origFs.replace('c=mix(c,fogC,1.-exp(-vD*fogD));',`float top=smoothstep(164.,372.,vPhaseCloudHeight);
       float edge=smoothstep(.26,.64,vUv.y);
       vec3 storm=mix(vec3(.62,.76,.95),vec3(.88,.90,1.),top);
       vec3 rim=mix(vec3(.94,.88,.84),vec3(1.18,1.05,.86),phaseLift);
       c*=mix(vec3(1.),mix(storm,rim,edge),phaseCloud*.83);
       c=mix(c,fogC,1.-exp(-vD*fogD*(1.+phaseCloud*.22)));`);
   }else{
     for(const m of W.islands)m.material=V171.on&&V171.world?V171.world.island:W.islandBase;
     q.puff.vertexShader=q.origVs;q.puff.fragmentShader=q.origFs;
     W.cfU.lit.value.copy(q.lit);W.cfU.shd.value.copy(q.shd);W.cfU.fogD.value=q.fog;
     W.seaU.nStr.value=q.seaNormals;W.seaU.fogD.value=q.seaFog;
   }
   q.puff.needsUpdate=true;
 }
 if(!active)return;
 if(W.islands.length&&W.islands[0].material!==q.island)for(const m of W.islands)m.material=q.island;
 const s=S.s, ramp=(a,b)=>smooth(clamp((s-a)/(b-a),0,1));
 const marine=1-ramp(1840,2540);
 const banks=ramp(4870,5240)*(1-ramp(6940,7570));
 const lift=ramp(5750,6580);
 q.cloudBlend.value=banks;q.lift.value=lift;
 W.seaU.nStr.value=q.seaNormals*(1-.23*marine);
 W.seaU.fogD.value=q.seaFog*(1+.11*marine);
 if(marine>.001){
   W.seaU.deep.value.multiplyScalar(1-.12*marine);W.seaU.deep.value.y+=.023*marine;
   W.seaU.shal.value.x*=1-.15*marine;W.seaU.shal.value.y+=.046*marine;W.seaU.shal.value.z+=.021*marine;
   W.seaU.glit.value*=1-.22*marine;
 }
 W.cfU.lit.value.copy(q.lit).lerp(q.newLit,banks);
 W.cfU.shd.value.copy(q.shd).lerp(q.newShd,banks);
 W.cfU.fogD.value=q.fog*(1+.12*banks);
}

/* Vesper complete / orbital sky, decorative rock and frigate exterior. */
function phaseOrbitSetup(){
 if(!W.belt||!W.M?.ast)return;
 const oldBelt=W.belt.material,oldAst=W.M.ast.material;
 const coldBelt=oldBelt.clone(),coldAst=oldAst.clone();
 coldBelt.color.set(0x919ba8);coldAst.color.set(0xb7b09d);
 const count=matchMedia('(pointer:coarse)').matches?144:260;
 const P=new Float32Array(count*3),C=new Float32Array(count*3);
 for(let i=0;i<count;i++){
  const y=1-2*(i+.5)/count,a=i*2.39996323,r=Math.sqrt(1-y*y),k=i*3;
  P[k]=Math.cos(a)*r*1450;P[k+1]=y*1450;P[k+2]=Math.sin(a)*r*1450;
  const lum=.45+.45*Math.sin(i*37.81)**2;
  C[k]=lum*(i%9===0?1:.64);C[k+1]=lum*(i%9===0?.73:.80);C[k+2]=lum*(i%9===0?.55:1);
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(P,3));geo.setAttribute('color',new T.BufferAttribute(C,3));
 const stars=new T.Points(geo,new T.PointsMaterial({vertexColors:true,size:1.55,sizeAttenuation:false,transparent:true,opacity:.0,depthWrite:false,fog:false}));
 stars.renderOrder=-4;stars.frustumCulled=false;stars.visible=false;F.sc.add(stars);
 const sk=W.sky.material, shade={value:0}, view={value:new T.Vector3(0,0,1)};
 sk.uniforms.bossSky176=shade;sk.uniforms.bossView176=view;
 sk.fragmentShader='uniform float bossSky176; uniform vec3 bossView176;\n'+sk.fragmentShader.replace('gl_FragColor=vec4(skyC(normalize(vD)),1.);',`
  vec3 ray=normalize(vD),c=skyC(ray);
  float mask=smoothstep(.62,.97,dot(ray,bossView176));
  float b=bossSky176*(.19+.57*mask);
  c=mix(c,c*vec3(.39,.55,.72)+vec3(.019,.024,.039),b);
  gl_FragColor=vec4(c,1.);
 `);
 sk.needsUpdate=true;
 W.orbit06b={stars,shade,view,oldBelt,oldAst,coldBelt,coldAst,applied:false,frigate:new WeakMap(),h:new T.Color(0x91bbdf),g:new T.Color(0x1b2b4c),key:new T.Color(0xffdfaa),fog:new T.Color(0x101b2c)};
}
function phaseOrbitFacade(G,o){
 let out=o.frigate.get(G);if(out)return out;
 const armor=[];for(const m of G.children){if(!m.isMesh||!m.material?.isMeshToonMaterial)continue;
  const contrast=m.position.y>3?0xb7b3af:m.position.x===0?0x8795a7:0x5f7086;
  armor.push([m.material,m.material.color.clone(),new T.Color(contrast)]);
 }
 const p=[];for(const side of [-1,1]){
  const x=side*6.055;
  for(let i=0;i<14;i++){const z=-21+i*3.1, y=i%3===0?2.16:1.91;p.push(x,y,z,x,y,z+(i%3===0?1.90:.95));}
  for(const z of [-18,-11,-4,4,11,18])p.push(x,-2.14,z,x,-.89,z+.38);
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));
 const seams=new T.LineSegments(g,new T.LineBasicMaterial({color:0xc2a77e,transparent:true,opacity:.72,depthWrite:false}));
 seams.visible=false;G.add(seams);out={armor,seams,enabled:false};o.frigate.set(G,out);return out;
}
function phaseOrbitFrame(enabled=true){
 const o=W?.orbit06b;if(!o)return;
 const s=S.s, blend=enabled?smooth(clamp((s-7140)/680,0,1)):0;
 const active=blend>.001;
 o.stars.visible=active;
 o.shade.value=active&&S.boss?smooth(clamp((s-(BOSS0-40))/290,0,1)):0;
 if(o.shade.value>0)F.cam.getWorldDirection(o.view.value);
 if(active){
  o.stars.position.copy(F.cam.position);o.stars.material.opacity=.58*blend;
  const belt=smooth(clamp((s-BELT0+340)/620,0,1))*(1-smooth(clamp((s-BOSS0+360)/750,0,1)));
  W.hemi.color.lerp(o.h,.62*blend);W.hemi.groundColor.lerp(o.g,.66*blend);
  W.hemi.intensity+=blend*(.20+.13*belt);
  W.sun.color.lerp(o.key,.40*blend);W.sun.intensity*=1-.15*blend;
  const right=frame(s).r; W.sun.position.x+=right[0]*52*blend;W.sun.position.z+=right[2]*52*blend;
  F.sc.fog.color.lerp(o.fog,blend*.80);F.sc.fog.near=lerp(F.sc.fog.near,380,blend*.68*belt);F.sc.fog.far=lerp(F.sc.fog.far,2450,blend*.72);
 }
 if(o.applied!==active){W.belt.material=active?o.coldBelt:o.oldBelt;W.M.ast.material=active?o.coldAst:o.oldAst;o.applied=active;}
 const boss=S.boss;if(!boss?.G||(!active&&!o.frigate.has(boss.G)))return;
 const layer=phaseOrbitFacade(boss.G,o);if(layer.enabled===active)return;
 layer.enabled=active;layer.seams.visible=active;
 for(const [mat,orig,finish] of layer.armor)mat.color.copy(active?finish:orig);
}

window.V158={launch,state:()=>S,phaseLabJump,get on(){return F.on;},set bot(v){F.bot=!!v;},pause(){if(F.on)F.paused=true;},end,jump(s){if(S){S.s=s;F.camI=0;while(S.ev<EV.length&&EV[S.ev][0]<s-5)S.ev++;}},get q(){return F.q;},acabado175(){return {ready:A175.ready,on:!!A175.ao.value,wet:A175.wet.value,warm:A175.warm.value,profile:A175.profile,stats:A175.stats,detail:A175.detail};},dbg(k){F.dbg=k;},v170(on){V170.on=on!==false;v170Apply();return V170.on;},v170mode(m){if(F.run172||F.full176&&!F.lab176)m='c';V170.on=m!=='a';V170.shadow=m==='b';V171.on=m==='c';V171.ui=m;if(F.full176&&W?.hero174)W.hero174.on=m==='c';v170Apply();v171Apply();v173Apply();v174Apply();return m;},get v170hi(){return V170.hi;},arte174(){const a=W?.hero174;return{ready:!!a,on:!!a?.on,ship:a?.neo.children.length||0,rocks:a?.stone.pieces||0,review:F.review174};},shipAO(){return {ok:W173.ok,on:!!W173.u.value,stats:W173.stats,profile:W173.profile,view:W173.view,review:F.inspect173};},setReviewPause(v){if(F.on)F.paused=!!v;},luzEstado(){return {s:S.s,camera:F.cam.position.toArray(),quaternion:F.cam.quaternion.toArray(),mode:V171.ui,ex:F.P.comp.uniforms.ex.value,water:V171.water.value,wet:V171.wet.value,shadows:F.ren.shadowMap.enabled,quality:F.q};},dbgV170(){const sp=shipPos(),b=V170.blob,c=F.cam.position;return JSON.stringify({ship:sp.map(v=>+v.toFixed(1)),blob:[b.position.x,b.position.y,b.position.z].map(v=>+v.toFixed(1)),vis:b.visible,op:+b.material.opacity.toFixed(2),cam:[c.x,c.y,c.z].map(v=>+v.toFixed(1)),L:v170L?[v170L.x,v170L.y,v170L.z].map(v=>+v.toFixed(2)):null,shadow:F.ren.shadowMap.enabled});}};
})();

