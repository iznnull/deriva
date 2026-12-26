import {Car,L,clamp,at,draft} from './fisica.js?v=10';
import {collide} from './choques.js?v=10';

// Física a 120 Hz, con dos pasos por muestra en las nuevas salas.
const dt=1/120;
function drive(c,bits,assist){
 const hand=bits>=128,axis=clamp(((bits&127)-63)/63,-1,1);
 c.step(dt,axis,hand,assist,c.boost>0?4.8:0,c.boost>0?1.26:1);
 c.boost=Math.max(0,c.boost-dt);
 if(c.cool>0){c.sliding=0;c.boost=0}
 else if(c.drifting)c.sliding+=dt;
 else if(c.sliding>0){
  if(c.sliding>.19&&!hand){c.boost=1.18;c.event('boost')}
  c.sliding=0
 }
}
function tick(pair,x,y,assist,steps){
 const [a,b]=pair;
 for(let sub=0;sub<steps;sub++){
  const s=a.s,r=b.s;
  draft(a,b,dt);draft(b,a,dt);
  drive(a,x,assist[0]);drive(b,y,assist[1]);
  collide(a,b);
  if(a.s>=L||b.s>=L){
   const f=(x,y)=>y>=L?(L-x)/(y-x):Infinity;
   const u=f(s,a.s),v=f(r,b.s);
   for(const c of pair){
    c.elapsed-=dt*(1-Math.min(u,v));c.bank();c.finished=true
   }
   return u===v?2:u<v?0:1
  }
 }
 return null
}
const byte=(str,i)=>parseInt(str.slice(i*2,i*2+2),16);
const copy=c=>Object.assign(Object.create(Car.prototype),c,{events:[],impact:null});
export class Carrera{
 constructor(data,seat){
  this.seat=seat;this.own='';this.other='';this.confirmed=0;this.winner=null;
  this.assist=[data.a0/100,data.a1/100];
  this.pair=[data.car0,data.car1].map((id,i)=>Object.assign(new Car(id),{boost:0,sliding:0,offset:i===0?-2.15:2.15}));
  this.hz=data.hz===60?60:30;this.steps=120/this.hz;
  this.preview=this.pair.map(copy);
  this.end=0;this.history=new Uint8Array(14400);
  this.shift=0;this.lateral=0;this.lastFrame=0;
  this.car=copy(this.pair[seat]);
  this.car.rival=copy(this.pair[1-seat]);this.car.count=2.25;
  this.car.grid=seat===0?1:-1;this.light=4;
 }
 sample(ms,turn,hand){
  const n=Math.max(0,Math.floor(ms*this.hz/1000));
  if(n*2<=this.own.length||this.winner!==null)return 0;
  const samples=Math.min(n-this.own.length/2,120);
  const x=(Math.round(clamp(turn,-1,1)*63)+63+(hand?128:0)).toString(16).padStart(2,'0');
  this.own+=x.repeat(samples);
  return samples/this.hz
 }
 // Se reconstituyen los dos coches en orden de parrilla. Solo el tramo con
 // controles recibidos de ambos jugadores puede decidir un choque o el ganador.
 advance(ms){
  const me=this.car,j=this.seat;
  me.count=clamp(-ms*.00075,0,2.25);
  const light=Math.ceil(me.count/.75);
  if(this.light!==light){this.light=light;me.event(light?'count':'go')}

  const size=Math.min(this.own.length,this.other.length)/2;
  const limit=Math.min(this.own.length/2,size+Math.ceil(this.hz*.6));
  if(size===this.confirmed&&limit===this.end&&this.shift===0&&this.lateral===0)return me;
  const step=(cars,n,b)=>{
   const a=byte(this.own,n);
   return tick(cars,j?b:a,j?a:b,this.assist,this.steps)
  };
  let rebuild=false;
  while(this.confirmed<size&&this.winner===null){
   const b=byte(this.other,this.confirmed);
   if(this.confirmed<this.end&&b!==this.history[this.confirmed])rebuild=true;
   this.winner=step(this.pair,this.confirmed,b);
   this.confirmed++
  }
  for(let i=0;i<2;i++){
   const c=this.pair[i];
   if(i===j&&c.events.length)me.events.push(...c.events);
   c.events.length=0;
   if(c.impact){(i===j?me:me.rival).impact=c.impact;c.impact=null}
  }
  // Avanzar solo la parte nueva. Recalcular desde el último estado común
  // si una entrada recibida difiere de lo previsto o cambia el horizonte.
  const projected=this.preview,lastEnd=this.end;
  if(rebuild||size>=this.end||this.winner!==null||projected[0].finished){
   for(let i=0;i<2;i++){
    const c=projected[i],events=c.events;
    events.length=0;
    Object.assign(c,this.pair[i],{events,impact:null})
   }
   this.end=this.confirmed
  }
  const prev=size?byte(this.other,size-1):63;
  if(this.winner===null)for(let k=this.end;k<limit;k++){
   const bits=k-size<this.hz*.16?prev:63;
   this.history[k]=bits;this.end=k+1;
   if(step(projected,k,bits)!==null)break
  }
  // Suavizar las correcciones visuales del contrario lejos del contacto.
  // El piloto local y los cálculos de colisión mantienen su posición exacta.
  const peer=projected[1-j],elapsed=ms-this.lastFrame;
  this.lastFrame=ms;
  if(this.winner!==null||elapsed>150||Math.abs(projected[j].s-peer.s)<6){
   this.shift=this.lateral=0
  }else{
   if(rebuild){
    this.shift=clamp(me.rival.s+(this.end-lastEnd)*peer.v/this.hz-peer.s,-2.8,2.8);
    this.lateral=clamp(me.rival.offset-peer.offset,-1.7,1.7)
   }
   const decay=Math.exp(-Math.max(0,elapsed)/65);
   this.shift=Math.abs(this.shift)>.005?this.shift*decay:0;
   this.lateral=Math.abs(this.lateral)>.005?this.lateral*decay:0
  }
  for(let i=0;i<2;i++){
   const out=i===j?me:me.rival;
   const {events,impact}=out;
   Object.assign(out,projected[i],{events,impact})
  }
  if(this.shift||this.lateral){
   me.rival.s+=this.shift;me.rival.frame=at(me.rival.s);
   me.rival.offset=clamp(me.rival.offset+this.lateral,-me.rival.edge(),me.rival.edge())
  }
  return me
 }
}
