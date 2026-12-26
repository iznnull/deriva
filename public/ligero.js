import {circuit} from './fisica.js?v=10';
import {skies} from './paisajes.js?v=10';
import {circuits} from './catalogo.js?v=10';
// Rasterizador para WebViews sin WebGL. Comparte las mallas, la cámara y la simulación.
import * as T from './motor.js';
const rgb=(r,g,b)=>0xff000000|r|(g<<8)|(b<<16);
const srgb=x=>Math.min(255,255*(x<.0031308?12.92*x:1.055*Math.pow(x,1/2.4)-.055))|0;
const sat=x=>Math.min(1,Math.max(0,x));
function mix(a,b,x){const m=256*x|0,n=256-m;return rgb(((a&255)*n+(b&255)*m)>>8,(((a>>8)&255)*n+((b>>8)&255)*m)>>8,(((a>>16)&255)*n+((b>>16)&255)*m)>>8)}
const color=v=>rgb(v>>16,(v>>8)&255,v&255);
const palette=skies.map(sky=>sky.map(color));
const mist=circuits.map(x=>color(x.fog));
function pixels(t){
 if(t.pixels)return t.pixels;
 const {width:w,height:h}=t.image;
 return t.pixels={w,h,data:new Uint32Array(t.image.getContext('2d').getImageData(0,0,w,h).data.buffer)}
}
export function software(canvas){
 const g=canvas.getContext('2d',{alpha:false}),vp=new T.Matrix4(),mv=new T.Matrix4(),m=new T.Matrix4(),frustum=new T.Frustum();
 let W,H,img,out,zbuf,fx,fy,cx,cy,texture,alpha=1,write=true;
 const transparent=[],sprites=[];
 function setSize(w,h){
  const sc=Math.min(1,Math.sqrt(327680/(w*h)));
  W=canvas.width=Math.floor(w*sc);H=canvas.height=Math.floor(h*sc);
  cx=W*.5;cy=H*.5;
  img=g.createImageData(W,H);out=new Uint32Array(img.data.buffer);zbuf=new Float32Array(out.length)
 }
 function horizon(camera){
  const e=camera.matrixWorld.elements,hy=cy-fy*e[9]/e[5],lightX=(e[0]+e[2]*.32),lightZ=-(e[8]+e[10]*.32),sun=cx+fx*lightX/Math.max(.05,lightZ),sunY=hy-fy*.105,sr=fy*.055;
  const [c0,c1,c2,c3,disc,floor]=palette[circuit];
  for(let y=0;y<H;y++){
   let t=(hy-y)/fy;
   let c=t<0?(circuit?floor:mix(rgb(103,135,187),floor,sat(-t*9))):t<.12?mix(c0,c1,t/.12):t<.35?mix(c1,c2,(t-.12)/.23):mix(c2,c3,sat((t-.35)*4));
   const b=y*W;out.fill(c,b,b+W);
   if(lightZ>.43&&sun> -W&&sun<2*W){
    const y2=(y-sunY)**2;
    let r=Math.sqrt(Math.max(0,sr*sr-y2));
    const radius=sr*(t>0?4:1.5+Math.sin(y*12)*.76);
    const end=Math.min(W,sun+radius)|0;
    for(let x=Math.max(0,sun-radius)|0;x<end;x++){
     const a=Math.abs(x-sun);
     out[b+x]=a<r?disc:mix(c,circuit?disc:0xff65d5ff,sat(1-a/radius)*(t>0?.66*sat(1-y2/(sr*sr*24)):.69))
    }
   }
  }
  zbuf.fill(0)
 }
 function tri(a,b,c,col){
  if(a.y>b.y){let p=a;a=b;b=p}if(b.y>c.y){let p=b;b=c;c=p}if(a.y>b.y){let p=a;a=b;b=p}
  const low=Math.max(0,Math.ceil(a.y-.5)),high=Math.min(H,Math.ceil(c.y-.5));
  if(low>=high)return;
  const bx=b.x-a.x,by=b.y-a.y,dx=c.x-a.x,dy=c.y-a.y;
  const det=bx*dy-by*dx;if(Math.abs(det)<.015)return;
  const sx=dx/dy,x1=by>0?bx/by:0,x2=c.y>b.y?(c.x-b.x)/(c.y-b.y):0;
  const izx=((b.iz-a.iz)*dy-(c.iz-a.iz)*by)/det,izy=(c.iz-a.iz-izx*dx)/dy;
  let ux=0,uy=0,vx=0,vy=0;
  const tex=texture;
  if(tex){ux=((b.u-a.u)*dy-(c.u-a.u)*by)/det;uy=(c.u-a.u-ux*dx)/dy;vx=((b.v-a.v)*dy-(c.v-a.v)*by)/det;vy=(c.v-a.v-vx*dx)/dy}
  for(let j=low;j<high;j++){
   const height=j+.5-a.y,ls=a.x+sx*height,rs=height<by?a.x+x1*height:b.x+x2*(height-by);
   const start=Math.max(0,Math.ceil(Math.min(ls,rs)-.5)),stop=Math.min(W,Math.ceil(Math.max(ls,rs)-.5));
   if(start>=stop)continue;
   const shift=start+.5-a.x;let z=a.iz+height*izy+shift*izx;
   let u=a.u+height*uy+shift*ux,v=a.v+height*vy+shift*vx;
   for(let k=j*W+start,end=j*W+stop;k<end;k++,z+=izx,u+=ux,v+=vx){
    if(z<=zbuf[k])continue;
    let value=col;
    if(tex){
     const x=Math.floor(u/z*tex.w),y=Math.floor((1-v/z)*tex.h);
     value=tex.data[(((y%tex.h)+tex.h)%tex.h)*tex.w+((x%tex.w)+tex.w)%tex.w];
     const opacity=(value>>>24)/255*alpha;
     if(opacity<.002)continue;
     if(opacity<.999){if(col!==-1)value=col;value=mix(out[k],value,opacity)}
    }else if(alpha<1)value=mix(out[k],value,alpha);
    out[k]=value;
    if(write)zbuf[k]=z
   }
  }
 }
 const pt=()=>({x:0,y:0,z:0,ix:0,iy:0,iz:0,u:0,v:0,tu:0,tv:0});
 const a=pt(),b=pt(),c=pt(),d=pt(),e=pt(),verts=[a,b,c];
 function project(p){
  const r=1/p.z;p.iz=r;p.x=cx+p.ix*r;p.y=cy-p.iy*r;p.u=p.tu*r;p.v=p.tv*r
 }
 function clip(p,q,r){
  const t=(.18-p.z)/(q.z-p.z);r.ix=p.ix+(q.ix-p.ix)*t;r.iy=p.iy+(q.iy-p.iy)*t;r.z=.18;r.tu=p.tu+(q.tu-p.tu)*t;r.tv=p.tv+(q.tv-p.tv)*t;project(r)
 }
 function painted(x,y,z,col){
  if(x.z>=.18){project(x);project(y);project(z);tri(x,y,z,col);return}
  if(y.z>=.18&&z.z>=.18){clip(x,y,d);clip(x,z,e);project(y);project(z);tri(d,y,z,col);tri(d,z,e,col)}
  else{if(z.z<.18){const p=y;y=z;z=p}clip(x,z,d);clip(y,z,e);project(z);tri(d,e,z,col)}
 }
 function mesh(o){
  const geo=o.geometry,mat=o.material,att=geo.attributes,xyz=att.position.array,norm=att.normal?.array,colors=att.color?.array,uv=att.uv?.array,idx=geo.index?.array;
  if(o.frustumCulled&&!frustum.intersectsObject(o))return;
  m.multiplyMatrices(mv,o.matrixWorld);const p=m.elements,wr=o.matrixWorld.elements,tint=mat.color;
  texture=mat.map?pixels(mat.map):null;alpha=mat.opacity;write=mat.depthWrite;
  const lit=mat.isMeshLambertMaterial||mat.isMeshPhongMaterial;
  const end=Math.min(geo.drawRange.count,idx?idx.length:att.position.count);
  for(let i=0;i<end;i+=3){
   let mask=31;
   for(let j=0;j<3;j++){
    const l=idx?idx[i+j]:i+j,k=l*3,x=xyz[k],y=xyz[k+1],z=xyz[k+2],v=verts[j];
    v.z=-(p[2]*x+p[6]*y+p[10]*z+p[14]);
    v.ix=(p[0]*x+p[4]*y+p[8]*z+p[12])*fx;v.iy=(p[1]*x+p[5]*y+p[9]*z+p[13])*fy;
    const dx=cx*v.z,dy=cy*v.z;
    mask&=(v.z<.18?1:0)|(v.ix< -dx?2:0)|(v.ix>dx?4:0)|(v.iy< -dy?8:0)|(v.iy>dy?16:0);
    if(uv){v.tu=uv[2*l];v.tv=uv[2*l+1]}
   }
   if(mask)continue;
   const k=(idx?idx[i]:i)*3;
   let r=tint.r,h=tint.g,b0=tint.b;
   if(colors){r*=colors[k];h*=colors[k+1];b0*=colors[k+2]}
   if(lit){
    const x=norm[k],y=norm[k+1],z=norm[k+2];
    let u=wr[0]*x+wr[4]*y+wr[8]*z,v=wr[1]*x+wr[5]*y+wr[9]*z,w=wr[2]*x+wr[6]*y+wr[10]*z;
    const face=(p[0]*x+p[4]*y+p[8]*z)*a.ix/fx+(p[1]*x+p[5]*y+p[9]*z)*a.iy/fy-(p[2]*x+p[6]*y+p[10]*z)*a.z;
    if(face>0){u=-u;v=-v;w=-w}
    const lum=Math.max(0,u*.619+v*.722+w*.309)*.68;
    r*=.43+.195*v+lum;h*=.37+.17*v+lum*.75;b0*=.54+.082*v+lum*.48
   }
   let col=rgb(srgb(r),srgb(h),srgb(b0));
   let dist=(a.z+b.z+c.z)*.3333;
   if(mat.fog&&dist>10)col=mix(col,mist[circuit],1-Math.exp(-.00003136*dist*dist));
   if(!mask&&a.z>=.18&&b.z>=.18&&c.z>=.18){project(a);project(b);project(c);tri(a,b,c,col)}
   else if(a.z<.18)painted(a,b,c,col);else if(b.z<.18)painted(b,c,a,col);else painted(c,a,b,col)
  }
 }
 function render(scene,camera){
  scene.updateMatrixWorld();camera.updateMatrixWorld();
  fx=camera.projectionMatrix.elements[0]*cx;fy=camera.projectionMatrix.elements[5]*cy;
  mv.copy(camera.matrixWorldInverse);vp.multiplyMatrices(camera.projectionMatrix,mv);frustum.setFromProjectionMatrix(vp);
  horizon(camera);transparent.length=sprites.length=0;
  scene.traverseVisible(o=>{if(o.isSprite)sprites.push(o);else if(o.isMesh&&!o.material.isShaderMaterial){if(o.material.transparent)transparent.push(o);else mesh(o)}});
  for(let o of transparent)mesh(o);
  g.putImageData(img,0,0);
  for(let s of sprites){
   const f=s.material;
   m.multiplyMatrices(mv,s.matrixWorld);const p=m.elements,z=-p[14];if(z<.2)continue;
   const x=cx+fx*p[12]/z,y=cy-fy*p[13]/z;
   g.globalAlpha=f.opacity;g.drawImage(f.map.image,x-s.scale.x*fx*.5/z,y-s.scale.y*fy*.5/z,s.scale.x*fx/z,s.scale.y*fy/z)
  }
  g.globalAlpha=1
 }
 return {setSize,render}
}
