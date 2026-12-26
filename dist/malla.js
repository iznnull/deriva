import * as T from './motor.js';
const rgb=new Map();
function shade(c){
 if(typeof c==='number'||typeof c==='string'){
  if(!rgb.has(c)){let v=new T.Color(c);rgb.set(c,[v.r,v.g,v.b])}
  return rgb.get(c)
 }
 return c
}
export function dark(c,n){return shade(c).map(q=>q*n)}
export class Batch {
 constructor(){this.xyz=[];this.rgb=[]}
 tri(a,b,c,t){this.xyz.push(...a,...b,...c);let v=shade(t);this.rgb.push(...v,...v,...v)}
 quad(a,b,c,d,t){this.tri(a,b,d,t);this.tri(d,b,c,t)}
 // Cajas orientadas con el eje largo local sobre la tangente de la calzada
 box(x,y,z,w,h,d,c,a=0){
  let cs=Math.cos(a)*.5,sn=Math.sin(a)*.5;
  let p=(i,j,k)=>[x+i*w*cs-k*d*sn,y+j*h*.5,z+i*w*sn+k*d*cs];
  let b=[p(-1,-1,-1),p(-1,-1,1),p(1,-1,1),p(1,-1,-1)],u=b.map(pt=>[pt[0],pt[1]+h,pt[2]]);
  this.quad(...u,c);this.quad(...b.slice().reverse(),c);
  for(let i=0;i<4;i++){let j=(i+1)%4;this.quad(b[i],b[j],u[j],u[i],c)}
 }
 pipe(a,b,r,s,n,c,ends=true){
  const u=new T.Vector3(...a),d=new T.Vector3(...b).sub(u).normalize(),side=new T.Vector3(Math.abs(d.y)>.96?1:0,Math.abs(d.y)>.96?0:1,0).cross(d).normalize(),up=d.clone().cross(side);
  function point(p,r,i){let t=i*2*Math.PI/n;return p.map((val,j)=>val+r*(Math.cos(t)*side.getComponent(j)+Math.sin(t)*up.getComponent(j)))}
  let l=point(a,r,0),h=point(b,s,0);
  for(let i=1;i<=n;i++){
   let l2=point(a,r,i),h2=point(b,s,i);
   this.quad(l,l2,h2,h,c);
   if(ends){this.tri(l2,l,a,c);this.tri(h,h2,b,c)}
   l=l2;h=h2
  }
 }
 mesh(material){
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(this.xyz,3));geo.setAttribute('color',new T.Float32BufferAttribute(this.rgb,3));
  geo.computeVertexNormals();geo.computeBoundingSphere();
  return new T.Mesh(geo,material)
 }
}
export const matte=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
export const plain=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
export function surface(w,h,draw){
 const pic=document.createElement('canvas');pic.width=w;pic.height=h;
 const ctx=pic.getContext('2d');draw(ctx,w,h);
 const tex=new T.CanvasTexture(pic);tex.colorSpace=T.SRGBColorSpace;return tex
}
export function fadeSpot(light=false){
 const tex=surface(96,96,g=>{const f=g.createRadialGradient(48,48,1,48,48,48);
 f.addColorStop(0,'#fff');f.addColorStop(.4,light?'#ffffff65':'#ffffffcf');f.addColorStop(1,'#ffffff00');g.fillStyle=f;g.fillRect(0,0,96,96)});
 return tex
}
export function plane(pic,w,h){
 const mat=new T.MeshBasicMaterial({map:pic,transparent:true,side:T.DoubleSide,depthWrite:false});
 return new T.Mesh(new T.PlaneGeometry(w,h),mat)
}

