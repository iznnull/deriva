import {Carrera} from './carrera.js';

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
  const init={op,id:this.id,key:this.key,slot:this.slot,round:this.round,...extra};
  const t=performance.now();
  const response=await fetch('/api/sala',{method:'POST',headers:{'Content-Type':'application/json'},cache:'no-store',
   body:JSON.stringify(init),signal:AbortSignal.timeout?.(4900),keepalive:op==='leave'});
  const data=await response.json();
  if(!response.ok)throw Object.assign(new Error(data.error||'No se pudo abrir la sala.'),{fatal:response.status<500});
  const end=performance.now(),rtt=end-t;
  if(data.now&&rtt<this.delay){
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
 queue(op){
  this.action=op;
  if(!this.busy)this.schedule(0)
 }
 update(r){
  const prev=this.data;
  this.data=r;
  if(r.round!==this.round){
   this.round=r.round;this.roundStart=0;this.ack=0;this.done=false;
   this.running=false;this.sim=null;this.action=null
  }
  if(!r.start){
   this.notify('lobby',r);return
  }
  if(!this.running&&!this.done){
   this.sim=new Carrera(r,this.slot);
   this.running=true;
   this.roundStart=r.start-this.offset;
   this.notify('grid',r)
  }
  if(this.running){
   this.ack=r.ack||0;
   this.sim.other+=r.remote||'';
   if((r.finished&this.seat)!==0){
    this.done=true;this.running=false;
    if(r.winner!==2)this.record[r.winner]++;
    this.notify('result',r)
   }else if((r.now-r['seen'+this.peer]>14500||this.sim.own.length-this.sim.other.length>900)&&!(r.finished&(1<<this.peer))){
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
  let op=this.action||'sync',extra={};
  if(this.running){
   const {other,own,winner,confirmed}=this.sim;
   extra={from:this.ack,after:other.length,keys:own.slice(this.ack,this.ack+6000)};
   if(winner!==null&&this.ack>=2*confirmed){op='finish';extra.winner=winner}
   else if(extra.keys.length)op='input';
   else op='sync'
  }else if(this.done)extra.after=this.sim.other.length;
  try{
   const r=await this.send(op,extra);
   if(this.closed)return;
   if(op===this.action)this.action=null;
   this.update(r)
  }catch(e){
   if(this.closed)return;
   if(e.fatal||performance.now()-this.last>14000){
    this.fail(e.fatal?e.message:'Conexión perdida. Crea una sala nueva para volver a jugar.');return
   }
   this.busy=false;this.schedule(400);return
  }
  this.busy=false;
  const wait=this.action?0:this.running?125:this.done?850:this.data.car1===null?1350:550;
  this.schedule(Math.max(8,wait-(performance.now()-t)))
 }
 sample(t,axis,pull){
  if(!this.running)return 0;
  return this.sim.sample(t-this.roundStart,axis,pull)
 }
 draw(t){
  if(!this.running)return '';
  const ms=t-this.roundStart;
  this.sim.advance(ms);
  if(ms>218000){this.fail('La carrera ha superado el tiempo de conexión.');return ''}
  if(this.sim.winner!==null)return 'Confirmando llegada…';
  if(t-this.last>1700)return 'Reconectando…';
  if(ms>0&&this.sim.own.length-this.sim.other.length>62)return 'Esperando conexión del rival…';
  return ''
 }
 fail(reason){
  if(this.closed)return;
  this.close(false);this.notify('error',reason)
 }
 close(tell=true){
  if(this.closed)return;
  clearTimeout(this.timer);this.closed=true;
  if(tell&&this.data)this.send('leave').catch(()=>{})
 }
}
