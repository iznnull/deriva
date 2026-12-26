import {Car,L,at,clamp,approach,LIMIT,delta} from './fisica.js';

// Una vuelta desde la parrilla. El rival usa los mismos neumáticos y motor.
export class Duelo extends Car {
 constructor(){
  super();
  this.rival=new Car();
  this.offset=-2.15;this.rival.offset=2.15;
  this.boost=0;this.sliding=0;this.side=1;this.line=2.15;this.count=2.25;this.winner=null;
  this.event('count');this.phase=Math.random()*6.28;
 }
 drive(dt){
  const ai=this.rival,gap=this.s-ai.s,p=ai.frame;
  const near=at(ai.s+6+ai.v*.14),far=at(ai.s+18+ai.v*.5);
  // Busca el vértice, pero deja un carril libre al rodar en paralelo.
  const k=near.k*.58+far.k*.42;
  let lane=clamp(115*k,-2.35,2.35)+.48*Math.sin(ai.s*.026+this.phase);
  if(gap>7||gap< -7){
   if(Math.abs(this.offset)>1.2)this.side=-Math.sign(this.offset);
   else if(Math.abs(ai.offset-this.offset)>1)this.side=Math.sign(ai.offset-this.offset)
  }
  if(Math.abs(gap)<5&&Math.abs(ai.offset-this.offset)>1)this.side=Math.sign(ai.offset-this.offset);
  const avoid=clamp((gap<0?12+gap:22-gap)/10,0,1);
  const pass=clamp(this.offset+this.side*4.2,-5.6,5.6);
  lane+=(pass-lane)*avoid;
  this.line=approach(this.line,lane,3.8,dt);
  const curving=delta(near.a,p.a)*ai.v/(6+ai.v*.14);
  let steer=.89*curving-2.95*ai.dir+(this.line-ai.offset)*.094;
  const brake=Math.abs(near.k)>.022&&ai.v>30&&Math.abs(steer)>.38&&ai.elapsed-ai.since>1.8;
  // Modula el gas al liderar o perseguir, sin cambiar la posición ni el límite del motor.
  const pace=-1.6+clamp(gap*.13,-3.3,2.7)+.96*Math.sin(ai.s*.034+this.phase)+
   (ai.elapsed<2.8?2.9:0);
  ai.step(dt,clamp(steer,-1,1),brake,.64,pace);
  ai.events.length=0
 }
 contact(){
  const ai=this.rival,d=ai.s-this.s,x=ai.offset-this.offset;
  if(Math.abs(d)>5.1||Math.abs(x)>4.8)return;
  const width=2.18+1.18*(Math.abs(Math.sin(this.dir+this.slip))+Math.abs(Math.sin(ai.dir+ai.slip)));
  const overlap=width-Math.abs(x);
  if(overlap<=0)return;
  // Un toque lateral separa las carrocerías. En un alcance cede el coche de atrás.
  if(Math.abs(d)>3.5&&overlap>4.65-Math.abs(d)){
   const front=d>0?ai:this,back=d>0?this:ai;
   if(front.s-back.s<4.65){
    back.s=front.s-4.65;back.frame=at(back.s);
    back.v=Math.min(back.v,front.v*.985);
    if(back===this)this.kick=Math.max(this.kick,.13)
   }
  }else if(Math.abs(d)<4.65){
   const side=Math.sign(x)||this.side;
   ai.offset=clamp(ai.offset+side*overlap*.66,-LIMIT,LIMIT);
   this.offset=clamp(ai.offset-side*width,-LIMIT,LIMIT);
   ai.offset=this.offset+side*width;
   if((this.dir-ai.dir)*side>0){
    const average=(this.dir+ai.dir)*.5;
    this.dir=average-.016*side;ai.dir=average+.016*side;
    this.kick=Math.max(this.kick,.12)
   }
  }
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
  this.drive(dt);
  super.step(dt,axis,brake,assist,this.boost>0?4.8:0,this.elapsed<1.4?.87:this.boost>0?1.26:1);
  this.boost=Math.max(0,this.boost-dt);
  if(this.cool>0){this.sliding=0;this.boost=0}
  else if(this.drifting)this.sliding+=dt;
  else if(this.sliding>0){
   if(this.sliding>.19&&!brake){this.boost=1.18;this.event('boost')}
   this.sliding=0
  }
  this.contact();
  if(Math.max(this.s,ai.s)>=L){
   const crossing=(from,to)=>to>=L?(L-from)/(to-from):Infinity;
   const player=crossing(s,this.s),bot=crossing(r,ai.s);
   this.winner=player===bot?'draw':player<bot?'player':'ai';
   this.elapsed-=dt*(1-Math.min(player,bot));
   this.bank();this.finished=true;this.event('goal')
  }
 }
}
