/* ORION · utilidades de vóxeles para Three.js (V157)
   Vox: volumen disperso x,y,z -> color; mesh(): solo caras expuestas, sombreado por cara horneado
   en el color de vértice (MeshBasicMaterial, sin luces: barato en móviles). */
(function(){
const SH={px:.80,nx:.80,py:1.0,ny:.52,pz:.90,nz:.70};
class Vox{
 constructor(){this.m=new Map();}
 k(x,y,z){return x+','+y+','+z;}
 set(x,y,z,c,glow){x=Math.round(x);y=Math.round(y);z=Math.round(z);this.m.set(this.k(x,y,z),{x,y,z,c,g:!!glow});return this;}
 del(x,y,z){this.m.delete(this.k(Math.round(x),Math.round(y),Math.round(z)));return this;}
 has(x,y,z){return this.m.has(this.k(x,y,z));}
 box(x0,y0,z0,x1,y1,z1,c,glow){for(let x=x0;x<=x1;x++)for(let y=y0;y<=y1;y++)for(let z=z0;z<=z1;z++)this.set(x,y,z,c,glow);return this;}
 mirrorX(){for(const v of [...this.m.values()])if(v.x!==0&&!this.has(-v.x,v.y,v.z))this.set(-v.x,v.y,v.z,v.c,v.g);return this;}
 mesh(THREE,scale=1,center=true){
  const pos=[],col=[],tmp=new THREE.Color();
  let mnx=1e9,mny=1e9,mnz=1e9,mxx=-1e9,mxy=-1e9,mxz=-1e9;
  for(const v of this.m.values()){mnx=Math.min(mnx,v.x);mxx=Math.max(mxx,v.x);mny=Math.min(mny,v.y);mxy=Math.max(mxy,v.y);mnz=Math.min(mnz,v.z);mxz=Math.max(mxz,v.z);}
  const cx=center?(mnx+mxx)/2:0,cy=center?mny:0,cz=center?(mnz+mxz)/2:0;
  const F=[['px',1,0,0,[[1,0,0],[1,1,0],[1,1,1],[1,0,1]]],['nx',-1,0,0,[[0,0,1],[0,1,1],[0,1,0],[0,0,0]]],
   ['py',0,1,0,[[0,1,1],[1,1,1],[1,1,0],[0,1,0]]],['ny',0,-1,0,[[0,0,0],[1,0,0],[1,0,1],[0,0,1]]],
   ['pz',0,0,1,[[1,0,1],[1,1,1],[0,1,1],[0,0,1]]],['nz',0,0,-1,[[0,0,0],[0,1,0],[1,1,0],[1,0,0]]]];
  for(const v of this.m.values()){
   for(const [n,dx,dy,dz,q] of F){if(this.has(v.x+dx,v.y+dy,v.z+dz))continue;
    tmp.set(v.c);const s=v.g?1:SH[n];const r=tmp.r*s,g=tmp.g*s,b=tmp.b*s;
    const P=q.map(([a,bb,c])=>[(v.x-cx+a-.5)*scale,(v.y-cy+bb)*scale,(v.z-cz+c-.5)*scale]);
    for(const i of [0,1,2,0,2,3]){pos.push(...P[i]);col.push(r,g,b);}}}
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
  geo.computeBoundingSphere();return geo;}
}
window.OVox=Vox;
/* ---------- la ORION, esculpida a mano: morro hacia +z, alas en x, arriba y ---------- */
window.OVoxOrion=function(){
 const V=new Vox(),W='#eef1f6',W2='#d5dae4',R='#d63434',R2='#a8222a',B='#2f6fc4',B2='#9fdcff',D='#262a36',G='#8b92a4',E='#ffb347',E2='#fff0b8';
 /* fuselaje: sección elíptica a lo largo de z */
 for(let z=-18;z<=20;z++){
  let hw,hh,y0=0;
  if(z>14){hw=Math.max(0,Math.round((20-z)*.45));hh=Math.max(0,Math.round((20-z)*.35));y0=1;}
  else if(z>4){hw=3;hh=3;y0=0;}
  else if(z>-8){hw=3;hh=3;}
  else{hw=5;hh=3;}
  for(let x=0;x<=hw;x++)for(let y=-1;y<=hh;y++){
   const e=(x*x)/((hw+.5)*(hw+.5))+((y-hh/2)*(y-hh/2))/((hh/2+1)*(hh/2+1));if(e>1.15)continue;
   let c=W;if(y<=0)c=W2;if(z>=15)c=R;if(x===hw&&y===1&&z<14&&z>-16)c=R;
   V.set(x,y+y0,z,c);}
 }
 /* cabina */
 for(let z=5;z<=12;z++){const hw=z>10?1:2;for(let x=0;x<=hw;x++)for(let y=4;y<=(z>6&&z<11?5:4);y++)V.set(x,y,z,(y===5&&x===0&&z>=8)?B2:B,y===5&&x===0&&z>=8);}
 /* alas en flecha con borde de ataque rojo */
 for(let z=-14;z<=4;z++){const tip=Math.min(17,4+Math.round((4-z)*.78));
  for(let x=3;x<=tip;x++){const lead=(x>=4&&z===Math.min(4,4-Math.round((x-4)/.78)));
   const edgeZ=4-Math.round((x-4)/.78);if(z>edgeZ)continue;if(z<-14+Math.round(Math.max(0,x-9)*.6))continue;
   V.set(x,1,z,z===edgeZ?R:(x>tip-2?W2:W));}}
 /* estabilizadores */
 for(let z=-19;z<=-14;z++)for(let x=5;x<=10;x++){if(z>-19+Math.round((10-x)*.5)+3)continue;V.set(x,1,z,x>=9?R:W2);}
 /* derivas dobles algo abiertas, con punta roja */
 for(let y=2;y<=10;y++){const x=4+Math.floor((y-2)/4);for(let z=-18;z<=-11+Math.round((10-y)*-.0);z++){if(z>-11-Math.round((y-2)*.6))continue;V.set(x,y,z,y>=9?R:W);}}
 /* tomas de aire */
 for(let z=-2;z<=5;z++)for(let x=4;x<=5;x++)V.set(x,0,z,D);
 /* toberas con brillo */
 for(const nx of [3]){for(let x=nx-1;x<=nx+1;x++)for(let y=0;y<=2;y++){V.set(x,y,-19,D);}V.set(nx,1,-20,E,true);V.set(nx,1,-19,E2,true);}
 /* franja roja en el lomo */
 for(let z=-8;z<=4;z++)V.set(0,4,z,R);
 V.mirrorX();
 return V;};
})();
