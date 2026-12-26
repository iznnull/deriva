import {skies,horizon,landscape} from './paisajes.js?v=10';
import {circuits} from './catalogo.js?v=10';
import * as T from './motor.js';
import {circuit,at,side,L,PI,TAU,HALF,clamp} from './fisica.js?v=10';
import {Batch,matte,plain,surface,dark,plane} from './malla.js';
let seed=6248;
function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const pick=a=>a[Math.floor(rand()*a.length)];
const steel=0x94a3bc,ink=0x1e203c,coral=0xee4535,white=0xfff4d7,yellow=0xffcc18;
function atmosphere(scene){
 const colors=skies[circuit].map(hex=>new T.Color(hex).convertLinearToSRGB());
 const dome=new T.SphereGeometry(540,54,30);
 const sky=new T.Mesh(dome,new T.ShaderMaterial({
  uniforms:{palette:{value:colors},zone:{value:circuit}},
  side:T.BackSide,depthWrite:false,
  vertexShader:'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec3 v;
   uniform vec3 palette[6];
   uniform int zone;
   float hash(vec2 p){return fract(sin(dot(mod(p,1000.),vec2(12.74,46.56)))*43758.54);}
   float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}
   void main(){
    vec3 n=normalize(v),sun=normalize(vec3(1.,.112,.32));
    float h=max(.0,n.y),t=distance(n,sun);
    vec3 c=mix(palette[0],palette[1],smoothstep(.0,.125,h));
    c=mix(c,palette[2],smoothstep(.085,.35,h));
    c=mix(c,palette[3],smoothstep(.22,.62,h));
    vec2 uv=n.xz/(abs(n.y)+.045);uv=uv*vec2(.8,2.1);
    float cl=noise(uv)+.46*noise(uv*2.7)+.21*noise(uv*5.);
    float clouds=smoothstep(.94,1.18,cl)*smoothstep(.018,.075,h)*(1.-smoothstep(.32,.68,h));
    vec3 cloudColor=zone==0?mix(vec3(1.,.69,.41),vec3(.98,.477,.59),smoothstep(.148,.32,h)):zone==3?vec3(.42,.24,.68):vec3(1.,.97,.91);
    c=mix(c,cloudColor,clouds*(zone==3?.36:.78));
    c+=(zone==3?vec3(.16,.18,.35):vec3(.48,.27,.005))*exp(-t*5.);
    c=mix(c,palette[4],1.-smoothstep(.054,.056,t));
    gl_FragColor=vec4(n.y<0.&&zone!=0?palette[5]:c,1.);
   }`
 }));sky.renderOrder=-5;sky.frustumCulled=false;scene.add(sky);
 const water=new T.Mesh(new T.PlaneGeometry(2000,2000),new T.ShaderMaterial({
 uniforms:{t:{value:0}},vertexShader:`varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
 fragmentShader:`uniform float t;varying vec3 w;
 void main(){
  vec3 n=normalize(w-cameraPosition);float q=pow(max(0.,dot(normalize(n.xz),normalize(vec2(1.,.32)))),40.);
  float a=sin(w.x*2.5+t*1.6+sin(w.z*3.1))*.6+sin(w.x*6.-t+w.z*.6)*.34;
  vec3 c=mix(vec3(.016,.44,.53),vec3(.18,.67,.67),.36+a*.33);
  c=mix(c,vec3(.53,.56,.78),smoothstep(.6,.995,n.x*n.x+n.z*n.z)*.73);
  c=mix(c,vec3(1.,.77,.46),q*(.48+smoothstep(.2,.8,a)*.5));
  c+=vec3(.25,.22,.15)*smoothstep(.84,.9,a);
  gl_FragColor=vec4(c,1.);
 }`
 }));water.rotation.x=-PI/2;water.visible=circuit===0;scene.add(water);
 const b=new Batch();
 if(circuit!==0)horizon(circuit,b,rand);
 else for(let i=0;i<148;i++){
  const p=j=>{let a=j*TAU/148,r=387+Math.sin(j*4)*30,h=14+Math.cos(a*11)*11+Math.sin(a*7)*22+Math.sin(7.7*j)*9+42*(1-Math.sin(a))*.5;
   if(a>.09&&a<1.53)h*=.27;return [Math.cos(a)*r,h,Math.sin(a)*r]};
  const a=p(i),d=p(i+1),f=[a[0],-12,a[2]],e=[d[0],-12,d[2]];
  b.tri(a,f,e,0x765787);b.tri(e,d,a,i%2?0xa6708e:0x986582)
 }
 const mountains=b.mesh(plain.clone());mountains.material.fog=false;mountains.renderOrder=-3;scene.add(mountains);
 return (pos,t)=>{mountains.position.set(pos.x,circuit?pos.y-8:0,pos.z);sky.position.copy(pos);water.material.uniforms.t.value=t}
}
function asphalt(){
 let tex=surface(768,1024,(g,w,h)=>{
  const raw=g.createImageData(w,h);
  for(let x=0;x<w;x++){
   let edge=Math.min(x,w-x)/w;
   let stripe=rand()*6+Math.sin(x*.71)*1.2+Math.cos(x*.033)*2.8;
   for(let y=0;y<h;y++){
    let i=4*(y*w+x);let grain=rand()*17-9+stripe+Math.sin(x*.17+y*.09)*2+Math.sin(y*.022)*2;
    let wear=clamp((edge-.018)*30,0,1);
    raw.data[i]=48+grain+wear*10;raw.data[i+1]=48+grain+wear*10;raw.data[i+2]=73+grain+wear*10;raw.data[i+3]=255;
    if(circuit===1){raw.data[i]+=19;raw.data[i+1]+=10;raw.data[i+2]-=6}
    if(circuit===2){raw.data[i]+=15;raw.data[i+1]+=25;raw.data[i+2]+=25}
    if(circuit===3){
     const glow=Math.exp(-edge*16)*(.31+rand()*.41);
     raw.data[i]=28+grain+(x>w*.5?145:22)*glow;raw.data[i+1]=24+grain+(x<w*.5?149:41)*glow;
     raw.data[i+2]=55+grain+170*glow
    }
   }
  }
  g.putImageData(raw,0,0);
  for(let i=0;i<1200;i++){g.fillStyle='rgba(232,222,230,.055)';g.fillRect(rand()*w,rand()*h,rand()*2,rand()*15)}
  for(let i=0;i<11;i++){let x=rand()*w;g.fillStyle=i%2?'#e1dab70b':'#06071917';g.fillRect(x,0,rand()*7+1,h)}
  for(let x of [70,153,334,428,593,688]){
   let f=g.createLinearGradient(x-23,0,x+23,0);f.addColorStop(0,'#1b1b2f00');f.addColorStop(.5,'#1210262e');f.addColorStop(1,'#15132600');g.fillStyle=f;g.fillRect(x-23,0,46,h)
  }
  for(let x of [33,w-38]){g.fillStyle=circuit===3?(x<40?'#43ddff':'#ff4499'):circuit===2?'#ffcd17':'#ffecc9';g.fillRect(x,0,6,h)}
  g.fillStyle=circuit===1?'#ffdc62':circuit===2?'#ffd734':'#fff5de';for(let a of [0,512])g.fillRect(w*.5-3,a,6,216)
 });
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=4;return tex
}
function palm(b,x,y,z,height){
 const lean=rand()*1.7-.85,tip=[x+lean,y+height,z+.5];
 b.pipe([x,y-1,z],[x+lean*.28,y+height*.48,z+.26],.29,.21,6,0x72414a);
 b.pipe([x+lean*.28,y+height*.48,z+.26],tip,.21,.157,6,0x503047);
 for(let i=0;i<12;i++){
  let a=i*2.4,r=height*(.35+rand()*.19),h=i%3*.65;
  const point=(d,l,o=0)=>[tip[0]+Math.cos(a)*r*d-o*Math.sin(a),tip[1]+l,tip[2]+Math.sin(a)*r*d+o*Math.cos(a)];
  let c=pick([0x125653,0x113d48,0x22654f,0x327359,0x3c7554]);
  let q=point(.45,.7+h),r1=point(.5,.4+h,.53),r2=point(.5,.42+h,-.53),end=point(1,-1.62+h*2.1);
  b.tri(tip,q,r1,c);b.tri(tip,q,r2,dark(c,.66));b.tri(r1,q,end,c);b.tri(r2,q,end,dark(c,.54))
 }
}
function pine(b,x,y,z,f){
 b.pipe([x,y-1,z],[x+.6,y+f,z],.3,.16,5,0x533446);
 for(let i=0;i<4;i++){let a=rand()*TAU,d=f*.24,h=y+f-rand()*1.3,px=x+Math.sin(a)*d,pz=z+Math.cos(a)*d;
 b.pipe([x+.4,y+f*.65,z],[px,h,pz],.139,.11,4,0x493448);
 b.pipe([px,h-.45,pz],[px,h+.76,pz],f*.34,f*.25,6,pick([0x28594c,0x15464b,0x324d46,0x285749]));b.pipe([px,h+.76,pz],[px,h+1.3,pz],f*.25,0,6,0x58713c)
 }
}
function house(b,x,y,z,a,h){
 const w=4+rand()*5,d=5+rand()*2,wall=pick([0xffdbac,0xffeee0,0xf5c299,0xffe6bc,0xe68c66]),roof=pick([0xb85436,0xd66a48,0x934846]);
 let pt=(u,v,k)=>[x+Math.cos(a)*u-Math.sin(a)*k,y+v,z+Math.sin(a)*u+Math.cos(a)*k];
 b.box(x,y+h/2-2,z,w,h+4,d,wall,a);b.box(x,y+h,z,w+.4,.28,d+.4,roof,a);
 b.box(...pt(-w*.26,h+.57,0),1.4,1.12,1.28,wall,a);
 for(let j=0;j<Math.ceil(h/3.2);j++){
  for(let i=-1;i<=1;i++){
   const k=i*w*.32,l=h-1.6-j*3.2,t=d*.5+.02;
   b.quad(pt(k-.52,l-.82,t),pt(k+.52,l-.82,t),pt(k+.52,l+.6,t),pt(k-.52,l+.6,t),rand()>.72?0xffba57:0x33394c)
  }
  b.box(...pt(0,h-2.45-j*3.2,d*.5+.36),w,.16,1.06,wall,a)
 }
}
function curveSign(b,p,i,dir){
 const d=-dir*9.4;
 const q=(x,y)=>side(p,d+x,y);
 b.box(...q(0,1.2),.12,2.4,.11,ink,p.a);
 b.quad(q(-1.28,1.55),q(1.28,1.55),q(1.28,3.04),q(-1.28,3.04),yellow);
 const r=(x,y)=>{const a=q(x*dir,y);a[0]-=.036*Math.cos(p.a);a[2]-=.036*Math.sin(p.a);return a};
 for(let j of [-.61,.61]){
  b.quad(r(j-.53,3.04),r(j+.12,3.04),r(j+.68,2.29),r(j+.03,2.29),ink);
  b.quad(r(j-.53,1.55),r(j+.12,1.55),r(j+.68,2.29),r(j+.03,2.29),ink)
 }
}
function buildTrack(scene){
 let map=asphalt(),asphaltMat=new T.MeshBasicMaterial({map,side:T.DoubleSide});
 let chunks=[];
 for(let k=0;k<L;k+=72){
  const b=new Batch(),marked=new Batch(),xyz=[],uv=[],group=new T.Group();
  for(let i=k;i<Math.min(k+72,L);i+=2){
   const p=at(i),q=at(i+2),wave=j=>Math.sin(j*.075)+Math.sin(j*.142)*.57;
   const a=side(p,-HALF),d=side(p,HALF),e=side(q,-HALF),f=side(q,HALF);
   xyz.push(...a,...d,...e,...e,...d,...f);let v=i/20,t=v+.1;uv.push(0,v,1,v,0,t,0,t,1,v,1,t);
   for(let sign of [-1,1]){
    let strip=(a,h,c,u,r,batch=b)=>batch.quad(side(p,sign*a,h),side(p,sign*c,u),side(q,sign*c,u),side(q,sign*a,h),r);
    const isBay=sign===1&&(i<530||i>1470),iTown=(i>65&&i<168||i>832&&i<990||i>1400&&i<1530||i>1745&&i<1860);
    strip(7.98,.016,8.52,.04,i%4===0?(circuit===3?ink:white):[coral,ink,0x2368ed,sign>0?0xff2880:0x33e8ff][circuit],marked);
    strip(8.5,0,10.45,-.04,[0xb38b7d,0xc5784e,0xd7e9ff,0x372944][circuit]);
    strip(8.71,.56,8.71,.88,0x7d859e);strip(8.71,.88,8.99,.91,0xf0cea2);
    strip(8.71,.53,8.94,.53,0x59627c);
    if(i%6===0){
     b.box(...side(p,sign*8.9,.45),.18,1.02,.16,ink,p.a);
     marked.box(...side(p,sign*8.76,.94),.18,.19,.15,sign>0?0xffbf21:0xf4eee2,p.a)
    }
    if(circuit!==0){
     landscape(circuit,b,marked,i,p,q,sign,rand);
     if(i%12===0&&Math.abs(p.k)>.009&&Math.sign(p.k)===-sign)curveSign(marked,p,i,-sign);
     continue
    }
    const mountain=sign<0||!isBay;
    const wall=mountain&&!iTown;
    if(wall){
     const peak=(j)=>5+3*wave(j)+((sign<0)?4:1);
     let one=side(p,10.2*sign,-.2),two=side(q,10.2*sign,-.2),A=side(p,sign*(14+wave(i)),peak(i)),B=side(q,sign*(14+wave(i+2)),peak(i+2));
     const c=sign<0?0x9e675e:0xa96457;
     b.tri(one,two,A,c);b.tri(two,B,A,dark(c,.72+rand()*.26));
     b.quad(A,B,side(q,sign*28,3),side(p,sign*28,3),0x46654b);
     if(i%10===0)pine(b,...side(p,sign*16,peak(i)-.6),4+rand()*6);
     if(i%6===0){const pt=side(p,sign*11.7,.1);b.pipe(pt,[pt[0]+.23,pt[1]+1+rand()*1.22,pt[2]],1.95,.77,6,pick([0x365746,0x435948,0x28534b]))}
    }else{
     const point=path=>side(path,sign*22,-path.h-.45);
     b.quad(side(p,sign*10,-.1),side(q,sign*10,-.1),point(q),point(p),0xb46a5a)
    }
    if(iTown&&(sign===-1||!isBay)){
     if(i%10===0)house(b,...side(p,sign*16,-.6),p.a+(sign>0?PI:0),6+rand()*8)
    }
    if((iTown||isBay||i<60)&&i%18===0)palm(b,...side(p,10.32*sign,-.3),7+rand()*5);
    if(i%12===0&&Math.abs(p.k)>.011&&Math.sign(p.k)===-sign)curveSign(marked,p,i,-sign);
    if(i%48===0&&sign===-1){
     let a=side(p,-9.6),u=side(p,-9.6,6.1),h=side(p,-7.95,6.9);
     b.pipe(a,u,.095,.07,5,ink);b.pipe(u,h,.075,.05,5,ink);
     marked.box(...h,.36,.15,1.15,0xffecad,p.a)
    }
   }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  group.add(new T.Mesh(geo,asphaltMat),b.mesh(matte),marked.mesh(plain));
  scene.add(group);chunks.push({s:k+36,group});
 }
 const start=new Batch();
 for(let d of [-1,1]){
  start.box(...side(at(0),d*9,3.35),.83,6.9,.7,ink);
  start.box(...side(at(0),d*9,4.14),.9,3.78,.78,yellow);
 }
 start.box(...side(at(0),0,6.82),.86,1.7,18.9,ink);
 start.box(...side(at(0),0,6.02),.9,.13,18.9,yellow);
 for(let i=-16;i<16;i++)for(let j=0;j<3;j++){
  const u=i*.5,r=j*.5;
  start.quad(side(at(r),u,.018),side(at(r),u+.5,.018),side(at(r+.5),u+.5,.018),side(at(r+.5),u,.018),(i+j)%2?white:ink)
 }
 scene.add(start.mesh(plain));
 const logo=plane(surface(1024,112,(g,w,h)=>{
  g.fillStyle='#17162e';g.fillRect(0,0,w,h);g.fillStyle='#ffcb24';g.font='italic 900 78px sans-serif';g.textAlign='center';g.fillText('DERIVA   /   '+circuits[circuit].name.toUpperCase(),w/2,85)
 }),13.4,1.42);logo.position.set(...side(at(-.48),0,6.82));logo.rotation.y=-PI/2-at(0).a;scene.add(logo);
 return chunks
}
export function coast(scene){
 seed=6248+circuit*449;
 const sky=atmosphere(scene);
 scene.fog=new T.FogExp2(circuits[circuit].fog,.0056);
 scene.add(new T.HemisphereLight([0xfff1ff,0xfff5df,0xe3f5ff,0xc7caff][circuit],[0xa795e7,0xf7a05f,0x8dabfc,0xda65fb][circuit],circuit===2?2.45:1.94));
 const light=new T.DirectionalLight([0xffe0b3,0xffebcc,0xfff8ef,0xf4c6ff][circuit],circuit===3?1.32:2.14);light.position.set(6,7,3);scene.add(light);
 const chunks=buildTrack(scene);
 return (cam,c)=>{
  sky(cam.position,c.elapsed);const pos=c.s%L;
  for(let {s,group} of chunks){
   let gap=(s-pos+L+L/2)%L-L/2;
   group.visible=gap> -112&&gap<400
  }
 }
}
