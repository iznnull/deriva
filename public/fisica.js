import {garage,circuits} from './catalogo.js?v=10';
// Coordenadas en metros. El eje z crece hacia el sur, los giros positivos van a la derecha.
export const PI=Math.PI, TAU=2*PI, clamp=(x,a,b)=>Math.max(a,Math.min(x,b)), lerp=(a,b,f)=>a+(b-a)*f;
export const delta=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
export const approach=(x,y,n,dt)=>x+(y-x)*(1-Math.exp(-n*dt));
export const HALF=8.5, LIMIT=HALF-1.08;
const base=[[0,0],[84,-2],[149,-40],[202,-38],[273,5],[334,-11],[367,-63],[350,-117],[277,-148],[260,-190],[306,-251],[285,-318],[205,-352],[121,-316],[79,-254],[27,-247],[-51,-301],[-123,-305],[-184,-240],[-262,-235],[-319,-174],[-294,-117],[-199,-100],[-145,-23],[-88,0]];
function chain(points,i){return points[(i+points.length)%points.length]}
function makeRoute(id){
 const nodes=circuits[id].path||base;
 let raw=[],length=0;
 for(let i=0;i<nodes.length;i++){
  const [a,b,c,d]=[-1,0,1,2].map(j=>chain(nodes,i+j));
  for(let k=0;k<200;k++){
   let t=k/200;
   let [x,z]=[0,1].map(n=>b[n]+.5*t*(c[n]-a[n]+t*(2*a[n]-5*b[n]+4*c[n]-d[n]+t*(-a[n]+3*b[n]-3*c[n]+d[n]))));
   let last=raw.at(-1);
   if(last)length+=Math.hypot(x-last.x,z-last.z);
   raw.push({x,z,length})
  }
 }
 length+=Math.hypot(raw[0].x-raw.at(-1).x,raw[0].z-raw.at(-1).z);
 raw.push({...raw[0],length});
 const N=Math.round(length/12)*12,pts=[];let j=0;
 for(let i=0;i<N;i++){
  const s=i*length/N;while(raw[j+1].length<s)j++;
  const a=raw[j],b=raw[j+1],f=(s-a.length)/(b.length-a.length);
  pts.push({x:lerp(a.x,b.x,f),z:lerp(a.z,b.z,f)})
 }
 // Suavizar las uniones antes de calcular tangentes y curvatura.
 const r=pts.map((_,i)=>{
  let w=0,x=0,z=0;
  for(let k=-38;k<=38;k++){const a=chain(pts,i+k),m=Math.exp(-k*k/355);w+=m;x+=a.x*m;z+=a.z*m}
  x/=w;z/=w;
  const u=i/N*TAU;
  const h=id===3?9+1.6*Math.sin(u*2)+1.5*Math.cos(u*4):
          id===2?14+(-z/400)*33+4*Math.sin(u*4)+1.5*Math.cos(u*8):
          id===1?10+4*Math.sin(u*3)+2.25*Math.sin(u*5):
          7.8+(-z/330)*14+2.6*Math.sin(i/N*TAU*4+.4)+1.2*Math.sin(i/N*TAU*7);
  return {x,z,h}
 });
 r.forEach((v,i)=>{const a=chain(r,i-1),b=chain(r,i+1);v.a=Math.atan2(b.z-a.z,b.x-a.x);v.slope=(b.h-a.h)/2;v.scale=Math.hypot(b.x-a.x,b.z-a.z)/2});
 r.forEach((v,i)=>{v.k=delta(chain(r,i+2).a,chain(r,i-2).a)/(4*v.scale)});
 return r
}
export const routes=circuits.map((_,id)=>makeRoute(id));
export let circuit=0,route=routes[0],L=route.length;
export function selectTrack(id){
 if(!routes[id])throw new RangeError('Circuito desconocido');
 circuit=id;route=routes[id];L=route.length
}
export function mapShape(id){
 const path=routes[id],ax=path.map(p=>p.x),az=path.map(p=>p.z);
 const x=Math.min(...ax),z=Math.min(...az),w=Math.max(...ax)-x,h=Math.max(...az)-z;
 return {box:[x-46,z-46,w+92,h+92].join(' '),
  d:'M'+path.filter((_,i)=>!(i%6)).map(p=>Math.round(p.x)+' '+Math.round(p.z)).join('L')+'Z'}
}
export function at(s){
 const i=Math.floor(s),t=s-i,n=(i%L+L)%L,a=route[n],b=route[(n+1)%L];
 return {x:lerp(a.x,b.x,t),z:lerp(a.z,b.z,t),h:lerp(a.h,b.h,t),a:a.a+delta(b.a,a.a)*t,slope:lerp(a.slope,b.slope,t),scale:lerp(a.scale,b.scale,t),k:lerp(a.k,b.k,t)}
}
export function side(p,d,y=0){return [p.x-d*Math.sin(p.a),p.h+y,p.z+d*Math.cos(p.a)]}
// Tomar las dos posiciones antes de integrar la física evita favorecer al primer piloto.
// El rebufo sigue el carril del líder. Conserva el impulso al salir por un lado.
export function draft(rear,front,dt){
 const gap=front.s-rear.s,side=Math.abs(rear.offset-front.offset);
 const aligned=clamp((3.45-side)/1.85,0,1);
 const wake=gap>3.5&&gap<42&&rear.cool<=0&&front.v>13&&rear.v>9
  ?aligned*clamp((42-gap)/17,0,1)*clamp((front.v-13)/12,0,1):0;
 // Primero hay que seguir al rival. La potencia sube suavemente durante
 // dos segundos y solo alcanza el máximo si se mantiene la alineación.
 const delay=.7,rise=2;
 if(wake>.04){
  const limit=delay+rise*wake;
  rear.draftTime=rear.draftTime<limit
   ?Math.min(limit,rear.draftTime+dt)
   :Math.max(limit,rear.draftTime-dt*.8)
 }else if(rear.draftTime<=delay){
  rear.draftTime=0
 }else{
  rear.surge=Math.max(0,rear.surge-dt);
  if(!rear.surge){
   rear.draftTime-=dt*2.5;
   if(rear.draftTime<=delay)rear.draftTime=0
  }
 }
 const t=clamp((rear.draftTime-delay)/rise,0,1);
 rear.draft=t*t*(3-2*t);
 if(wake>.04)rear.surge=.9*rear.draft
}
export class Car{
 constructor(id=0){
  this.id=id;this.spec=garage[id];
  this.halfWidth=1.055*this.spec.size[0];this.halfLength=2.27*this.spec.size[2];
  Object.assign(this,{s:0,offset:0,v:0,draft:0,draftTime:0,surge:0,dir:0,slip:0,slide:0,wheel:0,grip:1,braking:false,hold:0,
   turn:0,roll:0,points:0,combo:0,comboTime:0,mult:1,drifting:false,saved:0,best:0,hits:0,
   elapsed:0,finished:false,camDir:0,frame:at(0),cool:0,kick:0,lastContact:-5,lastWall:-5,impact:null,since:-5,lap:0,events:[]})
 }
 event(name,value=0){this.events.push({name,value})}
 edge(){
  const angle=this.dir+this.slip;
  return Math.min(LIMIT,HALF-this.halfWidth*Math.abs(Math.cos(angle))-this.halfLength*Math.abs(Math.sin(angle)))
 }
 crash(force,point,kind){
  this.draftTime=this.draft=this.surge=0;this.hits++;this.cool=.42;this.kick=Math.max(this.kick,force);
  this.combo=0;this.comboTime=0;this.saved=0;this.mult=1;
  this.drifting=false;this.boost=0;this.sliding=0;
  this.impact={force,point,kind,angle:this.frame.a,speed:this.v};
  this.event(kind,force)
 }
 bank(){
  if(this.combo>=1){const v=Math.round(this.combo);this.points+=v;this.best=Math.max(this.best,v);this.event('bank',v)}
  this.combo=0;this.comboTime=0;this.mult=1;this.saved=0
 }
 step(dt,axis,brake,assist=.6,pace=0,throttle=1){
  if(this.finished)return;
  this.elapsed+=dt;
  const p=this.frame,look=at(this.s+this.v*.52+5);
  this.cool=Math.max(0,this.cool-dt);this.kick=approach(this.kick,0,9,dt);
  this.wheel=approach(this.wheel,axis,(axis===0?19:28)*this.spec.response,dt);
  const x=this.wheel,amount=Math.abs(x);
  if(brake&&!this.braking){this.hold=.245;this.event('pull');this.since=this.elapsed}
  this.braking=brake;this.hold=Math.max(0,this.hold-dt);
  const pulled=brake||this.hold>0;
  // El freno quita adherencia al eje trasero. El morro responde antes que la velocidad.
  const initiate=pulled&&this.v>6.5&&amount>.085;
  const loose=initiate?clamp((this.v-5)/8,0,1):0;
  this.grip=approach(this.grip,1-.87*loose,initiate?13:this.spec.grip,dt);
  const prev=this.slide;
  if(initiate)this.slide=Math.sign(x);
  const sideways=1-this.grip;
  const opposite=prev*x<-.09;
  const steering=clamp(x*(1.12-.12*amount),-1,1);
  const oversteer=this.slide*sideways*(.41+.38*amount);
  const wantedSlip=clamp(oversteer*this.spec.slip+.066*x*(this.v/26),-.86,.86);
  this.slip=approach(this.slip,wantedSlip,opposite?11:initiate?10:6.4,dt);
  // Giro de la trayectoria, con límite de aceleración lateral y pequeña ayuda de rumbo.
  const radiusLock=clamp(1.27-.008*this.v,.96,1.15)*Math.min(1,this.v/8);
  const correction=clamp(-this.dir*1.98-this.offset*.042,-.6,.6);
  const assistRate=(p.k*.34+look.k*.26)*this.v+correction;
  const steerRate=steering*this.spec.steer*radiusLock*(1-.18*sideways)+this.slip*.60;
  const requested=steerRate+assist*assistRate*(1-.6*amount)*(1-.3*sideways);
  this.turn=approach(this.turn,requested,(opposite?15:10.8)*this.spec.response,dt);
  const speedBefore=this.v;
  const corner=Math.max(Math.abs(at(this.s+23).k),Math.abs(look.k),Math.abs(p.k));
  if(pulled)this.draftTime=this.draft=this.surge=0;
  const rush=this.draft;
  // Los coches ágiles conservan más velocidad al enlazar curvas con ayuda.
  const tight=clamp((corner-.004)*43,0,1);
  const cornerLoss=(this.spec.max-33-3*(this.spec.handling-8))*1.5;
  const target=this.spec.max+pace+29*rush-cornerLoss*tight*assist-amount*2.7;
  const accel=clamp((target-this.v)*(1.1+.68*rush),this.v>this.spec.max?-11:-9,this.spec.power*throttle+18*rush);
  this.v=clamp(this.v+dt*(pulled?clamp((17-this.v)*2.1,-19,2.4):accel-sideways*2.6),0,Math.max(this.v,this.spec.max+22*rush));
  this.roll=approach(this.roll,clamp(-this.turn*this.v*.0028,-.076,.076),7,dt);
  const ds=(speedBefore+this.v)*.5*dt*Math.cos(this.dir)/(p.scale*(1-p.k*this.offset));
  this.s+=ds;this.frame=at(this.s);
  this.dir=clamp(this.dir+this.turn*dt-delta(this.frame.a,p.a),-1.03,1.03);
  this.offset+=Math.sin(this.dir)*this.v*dt;
  const edge=this.edge();
  if(Math.abs(this.offset)>edge){
   const sign=Math.sign(this.offset),normalSpeed=Math.max(0,Math.sin(this.dir)*sign*this.v);
   this.offset=edge*sign;
   const force=clamp(.19+normalSpeed*.054,.2,1);
   if(this.elapsed-this.lastWall>.4&&this.v>2){
    this.lastWall=this.elapsed;
    const corner=sign*Math.sign(Math.sin(this.dir+this.slip))*1.76;
    const point=side(at(this.s+corner),sign*HALF,.58);
    this.crash(force,point,'hit');
    this.v*=1-.045-force*.33
   }
   if(normalSpeed>0){
    this.dir=-sign*(.063+.22*force);this.turn=-sign*(.16+.22*force);
    this.slip*=.53;this.grip=.78
   }
  }
  this.camDir=approach(this.camDir,this.dir*.58+this.slip*.18,5.7,dt);
  this.drifting=Math.abs(this.slip)>.195&&this.v>9&&this.cool<=0&&Math.abs(this.offset)<LIMIT-.35;
  if(this.drifting){
   this.comboTime+=dt;this.mult=1+Math.min(4,Math.floor(this.comboTime/1.1));this.saved=2.35;
   this.combo+=dt*this.v*(4+Math.abs(this.slip)*12)*this.mult
  }else if(this.saved>0){this.saved-=dt;if(this.saved<=0)this.bank()}
  if(Math.floor(this.s/L)>this.lap){this.lap++;this.event('lap',this.lap)}
 }
}
