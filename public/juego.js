import {calendario} from './calendario.js';
import {started,opened,count} from './actividad.js';
import {fromLink,dailyLabel,eventScreen} from './retos.js?v=16';
import {showDaily,hideDaily,refreshDaily} from './diario.js?v=16';
import {tr,en,pts,setupLanguage} from './idioma.js?v=16';
import {campaign,stages} from './historia.js?v=16';
import {Vuelta} from './vuelta.js?v=11';
import {arcade} from './arcade.js?v=16';
import {multijugador} from './sala.js?v=16';
import {Duelo} from './duelo.js?v=16';
import {selector} from './garaje.js?v=16';
import {garage,circuits} from './catalogo.js?v=10';
import {Car,selectTrack,clamp,L} from './fisica.js?v=10';
import {display} from './vista.js?v=10';
import {sonido} from './audio.js?v=11';
const $=id=>document.getElementById(id),stage=$('stage'),road=$('road'),sound=sonido();
setupLanguage(refreshLanguage);
const defaults={sense:80,assist:60},prefs={...defaults,sound:true,record:0,wins:0,losses:0,vehicle:0,track:0,laps:[],scores:[]};
try{
 const old=JSON.parse(localStorage.getItem('deriva-costa:1')||'{}');
 prefs.tabernasOriginal=old.tabernasOriginal??(old.tabernasLayout!==2?old.laps?.[1]:null);
 for(const key of Object.keys(prefs))if(typeof old[key]===typeof prefs[key])prefs[key]=old[key];
 prefs.laps=circuits.map((_,i)=>{
  // Los tiempos del antiguo circuito de Tabernas no son comparables.
  if(i===1&&old.tabernasLayout!==2)return 0;
  const t=old.laps?.[i]??(i===0?old.lapTime:0);
  return Number.isFinite(t)&&t>0?t:0
 });
 if(!Number.isInteger(prefs.vehicle)||!garage[prefs.vehicle])prefs.vehicle=0;
 if(!Number.isInteger(prefs.track)||!circuits[prefs.track])prefs.track=0
}catch{}
prefs.tabernasLayout=2;
prefs.scores=circuits.map((_,i)=>Number.isSafeInteger(prefs.scores?.[i])?prefs.scores[i]:0);
const board=arcade({prefs,save,pts,change,sound});
const story=campaign();
const picker=selector(prefs,save,timeText,story);
let challenge=null;
let raceMode='duel',exitUntil=0;
const online=()=>raceMode==='online'||raceMode==='guest';
const multi=multijugador({prefs,change,selectMode:mode=>raceMode=mode,prepare,run:c=>launch(c,true),initSound:()=>sound.init(),timeText});
function save(){try{localStorage.setItem('deriva-costa:1',JSON.stringify(prefs))}catch{}}
let state='home',lastPage='home',view,car=new Car(),W,H,portrait,scale,axis=0,pulling=false,pulse=0,pad=null,hand=null,origin=0,newsTime=0,clock=0,rest=0,drawClock=0;
let gear=0,rotations=0,bright=false;
const keys=new Set();
function logX(e){return portrait?e.clientY:e.clientX}
function rect(el){
 const r=el.getBoundingClientRect();
 return portrait?[r.top,r.height]:[r.left,r.width]
}
let previousStick;
function paintStick(v){
 if(v===previousStick)return;previousStick=v;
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
 if(view){view.resize(W,H);if(state==='run')view.draw(car,0)}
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
 dailyLabel();
 $('record').textContent=pts(prefs.record)+' PTS';
 $('sound').querySelector('use').setAttribute('href',prefs.sound?'#audio':'#mute');
 $('sound').setAttribute('aria-label',prefs.sound?tr('Silenciar'):tr('Activar sonido'));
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
 const behind=['settings','guide','expand'].includes(page)?lastPage:page;
 $('home').hidden=behind!=='home';
 $('garage').hidden=behind!=='garage';
 if(page==='garage'){
  clearChallenge();picker.show(raceMode)
 }
 const daily=page==='challenge'&&!!challenge?.day;
 $('daily').hidden=!daily;
 $('challenge').hidden=page!=='challenge'||daily;
 if(daily)showDaily(challenge);
 else{
  hideDaily();
  if(page==='challenge')eventScreen(challenge)
 }
 $('lobby').hidden=page!=='lobby';
 $('honor').hidden=page!=='honor';
 $('overlay').hidden=['home','garage','run','lobby','honor'].includes(page);
 $('hud').hidden=page!=='run';
 $('actions').hidden=!['home','paused','result','garage','lobby','challenge'].includes(page)||(online()&&page==='result');
 document.querySelector('[data-act=settings]').hidden=page==='lobby';
 $('close').hidden=!['settings','guide','expand'].includes(page);
 for(const id of ['paused','result','problem','settings','guide','expand','loading'])$(id).hidden=page!==id;
 if(page==='paused')$('stats').textContent=car.rival?tr('HISTORIA · ')+circuits[car.stage].name+' · '+timeText(car.elapsed)+'  ·  '+distance(car):pts(car.points)+tr(' PTS  ·  Mejor derrape ')+pts(car.best)+' PTS';
 if(page==='result')$('result').classList.toggle('storyFinal',!online()&&car.id===garage.length-1&&car.stage===stages.length-1&&car.winner==='player');
 if(page==='home')refresh();
 if(page==='run'){sound.init();clock=drawClock=performance.now();rest=0;wake()}
 sound.play(page==='run');
 if(page!=='run'&&lock){lock.release().catch(()=>{});lock=null}
 if(document.activeElement instanceof HTMLElement)document.activeElement.blur()
}
function build(){
 if(view)return;
 view=display(road);
 view.resize(W,H)
}
function prepare(mine,theirs,slot){
 selectTrack(prefs.track);picker.setMap();build();
 const grid=new Car(mine);grid.rival=new Car(theirs);
 grid.grid=slot?-1:1;grid.offset=-2.15*grid.grid;grid.rival.offset=-grid.offset;
 view.clear();view.draw(grid,0)
}
function setGoal(car,network){
 $('tag').textContent=network?'RIVAL':car.opponent?.driver.toUpperCase()||'';
 $('raceGoal').textContent=car.opponent?tr(car.opponent.level).toUpperCase()+tr(' · VENCE A ')+car.opponent.driver.toUpperCase():tr('1 VUELTA · GANA EL PRIMERO')
}
function refreshLanguage(){
 refresh();
 picker.translate();
 fullChange();
 if(state==='challenge'&&challenge?.day)showDaily(challenge);
 if(state==='settings'&&(lastPage==='paused'||lastPage==='result')){
  picker.setMap(car.opponent?car.stage:challenge?.track??prefs.track);
  setGoal(car,false);
  if(lastPage==='result')renderPodium()
 }
}
function launch(c,network){
 car=c;exitUntil=0;
 started(network?'online':car.rival?'historia':challenge?.day?'diario':challenge?'reto':'derrape');
 // La red sigue tomando muestras aunque el navegador retrase el renderizado.
 if(network)multi.room.beforeSend=now=>{
  if(state!=='run'||car!==c)return;
  advance(now);
  if(now-drawClock>200)multi.room.draw(now)
 };
 setGoal(car,network);
 $('pauseBtn').querySelector('use').setAttribute('href',network?'#cross':'#pause');
 $('pauseBtn').setAttribute('aria-label',network?tr('Salir de la carrera'):tr('Pausa'));
 $('netNotice').hidden=true;
 $('netType').hidden=!network;
 $('hud').classList.toggle('duel',!!car.rival);
 $('raceInfo').hidden=!car.rival;
 $('scoreBox').hidden=!!car.rival;
 $('botDot').style.display=car.rival?'':'none';
 $('tag').hidden=true;
 view.clear();gear=0;newsTime=0;
 $('news').textContent='';$('flash').style.opacity=0;
 if(!car.rival)message(tr('VUELTA LANZADA · ¡A POR EL RÉCORD!'));
 view.draw(car,0);status();change('run')
}
function clearChallenge(){
 if(challenge)$('openGame').href='https://deriva-costa-brava.iznnull.chatgpt.site/';
 challenge=null;
 if(location.search.includes('reto=')&&!location.hash.startsWith('#sala='))history.replaceState(null,'',location.pathname)
}
function challengePage(e){
 challenge=e;raceMode='free';change('challenge')
}
function start(){
 if(challenge?.day&&challenge.day!==calendario().day){challengePage(calendario());return}
 sound.init();
 change('loading');
 requestAnimationFrame(()=>requestAnimationFrame(()=>{
  if(state!=='loading')return;
  const track=raceMode==='duel'?story.track:challenge?.track??prefs.track;
  if(raceMode==='duel'&&!story.unlocked(track)){change('garage');return}
  selectTrack(track);
  picker.setMap(track);
  car=raceMode==='duel'?new Duelo(story.vehicle):new Vuelta(challenge?.car??prefs.vehicle);
  build();
  launch(car,false)
 }))
}
function act(a){
 switch(a){
  case 'duel':case 'free':case 'online':
   raceMode=a;
   if(a==='duel')story.resume();
   change('garage');break;
  case 'daily':challengePage(calendario());break;
  case 'accept':start();break;
  case 'board':board.open();break;
  case 'garage':change('garage');break;
  case 'go':if(online())multi.open(raceMode==='online');else start();break;
  case 'share':case 'copyRoom':multi.share(a==='share');break;
  case 'ready':multi.ready();break;
  case 'toRoom':multi.back();break;
  case 'restart':
   if(online()){multi.rematch();break}
   if(state==='result'&&raceMode==='duel'&&car.winner==='player')story.next();
   start();break;
  case 'pause':
   if(state!=='run')break;
   if(!online())change('paused');
   else if(performance.now()<exitUntil)act('menu');
   else exitUntil=performance.now()+2400;
   break;
  case 'continue':change('run');break;
  case 'menu':clearChallenge();multi.reset();raceMode='duel';change('home');break;
  case 'settings':case 'guide':lastPage=state;change(a);break;
  case 'back':change(lastPage);break;
  case 'sound':prefs.sound=!prefs.sound;refresh();if(prefs.sound)sound.init();save();break;
  case 'defaults':Object.assign(prefs,defaults);refresh();save();break;
  case 'full':toggleFull();break;
  case 'copy':copyLink();break
 }
}
function fullscreenElement(){
 return document.fullscreenElement||document.webkitFullscreenElement
}
function fullChange(){
 const active=!!fullscreenElement();
 const name=active?tr('Salir de pantalla completa'):tr('Pantalla completa');
 for(const id of ['fullBtn','raceFull']){
  $(id).setAttribute('aria-label',name);
  $(id).querySelector('use').setAttribute('href',active?'#reduce':'#full')
 }
 write('fullText',active?tr('Reducir pantalla'):name);
 if(!active){try{screen.orientation?.unlock?.()}catch{}}
 layout()
}
function offerBrowser(){
 if(online()&&(state==='run'||state==='lobby')){
  if(state==='run')message(tr('Amplía desde el navegador'));
  else write('roomNote',tr('Esta vista no permite ampliar. Puedes seguir jugando aquí.'));
  return
 }
 if(state==='run')change('paused');
 lastPage=state;
 if(challenge)$('openGame').href=location.href;
 $('gameURL').hidden=true;write('copy',tr('Copiar enlace'));change('expand')
}
async function copyLink(){
 const url=$('openGame').href;
 try{await navigator.clipboard.writeText(url);write('copy',tr('¡Copiado!'))}
 catch{
  const field=$('gameURL');field.value=url;field.hidden=false;field.focus();field.select()
 }
}
async function toggleFull(){
 const root=document.documentElement;
 if(fullscreenElement()){
  const exit=document.exitFullscreen||document.webkitExitFullscreen;
  try{await exit.call(document)}catch{}
  return
 }
 const request=root.requestFullscreen||root.webkitRequestFullscreen;
 if(!request)return offerBrowser();
 try{
  await request.call(root,{navigationUI:'hide'});
  try{await screen.orientation?.lock?.('landscape')}catch{}
 }catch{if(!fullscreenElement())offerBrowser()}
}
for(const type of ['fullscreenchange','webkitfullscreenchange'])document.addEventListener(type,fullChange);
document.querySelectorAll('button[data-act]').forEach(b=>b.onclick=()=>act(b.dataset.act));
function stop(){if(state==='run'&&!online())change('paused');else release()}
window.addEventListener('blur',release);
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
window.addEventListener('pagehide',stop);
road.addEventListener('webglcontextlost',e=>{e.preventDefault();stop()});
window.addEventListener('resize',layout);
document.addEventListener('contextmenu',e=>e.preventDefault());
document.addEventListener('touchmove',e=>e.preventDefault(),{passive:false});
window.addEventListener('keydown',e=>{
 const k=e.code;
 if(state==='honor'){
  if(k==='Escape'&&!e.repeat){if(!board.back())act('garage')}
  else board.key(e);
  return
 }
 if(k==='Escape'||k==='KeyP'){
  if(e.repeat)return;
  if(['garage','lobby','problem','challenge'].includes(state)&&k==='Escape')act('menu');else if(state==='run')act('pause');else if(state==='paused')act('continue');else if(['settings','guide','expand'].includes(state))act('back');
  return
 }
 if(state!=='run'||!['KeyA','KeyD','ArrowLeft','ArrowRight','Space'].includes(k))return;
 e.preventDefault();advance(performance.now());keys.add(k);
 if(k==='Space')brake(true)
});
window.addEventListener('keyup',e=>{if(state==='run')advance(performance.now());keys.delete(e.code);if(e.code==='Space'&&hand===null)brake(false)});
function message(text,color='var(--ivory)'){
 $('news').textContent=text;$('news').style.color=color;newsTime=car.elapsed+1.15
}
function timeText(seconds){
 const t=Math.round(seconds*100);
 return Math.floor(t/6000)+':'+String(Math.floor(t/100)%60).padStart(2,'0')+(en?'.':',')+String(t%100).padStart(2,'0')
}
function distance(c){
 const lead=c.s-c.rival.s;
 return Math.abs(lead)<.5?tr('EN PARALELO'):Math.round(Math.abs(lead))+' m '+(lead>0?tr('DE VENTAJA'):tr('POR DETRÁS'))
}
let lastResult;
function podium(){
 const i=car.stage,won=car.winner==='player',draw=car.winner==='draw';
 if(won)prefs.wins++;else if(!draw)prefs.losses++;
 const complete=car.s>=L&&car.winner!=='ai';
 const best=complete&&(!prefs.laps[i]||car.elapsed<prefs.laps[i]);
 if(best)prefs.laps[i]=car.elapsed;
 const advanced=story.finish(car.id,i,car.winner);
 lastResult={i,won,draw,advanced,best};
 save();
 renderPodium();
 change('result');
 if(advanced)sound.event('signed')
}
function renderPodium(){
 const {i,won,draw,advanced,best}=lastResult;
 const next=won&&circuits[i+1],newCar=won&&!next&&garage[car.id+1],final=won&&!next&&!newCar;
 write('resultTitle',circuits[i].name+' · '+tr(stages[i].level)+' · '+timeText(car.elapsed));
 write('finalScore',final?tr('¡Historia completada!'):won?tr('¡Victoria!'):draw?tr('¡Empate!'):en?stages[i].driver+' wins':'Gana '+stages[i].driver);
 const gap=Math.abs(car.s-car.rival.s);
 const margin=gap<1?tr('Menos de 1 m de diferencia'):Math.round(gap)+tr(' m de diferencia');
 write('bestTime',draw?tr('Los dos a la vez'):margin+(best?tr(' · ¡Tu mejor vuelta!'):''));
 write('bestRun',newCar?((advanced?(en?'Car unlocked':'Coche desbloqueado'):(en?'Next car':'Siguiente coche'))+' · '+newCar.name+' · '+circuits[0].name):
  advanced&&next?tr('Etapa desbloqueada · ')+next.name+' · '+tr(stages[i+1].level):
  final?(en?'You won all '+story.total+' stages.':'Has ganado las '+story.total+' etapas.'):story.wins+' / '+story.total+tr(' etapas superadas')+(prefs.laps[i]?tr(' · Récord ')+timeText(prefs.laps[i]):''));
 $('repeat').querySelector('strong').textContent=newCar?(en?'Drive ':'Pilotar ')+newCar.name:next?tr('Ir a ')+next.name:final?tr('Repetir final'):tr('Reintentar');
}
function process(){
 for(const {name,value} of car.events){
  sound.event(name,value);
  if(name==='goal'){count('metas');podium();continue}
  if(name==='boost')message(tr('¡TURBO!'),'#55efff');
  if(name==='bank'){
   if(value>prefs.record){prefs.record=value;save();if(!car.rival)message(tr('¡MEJOR DERRAPE!  +')+pts(value),'#ffdf39')}
   else if(!car.rival)message('+'+pts(value)+' PTS')
  }
  if(name==='hit')message(value>.45?tr('¡IMPACTO!'):tr('¡ROCE!'),'#ffce94');
  if(name==='contact')message(value>.45?tr('¡CHOQUE!'):tr('¡CONTACTO!'),'#ffbc80');
  if(name==='rear')message(tr('¡GOLPE POR DETRÁS!'),'#ffbc80');
  if(name==='finish'){count('metas');board.open(car,challenge)}
 }
 car.events.length=0
}
function write(id,text){const el=$(id);if(el.textContent!==text)el.textContent=text}
function status(){
 const c=car,revSpeed=43*c.v/c.spec.max;
 write('speed',String(Math.round(c.v*3.6)));
 const badge=$('draft'),active=c.draft>.00001;
 if(badge.hidden===active){
  badge.hidden=!active;badge.parentElement.classList.toggle('drafting',active)
 }
 if(active)badge.style.setProperty('--charge',c.draft.toFixed(2));
 const up=[11,20,28,36,43],low=[0,8,17,25,33];
 if(gear<4&&revSpeed>=up[gear])gear++;
 if(gear>0&&revSpeed<=low[gear])gear--;
 rotations=clamp((revSpeed-low[gear])/(up[gear]-low[gear])*.62+(gear?.38:.13)+Math.abs(c.slip)*.16,0,1);
 $('rpm').style.transform='scaleX('+rotations+')';
 $('start').hidden=!c.rival||c.elapsed>.64;
 if(c.rival){
  const ai=c.rival;
  write('lights',c.count>0?String(Math.ceil(c.count/.75)):tr('¡YA!'));
  write('order',c.count>0?(online()?'ONLINE':tr('ETAPA ')+(story.index(c.id,c.stage)+1)+' / '+story.total):c.s>=ai.s?tr('1.º / 2'):tr('2.º / 2'));
  write('lead',c.count>0?'':distance(c));
  $('order').style.color=c.s>=ai.s?'var(--gold)':'#61efff';
  $('botDot').setAttribute('cx',ai.frame.x);$('botDot').setAttribute('cy',ai.frame.z);
  write('lap',Math.max(0,Math.ceil(L-c.s))+' m');
 }else write('lap',Math.max(0,Math.ceil(L-c.s))+(challenge?.goal?' m · '+pts(challenge.goal)+' PTS':tr(' m · META')));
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
 const input=Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft'));
 if(input||pad===null)paintStick(input);
 const steer=input||axis;
 if(online()){
  pulse-=multi.room.sample(now,steer,pulling||pulse>0);
  return
 }
 if(time>.85){rest=0;return}
 rest+=Math.min(.13,time);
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
 if(online()){
  const notice=multi.room.draw(now);
  write('netType',multi.room.direct?.connected?tr('Directa'):tr('Servidor'));
  if(state!=='run')return;
  const text=now<exitUntil?tr('Pulsa otra vez para salir'):tr(notice);
  $('netNotice').hidden=!text;write('netNotice',text)
 }
 view.tune(time);
 const label=view.draw(car,Math.min(time,.13));
 $('tag').hidden=!label;
 if(label){$('tag').style.left=label.x+'%';$('tag').style.top=label.y+'%'}
 process();status();sound.tick(car,rotations);
}
refresh();layout();change('home');requestAnimationFrame(frame);

const initial=location.hash.startsWith('#sala=')?null:fromLink();
opened(initial);
if(initial)challengePage(initial);
else multi.invite();
function updateEvent(){
 if(state==='home')dailyLabel();
 if(state==='challenge'&&challenge?.day){
  const today=calendario();
  if(challenge.day!==today.day)challengePage(today);
  else if(!document.hidden)refreshDaily()
 }
}
setInterval(updateEvent,30000);
window.addEventListener('focus',updateEvent);
window.addEventListener('hashchange',()=>{
 if(location.hash.startsWith('#sala='))multi.invite();
 else if(online())act('menu')
});
