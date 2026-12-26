import * as T from './motor.js';

// Una sola malla actualizable para las estelas de metal incandescente.
export function sparks(scene){
 const n=64,particles=Array.from({length:n},()=>({life:0}));
 const coords=new Float32Array(n*9),colors=new Float32Array(n*9);
 const geo=new T.BufferGeometry();
 const xyz=new T.BufferAttribute(coords,3).setUsage(T.DynamicDrawUsage);
 geo.setAttribute('position',xyz);
 for(let i=0;i<n;i++){
  const color=new T.Color([0xffcf39,0xff8421,0xfff5aa,0xff570e][i%4]);
  for(let j=0;j<3;j++)color.toArray(colors,9*i+3*j)
 }
 geo.setAttribute('color',new T.BufferAttribute(colors,3));
 const material=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,depthWrite:false,fog:false});
 const mesh=new T.Mesh(geo,material);mesh.frustumCulled=false;mesh.visible=false;
 scene.add(mesh);
 let next=0;
 function burst({point,angle,force,speed}){
  const cos=Math.cos(angle),sin=Math.sin(angle);
  for(let i=0;i<12+force*23;i++){
   const p=particles[next++%n];
   const forward=speed*(.27+Math.random()*.64)-Math.random()*4;
   const lateral=(Math.random()-.5)*(5+force*10);
   [p.x,p.y,p.z]=point;
   p.vx=cos*forward-sin*lateral;p.vz=sin*forward+cos*lateral;
   p.dx=p.vx-cos*speed;p.dz=p.vz-sin*speed;
   p.vy=(Math.random()-.17)*(5+force*6);
   p.life=.14+Math.random()*.24;
   p.size=.037+Math.random()*.035
  }
 }
 function update(car,dt){
  if(car.impact){burst(car.impact);car.impact=null}
  if(car.rival?.impact){
   const b=car.rival.impact;
   if(b.kind==='hit'&&Math.abs(car.s-car.rival.s)<60)burst(b);
   car.rival.impact=null
  }
  let k=0;
  for(const p of particles){
   if(p.life<=0)continue;
   p.life-=dt;p.x+=p.vx*dt;p.z+=p.vz*dt;p.y+=p.vy*dt;p.vy-=17*dt;
   const t=Math.min(1,Math.max(0,p.life)*12),r=p.size*t,trail=.041*t;
   coords[k++]=p.x;coords[k++]=p.y+r;coords[k++]=p.z;
   coords[k++]=p.x+r;coords[k++]=p.y-r;coords[k++]=p.z;
   coords[k++]=p.x+p.dx*trail;coords[k++]=p.y+p.vy*trail;coords[k++]=p.z+p.dz*trail
  }
  mesh.visible=k>0;
  if(k){geo.setDrawRange(0,k/3);xyz.needsUpdate=true}
 }
 function clear(){mesh.visible=false;for(const p of particles)p.life=0}
 return {update,clear}
}
