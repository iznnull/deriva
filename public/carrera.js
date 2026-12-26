import {Car,L,clamp} from './fisica.js';
import {collide} from './choques.js';

// 30 muestras por segundo. Cada muestra equivale a cuatro pasos de la física original.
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
function tick(pair,inputs,assist){
 const [a,b]=pair;
 for(let sub=0;sub<4;sub++){
  const s=a.s,r=b.s;
  drive(a,inputs[0],assist[0]);drive(b,inputs[1],assist[1]);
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
  this.car=copy(this.pair[seat]);
  this.car.rival=copy(this.pair[1-seat]);this.car.count=2.25;
  this.car.grid=seat===0?1:-1;this.light=4;
 }
 sample(ms,turn,hand){
  const n=Math.max(0,Math.floor(ms*.03));
  if(n*2<=this.own.length||this.winner!==null)return 0;
  const samples=Math.min(n-this.own.length/2,120);
  const x=(Math.round(clamp(turn,-1,1)*63)+63+(hand?128:0)).toString(16).padStart(2,'0');
  this.own+=x.repeat(samples);
  return samples/30
 }
 // Se reconstituyen los dos coches en orden de parrilla. Solo el tramo con
 // controles recibidos de ambos jugadores puede decidir un choque o el ganador.
 advance(ms){
  const me=this.car,j=this.seat;
  me.count=clamp(-ms*.00075,0,2.25);
  const light=Math.ceil(me.count/.75);
  if(this.light!==light){this.light=light;me.event(light?'count':'go')}
  const size=Math.min(this.own.length,this.other.length)/2;
  const step=(cars,n,b)=>tick(cars,j?[b,byte(this.own,n)]:[byte(this.own,n),b],this.assist);
  while(this.confirmed<size&&this.winner===null){
   this.winner=step(this.pair,this.confirmed,byte(this.other,this.confirmed));
   this.confirmed++
  }
  for(const [i,c] of this.pair.entries()){
   if(i===j)me.events.push(...c.events);
   c.events.length=0;
   if(c.impact){(i===j?me:me.rival).impact=c.impact;c.impact=null}
  }
  // Predicción local limitada hasta que llega el siguiente paquete remoto.
  const projected=this.pair.map(copy);
  const prev=size?byte(this.other,size-1):63;
  if(this.winner===null)for(let k=size;k<Math.min(this.own.length/2,size+18);k++){
   if(step(projected,k,k-size<6?prev:63)!==null)break
  }
  for(const [i,c] of projected.entries()){
   const out=i===j?me:me.rival;
   const {events,impact}=out;
   Object.assign(out,c,{events,impact})
  }
  return me
 }
}
