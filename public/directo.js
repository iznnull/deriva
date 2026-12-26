// Canal de datos opcional. Nunca solicita cámara ni micrófono.
// El servidor conserva una copia ordenada para poder recuperar cualquier hueco.
export class Directo{
 constructor(room){
  this.room=room;this.round=room.round;this.last=-Infinity;this.sent=0;
  this.pc=new RTCPeerConnection({iceServers:[{urls:'stun:stun.cloudflare.com:3478'}]});
  this.pc.onconnectionstatechange=()=>{if(this.pc.connectionState==='failed')this.close()};
  if(room.slot===0){
   this.channel(this.pc.createDataChannel('volante',{ordered:false,maxRetransmits:0}));
   this.signal().catch(()=>this.close())
  }else this.pc.ondatachannel=e=>this.channel(e.channel);
  this.cutoff=setTimeout(()=>{if(!this.connected)this.close()},11000)
 }
 get connected(){return !this.closed&&this.dc?.readyState==='open'}
 channel(dc){
  this.dc=dc;
  dc.onmessage=({data})=>{
   const r=this.room;
   if(!r.running||this.closed||r.round!==this.round||typeof data!=='string'||data.length>540)return;
   const split=data.indexOf(':');
   if(split<1||split>5)return;
   const start=Number(data.slice(0,split)),payload=data.slice(split+1);
   const max=Math.min(28800,r.sim.own.length+r.sim.hz*2);
   if(!Number.isInteger(start)||start<0||start%2||payload.length%2||start+payload.length>max||!/^[a-f0-9]+$/.test(payload))return;
   if(r.append(start,payload))this.last=performance.now()
  };
  dc.onclose=()=>this.close()
 }
 async signal(){
  const pc=this.pc;
  await pc.setLocalDescription();
  if(pc.iceGatheringState!=='complete'){
   await new Promise(resolve=>{
    const timeout=setTimeout(resolve,1350);
    pc.onicegatheringstatechange=()=>{
     if(pc.iceGatheringState==='complete'){clearTimeout(timeout);resolve()}
    }
   })
  }
  if(this.closed||this.room.round!==this.round)return;
  const sdp=pc.localDescription.sdp;
  if(!sdp.includes('a=candidate:'))return this.close();
  await this.room.send('signal',{sdp})
 }
 async receive(sdp){
  if(this.remote||this.closed||!sdp)return;
  this.remote=true;
  try{
   await this.pc.setRemoteDescription({type:this.room.slot===1?'offer':'answer',sdp});
   if(!this.closed&&this.room.slot===1)await this.signal()
  }catch{this.close()}
 }
 push(own){
  if(!this.connected||own.length===this.sent||this.dc.bufferedAmount>4096)return;
  // Los últimos 250 ms viajan de nuevo: una pérdida no detiene la simulación.
  const at=Math.max(0,own.length-this.room.sim.hz/2-(this.room.sim.hz/2)%2);
  try{this.dc.send(at+':'+own.slice(at));this.sent=own.length}catch{this.close()}
 }
 close(){
  if(this.closed)return;
  this.closed=true;clearTimeout(this.cutoff);
  this.pc.ondatachannel=this.pc.onconnectionstatechange=null;
  this.pc.close()
 }
}
