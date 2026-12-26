import {Directo} from './directo.js';
import {Carrera} from './carrera.js?v=10';

export function token(){
 return Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('')
}
export function enlace(id){
 const base=/^(localhost|127\.0\.0\.1)$/.test(location.hostname)?location.origin:'https://deriva-costa-brava.iznnull.chatgpt.site';
 return base+'/#sala='+id
}
export class Sala{
 constructor(id,slot,notify,key=token()){
  this.id=id;this.slot=slot;this.key=key;this.notify=notify;this.round=1;
  this.running=false;this.done=false;this.last=performance.now();
  this.delay=Infinity;this.offset=0;this.ack=0;this.roundStart=0;
  this.record=[0,0];this.seat=1<<slot;this.peer=1-slot;
 }
 async send(op,extra={}){
  const init={op,rules:10,hz:60,id:this.id,key:this.key,slot:this.slot,round:this.round,...extra};
  const t=performance.now();
  const response=await fetch('/api/sala',{method:'POST',headers:{'Content-Type':'application/json'},cache:'no-store',
   body:JSON.stringify(init),signal:AbortSignal.timeout?.(4900),keepalive:op==='leave'});
  const data=await response.json();
  if(!response.ok)throw Object.assign(new Error(data.error||'No se pudo abrir la sala.'),{fatal:response.status<500});
  const end=performance.now(),rtt=end-t;
  if(op!=='signal'&&data.now&&rtt<this.delay){
   this.offset=data.now-(t+end)*.5;this.delay=rtt
  }
  this.last=end;
  return data
 }
 async open(op,prefs){
  const r=await this.send(op,{track:prefs.track,car:prefs.vehicle,assist:prefs.assist});
  if(this.closed)return;
  if(r.start)throw Object.assign(new Error('La carrera ya ha empezado.'),{fatal:true});
  this.round=r.round;
  this.update(r);this.schedule(450)
 }
 schedule(ms){
  clearTimeout(this.timer);
  if(!this.closed)this.timer=setTimeout(()=>this.exchange(),ms)
 }
 queue(op,extra={}){
  this.action={op,extra};

  if(!this.busy)this.schedule(0)
 }
 pick(key,value){
  if(this.running||this.done||this.closed||(this.data.ready&this.seat))return;
  const extra=this.action?.op==='pick'?this.action.extra:{};
  this.queue('pick',{...extra,[key]:value});
  this.notify('lobby',this.data)
 }
 append(start,keys){
  if(!this.running||!keys)return false;
  const skip=this.sim.other.length-start;
  if(skip<0||skip>=keys.length)return false;
  this.sim.other+=keys.slice(skip);return true
 }
 update(r,after=0){
  const prev=this.data;
  this.data=r;
  if(r.round!==this.round){
   this.direct?.close();this.direct=null;
   this.round=r.round;this.roundStart=0;this.ack=0;this.done=false;after=0;
   this.running=false;this.sim=null;this.action=null;this.beforeSend=null;this.relayBackup=false
  }
  if(!r.start){
   this.notify('lobby',r);return
  }
  if(!this.running&&!this.done){
   this.sim=new Carrera(r,this.slot);
   this.running=true;
   this.roundStart=r.start-this.offset;
   if(r.direct===3&&typeof RTCPeerConnection==='function'){
    try{this.direct=new Directo(this)}catch{this.direct=null}
   }
   this.notify('grid',r)
  }
  if(this.running){
   this.ack=r.ack||0;
   this.append(after,r.remote);
   if(r.sdp)this.direct?.receive(r.sdp);
   if((r.finished&this.seat)!==0){
    this.done=true;this.running=false;this.direct?.close();
    if(r.winner!==2)this.record[r.winner]++;
    this.notify('result',r)
   }else if((r.now-r['seen'+this.peer]>14500||this.sim.own.length-this.sim.other.length>30*this.sim.hz)&&!(r.finished&(1<<this.peer))){
    this.fail('El otro piloto ha perdido la conexión.')
   }
  }else if(this.done&&prev?.again!==r.again)this.notify('again',r)
  if(this.done&&(r['seen'+this.peer]<0||r.now-r['seen'+this.peer]>60000)){
   this.close(false);this.notify('departed',r)
  }
 }
 async exchange(){
  if(this.closed||this.busy)return;
  this.busy=true;
  const t=performance.now();
  const action=this.action;
  let op=action?.op||'sync',extra=action?.extra||{};
  if(op==='ready')extra={car:this.data['car'+this.slot],track:this.data.track,...extra};
  if(this.running){
   this.beforeSend?.(t);
   if(this.closed)return;
   const {other,own,winner,confirmed}=this.sim;
   extra={from:this.ack,after:other.length,keys:own.slice(this.ack,this.ack+6000),
    pull:!!this.direct&&!this.direct.closed&&!this.direct.remote};
   if(winner!==null&&this.ack>=2*confirmed){op='finish';extra.winner=winner}
   else if(extra.keys.length)op='input';
   else op='sync'
  }else if(this.done)extra.after=this.sim.other.length;
  try{
   const r=await this.send(op,extra);
   if(this.closed)return;
   if(action===this.action)this.action=null;
   this.update(r,extra.after||0)
  }catch(e){
   if(this.closed)return;
   if(e.fatal||performance.now()-this.last>14000){
    this.fail(e.fatal?e.message:'Conexión perdida. Crea una sala nueva para volver a jugar.');return
   }
   this.busy=false;this.schedule(400);return
  }
  this.busy=false;
  const fast=this.direct?.connected&&performance.now()-this.direct.last<160;
  this.relayBackup=fast;
  const wait=this.action?0:this.running?(this.sim.winner!==null?0:fast?460:60):this.done?500:this.data.car1===null?1050:380;
  this.schedule(Math.max(8,wait-(performance.now()-t)))
 }
 sample(t,axis,pull){
  if(!this.running)return 0;
  const dt=this.sim.sample(t-this.roundStart,axis,pull);
  if(dt>0)this.direct?.push(this.sim.own);
  if(this.relayBackup&&!this.busy&&(!this.direct?.connected||t-this.direct.last>170)){
   this.relayBackup=false;this.schedule(0)
  }
  return dt
 }
 draw(t){
  if(!this.running)return '';
  const ms=t-this.roundStart;
  this.sim.advance(ms);
  if(ms>218000){this.fail('La carrera ha superado el tiempo de conexión.');return ''}
  if(this.sim.winner!==null){
   if(!this.busy)this.schedule(0);
   return 'Confirmando llegada…'
  }
  if(t-this.last>1700)return 'Reconectando…';
  if(ms>0&&this.sim.own.length-this.sim.other.length>2*this.sim.hz)return 'Esperando conexión del rival…';
  return ''
 }
 fail(reason){
  if(this.closed)return;
  this.close(false);this.notify('error',reason)
 }
 close(tell=true){
  if(this.closed)return;
  clearTimeout(this.timer);this.closed=true;this.direct?.close();
  if(tell&&this.data)this.send('leave').catch(()=>{})
 }
}
