import {sparks} from './chispas.js';
import {software} from './ligero.js?v=10';
import * as T from './motor.js';
import {coast} from './mundo.js?v=10';
import {coupe} from './coche.js?v=10';
import {surface,matte,plain} from './malla.js';
import {circuit,at,side,clamp,lerp,PI,delta,approach} from './fisica.js?v=10';
function trails(scene){
 // Anillos de partículas y marcas. La memoria se mantiene constante durante la sesión.
 let smoke=surface(96,96,g=>{
  let f=g.createRadialGradient(48,48,1,48,48,47);
  f.addColorStop(0,'#fff');f.addColorStop(.4,'#ffffffe2');f.addColorStop(1,'#ffffff00');
  g.fillStyle=f;g.fillRect(0,0,96,96);g.globalCompositeOperation='destination-in';
  g.beginPath();for(let i=0;i<8;i++){let t=i*PI/4;g.moveTo(48+Math.cos(t)*20,48+Math.sin(t)*20);g.arc(48+Math.cos(t)*20,48+Math.sin(t)*20,24,0,PI*2)}g.fill()
 });
 const pool=Array.from({length:44},()=>{
  const sprite=new T.Sprite(new T.SpriteMaterial({map:smoke,transparent:true,opacity:.35,depthWrite:false,color:0xffe6db}));
  sprite.visible=false;scene.add(sprite);return {sprite}
 });
 let puff=0,clock=0,offset=0,last=null;
 const strips=1000,raw=new Float32Array(strips*18),buf=new T.BufferAttribute(raw,3).setUsage(T.DynamicDrawUsage);
 const geo=new T.BufferGeometry();geo.setAttribute('position',buf);
 const tracks=new T.Mesh(geo,new T.MeshBasicMaterial({color:0x171526,transparent:true,opacity:.64,side:T.DoubleSide,depthWrite:false}));
 tracks.frustumCulled=false;tracks.renderOrder=1;scene.add(tracks);
 function update(c,dt){
  for(const p of pool){
   const f=p.sprite;if(!f.visible)continue;p.age+=dt;
   if(p.age>=p.life){f.visible=false;continue}
   f.position.x+=p.dx*dt;f.position.y+=dt*.67;f.position.z+=p.dz*dt;
   const t=p.age/p.life;f.scale.setScalar(.52+t*1.76);f.material.opacity=(1-t)*.53;f.material.rotation+=dt*.7
  }
  if(!c.drifting){last=null;return}
  clock+=dt;const mark=[];
  for(let d of [-1,1]){
   const h=c.dir+c.slip;
   const rear=-1.38*c.spec.size[2],track=d*.933*c.spec.size[0];
   let a=rear*Math.cos(h)-track*Math.sin(h),b=rear*Math.sin(h)+track*Math.cos(h);
   const p=at(c.s+a/(c.frame.scale*(1-c.frame.k*c.offset)));
   mark.push(side(p,c.offset+b-.105,.041),side(p,c.offset+b+.105,.041));
   if(clock>=.035){
    let f=pool[puff];puff=(puff+1)%pool.length;
    f.age=0;f.life=.48+Math.random()*.27;f.dx=(Math.random()-.5)*1.8-Math.sin(p.a)*d*.89;
    f.dz=(Math.random()-.5)*1.8+Math.cos(p.a)*d*.89;
    f.sprite.position.set(...side(p,c.offset+b,.25));
    f.sprite.visible=true;f.sprite.material.opacity=.6;f.sprite.material.rotation=Math.random()*6;f.sprite.scale.setScalar(.5)
   }
  }
  if(clock>=.035)clock=0;
  if(last){
   for(let i=0;i<4;i+=2){
    let n=offset*18;
    raw.set([...last[i],...last[i+1],...mark[i],...mark[i],...last[i+1],...mark[i+1]],n);
    if(buf.updateRanges.length<4)buf.addUpdateRange(n,18);offset=(offset+1)%strips
   }
   buf.needsUpdate=true
  }
  last=mark
 }
 function clear(){last=null;raw.fill(0);buf.clearUpdateRanges();buf.needsUpdate=true;offset=0;pool.forEach(p=>p.sprite.visible=false)}
 return {update,clear}
}
export function display(canvas){
 const context=canvas.getContext('webgl2',{alpha:false,antialias:true,powerPreference:'high-performance'});
 const renderer=context?new T.WebGLRenderer({canvas,context,alpha:false,antialias:true}):software(canvas);
 const camera=new T.PerspectiveCamera(56,1,.18,640);
 const target=new T.Vector3(),position=new T.Vector3(),label=new T.Vector3();
 let scene,weather,model,marks,metal,rival,skids,track=-1,vehicle=-1;
 function dispose(root){
  if(!root)return;
  const materials=new Set();
  root.traverse(obj=>{
   if(obj.isMesh)obj.geometry.dispose();
   if(obj.material&&obj.material!==matte&&obj.material!==plain)materials.add(obj.material)
  });
  for(const mat of materials){mat.map?.dispose();mat.dispose()}
 }
 function setup(id){
  if(track!==circuit){
   dispose(scene);scene=new T.Scene();weather=coast(scene);
   marks=trails(scene);metal=sparks(scene);skids=null;rival=null;
   track=circuit;vehicle=-1
  }
  if(vehicle!==id){
   if(vehicle>=0){
    scene.remove(model.car);dispose(model.car);
    if(rival){scene.remove(rival.car);dispose(rival.car);rival=null}
   }
   model=coupe(false,id);scene.add(model.car);vehicle=id
  }
 }
 let w,h,quality=1,frames=0,total=0;
 function resize(width,height,sharp=1){
  w=width;h=height;
  const maxHeight=Math.min(1080,Math.sqrt((context?1610000:327680)*h/w))*sharp;
  const ratio=Math.min(2*sharp,(window.devicePixelRatio||1)*sharp,maxHeight/h);
  renderer.setSize(Math.round(w*ratio),Math.round(h*ratio),false);camera.aspect=w/h;
  camera.updateProjectionMatrix();frames=total=0
 }
 function draw(c,dt){
  setup(c.id);
  const p=c.frame,vel=c.v/38;
  const ahead=at(c.s+11+c.v*.21),orientation=p.a+c.camDir+clamp(delta(ahead.a,p.a)*.21,-.12,.12);
  const reach=6.38+(c.rival?.86:0)+.53*vel+.34*Math.abs(c.slip);
  const shake=c.kick;
  const start=c.rival?clamp(1-c.elapsed/1.65,0,1):0;
  position.set(...side(p,c.offset+start*start*(3-2*start)*2.15*(c.grid||1)));
  const ax=Math.cos(orientation),az=Math.sin(orientation);
  const back=at(c.s-reach);
  const rattle=(Math.random()-.5)*shake*.25;
  camera.position.set(position.x-reach*ax+rattle,back.h+2.42+(c.rival?.46:0)+.32*vel+rattle,position.z-reach*az);
  target.set(position.x+ax*10.4,position.y+.22+10.4*p.slope,position.z+az*10.4);
  camera.lookAt(target);camera.rotateZ(c.roll*.24+rattle*.16);
  camera.fov=52+vel*6+5.4*c.draft+Math.abs(c.slip)*2+Math.max(0,1.56-camera.aspect)*12;
  camera.updateProjectionMatrix();
  const ai=c.rival;
  if(ai&&rival&&rival.id!==ai.id){scene.remove(rival.car);dispose(rival.car);rival=null}
  if(ai&&!rival){rival=coupe(true,ai.id);rival.id=ai.id;scene.add(rival.car);skids??=trails(scene)}
  if(rival){
   rival.car.visible=!!ai&&ai.s>c.s-2.6&&ai.s<c.s+160;
   if(ai){if(rival.car.visible)rival.update(ai,dt);skids.update(ai,dt)}
  }
  model.update(c,dt);marks.update(c,dt);metal.update(c,dt);weather(camera,c);renderer.render(scene,camera);
  if(ai&&rival.car.visible&&ai.s-c.s<52){
   label.copy(rival.car.position);label.y+=1.87;label.project(camera);
   if(label.z<1&&label.z>0&&Math.abs(label.x)<.94&&label.y<.56&&label.y>-.6)
    return {x:(1+label.x)*50,y:(1-label.y)*50}
  }
 }
 function tune(dt){
  if(dt<=0||document.hidden)return;
  frames++;total+=Math.min(.2,dt);
  if(frames>=24||(frames>=6&&total/frames>.065)){
   const avg=total/frames;
   if(avg>.022&&quality>.56){quality=Math.max(.55,quality*.81);resize(w,h,quality)}
   else if(avg<.0172&&quality<.995&&frames>270){quality=Math.min(1,quality+.08);resize(w,h,quality)}
   else if(avg>=.0172||frames>280){frames=total=0}
  }
 }
 return {draw,resize:(w,h)=>resize(w,h,quality),tune,clear(){marks?.clear();metal?.clear();skids?.clear()}}
}
