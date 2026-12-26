// Motor, rodadura y neumáticos sintetizados en tiempo real.
export function sonido(){
 let ctx,master,motor,rubber,screech,air,filter,source,wind,tire,whine,main,bass,enabled=true,live=false;
 function init(){
  if(ctx){if(ctx.state!=='running')ctx.resume().catch(()=>{});return}
  if(!enabled)return;
  try{
   ctx=new (window.AudioContext||window.webkitAudioContext)();
   if(ctx.state!=='running')ctx.resume().catch(()=>{});
   function gain(v,target){
    let node=ctx.createGain();node.gain.value=v;node.connect(target);return node
   }
   function osc(type,hz,target){
    let node=ctx.createOscillator();node.type=type;node.frequency.value=hz;node.connect(target);node.start();return node
   }
   master=gain(0,ctx.destination);
   motor=gain(0,master);rubber=gain(0,master);air=gain(0,master);screech=gain(0,master);
   filter=ctx.createBiquadFilter();filter.type='lowpass';filter.frequency.value=420;filter.connect(motor);
   main=osc('sawtooth',74,filter);bass=osc('triangle',37,gain(.65,filter));osc('sine',3.3,gain(1.7,main.frequency));
   whine=osc('triangle',730,screech);osc('sine',23,gain(22,whine.frequency));
   source=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate);const data=source.getChannelData(0);
   for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
   function noise(center,q,target){
    const src=ctx.createBufferSource(),node=ctx.createBiquadFilter();
    src.buffer=source;src.loop=true;src.connect(node);node.type='bandpass';node.frequency.value=center;node.Q.value=q;
    node.connect(target);src.start();return node
   }
   wind=noise(295,.68,air);tire=noise(1450,2.1,rubber)
  }catch{ctx=null}
 }
 function set(p,x,t=.048){p.setTargetAtTime(x,ctx.currentTime,t)}
 function play(active){
  live=active;if(!ctx)return;
  set(master.gain,enabled&&live?.42:0,.024)
 }
 function tone(hz,len,amount,end=hz,delay=0,menu=false){
  if(!enabled||!ctx)return;
  const o=ctx.createOscillator(),v=ctx.createGain(),t=ctx.currentTime+delay;
  o.type='sine';o.connect(v);v.connect(menu?ctx.destination:master);
  o.frequency.setValueAtTime(hz,t);o.frequency.exponentialRampToValueAtTime(end,t+len);
  v.gain.setValueAtTime(.0001,t);v.gain.exponentialRampToValueAtTime(amount,t+.008);v.gain.exponentialRampToValueAtTime(.0001,t+len);
  o.start(t);o.stop(t+len)
 }
 function metal(force,wall){
  if(!enabled||!ctx)return;
  const t=ctx.currentTime,noise=ctx.createBufferSource(),band=ctx.createBiquadFilter(),level=ctx.createGain();
  noise.buffer=source;noise.connect(band);band.type='bandpass';band.Q.value=.85;
  band.frequency.setValueAtTime(wall?2700:1490,t);band.frequency.exponentialRampToValueAtTime(190,t+.19);
  band.connect(level);level.connect(master);
  level.gain.setValueAtTime(.32+.73*force,t);
  level.gain.exponentialRampToValueAtTime(.0001,t+.22+force*.23);
  noise.start(t);noise.stop(t+.5);
  tone(149,.19+.23*force,.29+.51*force,31);
  tone(wall?624:386,.13,.09+.13*force,67)
 }
 function event(e,value){
  if(e==='letter')tone(720+value*95,.075,.045,950,0,true);
  if(e==='top'||e==='signed'){
   const notes=e==='top'?[523,659,784,1047]:[784,988,1175,1568];
   notes.forEach((f,i)=>tone(f,i===3?.46:.15,.07,f,.09*i,true))
  }
  if(e==='count')tone(520,.18,.26);
  if(e==='go')tone(1040,.4,.32);
  if(e==='boost')tone(164,.38,.14,522);
  if(e==='pull')tone(290,.085,.19,80);
  if(e==='hit'||e==='contact'||e==='rear')metal(value,e==='hit');
  if(e==='bank'){tone(784,.18,.17);tone(1175,.31,.16,1175,.072)}
  if(e==='lap')tone(988,.47,.16,1976)
 }
 function tick(c,rpm){
  if(!enabled||!ctx||!live)return;
  const speed=c.v/c.spec.max,slip=Math.min(1,Math.abs(c.slip)*1.75+(c.braking?.27:0))*Math.min(1,c.v*.12);
  const hz=(47+134*rpm)*c.spec.pitch;
  set(main.frequency,hz);set(bass.frequency,hz*.493);set(filter.frequency,210+rpm*420);
  set(motor.gain,c.braking?.081:.158);set(air.gain,.22*speed);set(wind.frequency,220+speed*315);
  set(rubber.gain,.36*slip+.32*c.kick);set(tire.frequency,1050+370*slip+245*speed);
  set(whine.frequency,552+274*speed+105*slip+Math.sin(c.elapsed*46)*27);set(screech.gain,.064*slip*slip)
 }
 return {init,tick,event,play,enable(on){enabled=on;play(live)}}
}
