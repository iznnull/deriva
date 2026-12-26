import {Car,route,clamp} from './fisica.js';
import {display} from './vista.js';
import {sonido} from './audio.js';
const $=id=>document.getElementById(id),stage=$('stage'),road=$('road'),sound=sonido();
const fmt=new Intl.NumberFormat('es-ES',{useGrouping:'always',maximumFractionDigits:0});
const pts=n=>fmt.format(n);
const defaults={sense:80,assist:60},prefs={...defaults,sound:true,record:0,timed:0};
try{Object.assign(prefs,JSON.parse(localStorage.getItem('deriva-costa:1')||'{}'))}catch{}
function save(){try{localStorage.setItem('deriva-costa:1',JSON.stringify(prefs))}catch{}}
let state='home',lastPage='home',view,car=new Car(),W,H,portrait,scale,axis=0,pulling=false,pulse=0,pad=null,hand=null,origin=0,newsTime=0,clock=0,rest=0,drawClock=0;
let gear=0,rotations=0,bright=false;
const keys=new Set();
function logX(e){return portrait?e.clientY:e.clientX}
function rect(el){
 const r=el.getBoundingClientRect();
 return portrait?[r.top,r.height]:[r.left,r.width]
}
function paintStick(v){
 $('stick').style.transform='translate3d('+v*3.13+'rem,0,0)'
}
function brake(on){
 if(on&&!pulling)pulse=.062;
 pulling=on;$('brake').classList.toggle('active',on)
}
function release(){
 keys.clear();pad=hand=null;axis=0;pulse=0;brake(false);paintStick(0)
}
function layout(){
 const w=innerWidth,h=innerHeight;
 portrait=h>w;W=Math.max(w,h);H=Math.min(w,h);
 scale=Math.min(W/788,H/400,1.9);
 stage.style.cssText='width:'+W+'px;height:'+H+'px;transform:'+(portrait?'translateX('+w+'px) rotate(90deg)':'none');
 document.documentElement.style.fontSize=10*scale+'px';
 stage.classList.toggle('narrow',W/H<2.1);
 stage.style.setProperty('--cover',Math.min(1,H/W*1.94)*W/1.94+'px');
 release();
 if(view){view.resize(W,H);if(state!=='home')view.draw(car,0)}
}
function steering(e){
 // El punto neutro sigue al pulgar tras alcanzar el tope, sin recorrido muerto al volver.
 const travel=scale*(59-prefs.sense*.35),pos=logX(e);
 origin=clamp(origin,pos-travel,pos+travel);
 const d=(pos-origin)/travel;
 axis=clamp(Math.sign(d)*Math.max(0,Math.abs(d)-.035)/.965,-1,1);
 paintStick(axis)
}
function take(el,start,move,stop){
 const sample=fn=>e=>{if(state==='run')advance(performance.now());fn(e)};
 el.addEventListener('pointerdown',sample(e=>{
  if(e.button!==0||start(e)===false)return;
  e.preventDefault();el.setPointerCapture(e.pointerId)
 }));
 el.addEventListener('pointermove',sample(move));
 for(let type of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(type,sample(stop))
}
take($('steer'),e=>{
 if(pad!==null||state!=='run')return false;
 pad=e.pointerId;
 const [left,size]=rect(document.querySelector('.base')),center=left+size*.5;
 origin=Math.abs(logX(e)-center)<size*.62&&Math.abs(logX(e)-center)>size*.15?center:logX(e);steering(e)
},e=>{if(e.pointerId===pad)steering(e)},e=>{if(e.pointerId===pad){pad=null;axis=0;paintStick(0)}});
take($('brake'),e=>{
 if(hand!==null||state!=='run')return false;
 hand=e.pointerId;brake(true)
},()=>{},e=>{if(e.pointerId===hand){hand=null;brake(keys.has('Space'))}});
function refresh(){
 $('record').textContent=pts(prefs.record)+' PTS';
 $('sound').querySelector('use').setAttribute('href',prefs.sound?'#audio':'#mute');
 $('sound').setAttribute('aria-label',prefs.sound?'Silenciar':'Activar sonido');
 sound.enable(prefs.sound);
 for(let id of ['sense','assist']){
  $(id).value=prefs[id];$(id+'V').textContent=prefs[id]+' %';
  $(id).parentNode.style.setProperty('--value',prefs[id]+'%')
 }
}
for(let id of ['sense','assist']){
 const input=$(id),slider=input.parentNode;let pointer;
 function slide(e){
  const [x,width]=rect(slider);
  prefs[id]=clamp(Math.round((logX(e)-x-scale*12.75)/(width-scale*25.5)*20)*5,0,100);refresh()
 }
 take(slider,e=>{pointer=e.pointerId;slide(e)},e=>{if(pointer===e.pointerId)slide(e)},e=>{if(pointer===e.pointerId){pointer=null;save()}});
 input.oninput=()=>{prefs[id]=Number(input.value);refresh();save()}
}
let lock=null;
async function wake(){
 if(!navigator.wakeLock||lock)return;
 try{
  let next=await navigator.wakeLock.request('screen');
  if(state!=='run'||lock){next.release().catch(()=>{});return}
  lock=next;next.onrelease=()=>{if(lock===next)lock=null}
 }catch{}
}
function change(page){
 release();state=page;
 $('home').hidden=!(page==='home'||(['settings','guide','loading'].includes(page)&&lastPage==='home'));
 $('overlay').hidden=page==='home'||page==='run';
 $('hud').hidden=page!=='run';
 $('actions').hidden=!['home','paused','result'].includes(page);
 $('close').hidden=page!=='settings'&&page!=='guide';
 for(const id of ['paused','result','settings','guide','loading'])$(id).hidden=page!==id;
 if(page==='paused')$('stats').textContent=pts(car.points)+' PTS  ·  Mejor derrape '+pts(car.best)+' PTS';
 if(page==='home')refresh();
 if(page==='run'){sound.init();clock=drawClock=performance.now();rest=0;wake()}
 sound.play(page==='run');
 if(page!=='run'&&lock){lock.release().catch(()=>{});lock=null}
 if(document.activeElement instanceof HTMLElement)document.activeElement.blur()
}
function build(){
 if(view)return;
 view=display(road);
 view.resize(W,H);
 view.draw(car,0)
}
function start(timed){
 sound.init();
 change('loading');
 requestAnimationFrame(()=>requestAnimationFrame(()=>{
  if(state!=='loading')return;
  build();car=new Car(timed);view.clear();gear=0;newsTime=0;
  $('news').textContent='';$('flash').style.opacity=0;
  view.draw(car,0);status();change('run')
 }))
}
function act(a){
 switch(a){
  case 'free':case 'timed':start(a==='timed');break;
  case 'restart':start(car.challenge);break;
  case 'pause':if(state==='run')change('paused');break;
  case 'continue':change('run');break;
  case 'menu':change('home');break;
  case 'settings':case 'guide':lastPage=state;change(a);break;
  case 'back':change(lastPage);break;
  case 'sound':prefs.sound=!prefs.sound;refresh();if(prefs.sound)sound.init();save();break;
  case 'defaults':Object.assign(prefs,defaults);refresh();save();break;
  case 'full':toggleFull();break
 }
}
async function toggleFull(){
 try{
  if(document.fullscreenElement){screen.orientation?.unlock?.();await document.exitFullscreen();return}
  await document.documentElement.requestFullscreen();
  try{await screen.orientation.lock('landscape')}catch{}
 }catch{$('fullBtn').hidden=true}
}
$('fullBtn').hidden=!document.fullscreenEnabled;
document.addEventListener('fullscreenchange',()=>{$('fullBtn').setAttribute('aria-label',document.fullscreenElement?'Salir de pantalla completa':'Pantalla completa');layout()});
document.querySelectorAll('button[data-act]').forEach(b=>b.onclick=()=>act(b.dataset.act));
function stop(){if(state==='run')change('paused');else release()}
window.addEventListener('blur',release);
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
window.addEventListener('pagehide',stop);
road.addEventListener('webglcontextlost',e=>{e.preventDefault();stop()});
window.addEventListener('resize',layout);
document.addEventListener('contextmenu',e=>e.preventDefault());
document.addEventListener('touchmove',e=>e.preventDefault(),{passive:false});
window.addEventListener('keydown',e=>{
 const k=e.code;
 if(k==='Escape'||k==='KeyP'){
  if(e.repeat)return;
  if(state==='run')act('pause');else if(state==='paused')act('continue');else if(['settings','guide'].includes(state))act('back');
  return
 }
 if(state!=='run'||!['KeyA','KeyD','ArrowLeft','ArrowRight','Space'].includes(k))return;
 e.preventDefault();advance(performance.now());keys.add(k);
 if(k==='Space')brake(true)
});
window.addEventListener('keyup',e=>{if(state==='run')advance(performance.now());keys.delete(e.code);if(e.code==='Space'&&hand===null)brake(false)});
const path=route.filter((_,i)=>!(i%8)).map(p=>Math.round(p.x)+' '+Math.round(p.z)).join('L');
$('path').setAttribute('d','M'+path+'Z');
function message(text,color='var(--ivory)'){
 $('news').textContent=text;$('news').style.color=color;newsTime=car.elapsed+1.15
}
function process(){
 for(const {name,value} of car.events){
  sound.event(name);
  if(name==='bank'){
   if(value>prefs.record){prefs.record=value;save();message('¡RÉCORD!  +'+pts(value),'#ffdf39')}
   else message('+'+pts(value)+' PTS')
  }
  if(name==='hit')message('¡ROCE!','#ffce94');
  if(name==='lap')message('VUELTA '+(value+1));
  if(name==='finish'){
   const beat=car.points>prefs.timed;
   if(beat){prefs.timed=car.points;save()}
   $('resultTitle').textContent=beat?'¡Nuevo récord!':'Reto completado';
   $('finalScore').textContent=pts(car.points)+' PTS';
   $('bestTime').textContent='Récord en 90 s  ·  '+pts(prefs.timed)+' PTS';
   $('bestRun').textContent='Mejor derrape  ·  '+pts(car.best)+' PTS';
   change('result')
  }
 }
 car.events.length=0
}
function write(id,text){const el=$(id);if(el.textContent!==text)el.textContent=text}
function status(){
 let c=car,remaining=Math.max(0,Math.ceil(90-c.elapsed));
 write('speed',String(Math.round(c.v*3.6)));
 const up=[10,18,26,34],low=[0,7,15,23];
 if(gear<3&&c.v>=up[gear])gear++;
 if(gear>0&&c.v<=low[gear])gear--;
 rotations=clamp((c.v-low[gear])/(up[gear]-low[gear])*.62+(gear?.38:.13)+Math.abs(c.slip)*.16,0,1);
 $('rpm').style.transform='scaleX('+rotations+')';
 write('lap',c.challenge?Math.floor(remaining/60)+':'+String(remaining%60).padStart(2,'0'):'VUELTA '+(c.lap+1));
 $('lap').style.color=c.challenge&&remaining<=10?'#ffcd21':'';
 $('dot').setAttribute('cx',c.frame.x);$('dot').setAttribute('cy',c.frame.z);
 write('score',pts(c.points));
 $('combo').hidden=c.combo<1;
 if(c.combo>=1){
  write('gain','+'+pts(c.combo));write('multi','×'+c.mult);
  $('fill').style.transform='scaleX('+clamp(c.saved/2.35,0,1)+')'
 }
 if(newsTime<=c.elapsed)write('news','');
 if(bright||c.kick>.01){bright=c.kick>.01;$('flash').style.opacity=bright?Math.min(.66,c.kick):0}
}
const dt=1/120;
// Dividir cada paso a la llegada de las pulsaciones conserva los toques entre fotogramas.
function advance(now){
 const time=Math.max(0,now-clock)*.001;clock=now;
 if(time>.85){rest=0;return}
 rest+=Math.min(.13,time);
 const input=Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft'));
 if(input||pad===null)paintStick(input);
 const steer=input||axis;
 while(rest>=dt&&!car.finished){
  car.step(dt,steer,pulling||pulse>0,prefs.assist/100);
  pulse-=dt;rest-=dt
 }
}
function frame(){
 requestAnimationFrame(frame);
 if(state!=='run')return;
 const now=performance.now(),time=Math.max(0,(now-drawClock)*.001);drawClock=now;
 advance(now);
 view.tune(time);view.draw(car,Math.min(time,.13));process();status();sound.tick(car,rotations);
}
refresh();layout();change('home');requestAnimationFrame(frame);
setTimeout(()=>{if(state==='home')build()},650);
