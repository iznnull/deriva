import {count} from './actividad.js';
import {tr,en} from './idioma.js?v=16';
import {stats} from './garaje.js?v=16';
import {Sala,token,enlace} from './red.js?v=10';
import {garage,circuits} from './catalogo.js?v=10';

export function multijugador({prefs,change,selectMode,prepare,run,initSound,timeText}){
 const $=id=>document.getElementById(id);
 let room=null,code='',preparing=false,drawing=false;
 const set=(id,text)=>{if($(id).textContent!==text)$(id).textContent=text};
 const show=(id,on)=>$(id).hidden=!on;
 const img=(id,n)=>{const src='coche'+n+'.webp';if($(id).getAttribute('src')!==src)$(id).src=src};
 function showStats(id,index){
  const el=$(id);
  const key=document.documentElement.lang+':'+index;
  if(el.dataset.car===key)return;
  el.dataset.car=key;
  el.innerHTML=index===null?'':stats(garage[index])
 }
 let approvedTrack=null,changedTrack=false;
 const cycles=Array.from(document.querySelectorAll('[data-pick]'));
 for(const button of cycles)button.onclick=()=>{
  if(!room||!room.data||preparing)return;
  const key=button.dataset.pick,n=key==='track'?circuits.length:garage.length;
  const old=key==='track'?prefs.track:prefs.vehicle;
  changedTrack=false;room.pick(key,(old+Number(button.dataset.step)+n)%n)
 };
 function lobby(r){
  const me=room.slot,other=room.peer,solo=r.car1===null;
  const mine=!!(r.ready&room.seat),theirs=!!(r.ready&(1<<other));
  const pending=room.action?.op==='pick'?room.action.extra:null;
  if(approvedTrack!==null&&!mine&&r.track!==approvedTrack){
   changedTrack=true;approvedTrack=null
  }
  if(mine)approvedTrack=r.track;
  if(!room.action&&!drawing)preparing=false;
  const track=pending?.track??r.track,car=pending?.car??r['car'+me];
  if(prefs.track!==track||$('raceTrack').textContent!==circuits[track].name){
   $('lobby').style.setProperty('--coverPic','url(mapa'+track+'.webp)');
   set('raceTrack',circuits[track].name)
  }
  prefs.track=track;prefs.vehicle=car;
  for(const button of cycles)button.disabled=mine||preparing;
  $('otherSide').classList.toggle('waiting',solo);
  img('localPic',car);img('otherPic',r['car'+other]??0);
  set('localName',garage[car].name);
  set('otherName',solo?tr('Esperando rival'):garage[r['car'+other]].name);
  showStats('localStats',car);showStats('otherStats',solo?null:r['car'+other]);
  set('localState',mine?tr('Estoy listo'):pending?tr('Cambiando…'):tr('En sala'));
  set('otherState',solo?tr('Sin conectar'):theirs?tr('Estoy listo'):tr('En sala'));
  const message=solo?tr('Comparte el enlace para invitar al segundo piloto.'):mine?tr('Esperando a que tu rival esté listo…'):changedTrack?tr('Ha cambiado el circuito. Confirma la nueva pista.'):theirs?tr('Tu rival está listo. Cambiar de pista requiere volver a confirmar.'):tr('Elige coche y circuito. La salida requiere dos pilotos listos.');
  set('roomNote',message);
  show('inviteBtns',solo);
  if(!solo)show('roomURL',false);
  show('directOption',!solo&&typeof RTCPeerConnection==='function');
  if(mine)$('useDirect').checked=!!(r.direct&room.seat);
  $('useDirect').disabled=mine||preparing;
  show('readyBtn',!solo);
  $('readyBtn').disabled=!!pending||preparing;
  $('readyBtn').classList.toggle('cancel',mine);
  $('readyBtn').querySelector('strong').textContent=preparing?tr('Preparando…'):mine?tr('Cancelar listo'):tr('Estoy listo');
  if($('lobby').hidden)change('lobby')
 }
 function result(r){
  const c=room.sim.car,win=r.winner===room.slot,tie=r.winner===2;
  const gap=Math.round(Math.abs(c.s-c.rival.s));
  set('resultTitle',circuits[r.track].name+'  ·  '+timeText(c.elapsed));
  set('finalScore',tie?tr('¡Empate!'):win?tr('¡Victoria!'):tr('Gana tu rival'));
  set('bestTime',tie?tr('Los dos a la vez'):(gap||tr('Menos de 1'))+tr(' m de diferencia'));
  set('bestRun',tr('Tú ')+room.record[room.slot]+'  –  '+room.record[room.peer]+tr(' Rival'));
  show('toRoom',true);$('toRoom').disabled=false;
  show('switchCar',false);$('repeat').disabled=false;
  $('repeat').querySelector('strong').textContent=tr('Revancha');
  change('result')
 }
 function notify(event,r){
  if(event==='lobby')lobby(r);
  if(event==='grid'){
   preparing=false;approvedTrack=null;changedTrack=false;
   prefs.track=r.track;prefs.vehicle=r['car'+room.slot];
   run(room.sim.car)
  }
  if(event==='result'){count('metas');result(r)}
  if(event==='again'){
   if(r.again&4)set('bestTime',tr('Volviendo a la sala…'));
   else if(!(r.again&room.seat))set('bestTime',tr('Tu rival quiere la revancha'))
  }
  if(event==='departed'||(event==='error'&&room.done)){
   set('bestTime',tr('Tu rival ha salido de la sala'));
   show('toRoom',false);$('repeat').disabled=true;$('repeat').querySelector('strong').textContent=tr('Sala cerrada')
  }else if(event==='error')problem(r)
 }
 function problem(text){
  set('reason',tr(text));change('problem')
 }
 function reset(){
  room?.close();room=null;code='';preparing=drawing=changedTrack=false;approvedTrack=null;
  $('useDirect').checked=false;show('toRoom',false);
  if(location.hash.startsWith('#sala='))history.replaceState(null,'',location.pathname);
  $('openGame').href='https://deriva-costa-brava.iznnull.chatgpt.site/';
  show('roomURL',false);set('linkLabel',tr('Copiar enlace'));
  $('repeat').disabled=false;$('repeat').querySelector('strong').textContent=tr('Otra partida');
  show('switchCar',true)
 }
 async function enter(action){
  const current=room;
  change('loading');
  try{
   await current.open(action,prefs);
   if(current!==room)return;
   if(action==='join')count('recibidas');
   history.replaceState({id:current.id,slot:current.slot,key:current.key},'','#sala='+current.id)
  }catch(e){if(current===room)problem(e.fatal?e.message:tr('No se pudo conectar. Comprueba tu conexión e inténtalo otra vez.'))}
 }
 function open(host){
  initSound();
  if(host){code=token();room=new Sala(code,0,notify)}
  enter(host?'create':'join')
 }
 async function invite(){
  if(!location.hash.startsWith('#sala='))return false;
  const hash=location.hash.slice(6);
  if(room&&room.id!==hash){room.close();room=null;preparing=false}
  if(!/^[a-f0-9]{32}$/.test(hash)){problem(tr('El enlace de invitación está incompleto.'));return true}
  code=hash;
  const old=history.state;
  if(old?.id===code&&old.key){
   room=new Sala(code,old.slot,notify,old.key);
   selectMode(old.slot?'guest':'online');
   await enter('sync');
   if(room?.data){prefs.track=room.data.track;prefs.vehicle=room.data['car'+room.slot]}
   return true
  }
  const current=room=new Sala(code,1,notify);
  change('loading');
  try{
   const r=await current.send('inspect');
   if(current!==room)return true;
   prefs.track=r.track;selectMode('guest');$('openGame').href=enlace(code);change('garage')
  }catch(e){if(current===room)problem(e.fatal?e.message:tr('No se pudo abrir la invitación. Vuelve a abrir el enlace.'))}
  return true
 }
 async function share(native){
  const url=enlace(code);
  if(native&&navigator.share){
   try{await navigator.share({title:tr('Deriva · 1 contra 1'),text:en?'Race me at '+circuits[prefs.track].name+'!':'¿Echamos una carrera en '+circuits[prefs.track].name+'?',url});count('invitaciones');return}
   catch(e){if(e.name==='AbortError')return}
  }
  try{
   await navigator.clipboard.writeText(url);count('invitaciones');
   set('linkLabel',tr('¡Copiado!'));
   setTimeout(()=>set('linkLabel',tr('Copiar enlace')),2600)
  }catch{
   const input=$('roomURL');input.value=url;input.hidden=false;input.focus();input.select()
  }
 }
 function ready(){
  if(!room||preparing||room.action||room.running)return;
  if(room.data.ready&room.seat){
   approvedTrack=null;room.queue('unready');preparing=true;lobby(room.data);return
  }
  initSound();drawing=preparing=true;changedTrack=false;lobby(room.data);
  approvedTrack=room.data.track;
  const local=room;
  requestAnimationFrame(()=>requestAnimationFrame(()=>{
   if(local!==room||local.closed)return;
   const r=room.data;drawing=false;
   if(approvedTrack!==r.track){preparing=false;lobby(r);return}
   prepare(r['car'+room.slot],r['car'+room.peer],room.slot);
   room.queue('ready',{track:r.track,car:r['car'+room.slot],direct:$('useDirect').checked&&typeof RTCPeerConnection==='function'})
  }))
 }
 function rematch(){
  if(!room?.done||room.closed)return;
  $('repeat').disabled=true;$('repeat').querySelector('strong').textContent=tr('Esperando rival…');
  room.queue('again')
 }
 function back(){
  if(!room?.done||room.closed)return;
  $('repeat').disabled=true;$('toRoom').disabled=true;
  set('bestTime',tr('Volviendo a la sala…'));
  room.queue('back')
 }
 return {get room(){return room},open,invite,share,ready,rematch,back,reset}
}
