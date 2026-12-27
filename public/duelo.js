import {stages} from './historia.js?v=13';
import {Car,circuit,L,at,clamp,approach,delta,draft} from './fisica.js?v=10';

import {collide} from './choques.js?v=10';

// Una vuelta desde la parrilla. El rival usa los mismos neumáticos y motor.
export class Duelo extends Car {
 constructor(id=0){
  super(id);
  this.stage=circuit;this.opponent=stages[circuit];
  this.rival=new Car(id);
  this.offset=-2.15;this.rival.offset=2.15;
  this.boost=0;this.sliding=0;this.side=1;this.line=2.15;this.count=2.25;this.winner=null;
  this.event('count');this.phase=Math.random()*6.28;
 }
 drive(dt){
  const {pace,wander,throttle}=this.opponent;
  const ai=this.rival,gap=this.s-ai.s,p=ai.frame;
  const near=at(ai.s+6+ai.v*.14),far=at(ai.s+18+ai.v*.5);
  // Busca el vértice, pero deja un carril libre al rodar en paralelo.
  const k=near.k*.58+far.k*.42;
  let lane=clamp(115*k,-2.35,2.35)+wander*Math.sin(ai.s*.026+this.phase);
  if(gap>7||gap< -7){
   if(Math.abs(this.offset)>1.2)this.side=-Math.sign(this.offset);
   else if(Math.abs(ai.offset-this.offset)>1)this.side=Math.sign(ai.offset-this.offset)
  }
  if(Math.abs(gap)<5&&Math.abs(ai.offset-this.offset)>1)this.side=Math.sign(ai.offset-this.offset);
  const avoid=clamp((gap<0?10+gap:26-gap)/6,0,1);
  const outside=clamp(this.offset+ai.v*.23*Math.sin(this.dir),-6,6);
  const pass=this.side*clamp(Math.max(this.side*lane,this.side*outside+4.2),-5.8,5.8);
  lane+=(pass-lane)*avoid;
  this.line=approach(this.line,lane,5.2,dt);
  const curving=delta(near.a,p.a)*ai.v/(6+ai.v*.14);
  let steer=.89*curving-2.95*ai.dir+(this.line-ai.offset)*.12;
  const brake=Math.abs(near.k)>.022&&ai.v>30&&Math.abs(steer)>.38&&ai.elapsed-ai.since>1.8;
  // Los rivales aprenden a acelerar antes, trazar con precisión y mantener el ritmo.
  const target=ai.spec.max*pace+clamp(gap*.07,-.6,.9)+wander*Math.sin(ai.s*.034+this.phase);
  ai.step(dt,clamp(steer/ai.spec.steer,-1,1),brake,.64,target,throttle);
  ai.events.length=0
 }
 step(dt,axis,brake,assist=.6){
  if(this.finished)return;
  if(this.count>0){
   const before=Math.ceil(this.count/.75);
   this.count=Math.max(0,this.count-dt);
   if(this.count<1e-8)this.count=0;
   if(Math.ceil(this.count/.75)<before)this.event(this.count?'count':'go');
   return
  }
  const ai=this.rival,s=this.s,r=ai.s;
  draft(this,ai,dt);
  // El rival principiante todavía no sabe aprovechar la estela.
  if(this.stage>0)draft(ai,this,dt);
  this.drive(dt);
  super.step(dt,axis,brake,assist,this.boost>0?4.8:0,this.boost>0?1.26:1);
  this.boost=Math.max(0,this.boost-dt);
  if(this.cool>0){this.sliding=0;this.boost=0}
  else if(this.drifting)this.sliding+=dt;
  else if(this.sliding>0){
   if(this.sliding>.19&&!brake){this.boost=1.18;this.event('boost')}
   this.sliding=0
  }
  collide(this,ai);
  if(Math.max(this.s,ai.s)>=L){
   const crossing=(from,to)=>to>=L?(L-from)/(to-from):Infinity;
   const player=crossing(s,this.s),bot=crossing(r,ai.s);
   this.winner=player===bot?'draw':player<bot?'player':'ai';
   this.elapsed-=dt*(1-Math.min(player,bot));
   this.bank();this.finished=true;this.event('goal')
  }
 }
}
