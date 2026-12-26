import {Sala,token,enlace} from './red.js';
import {garage,circuits} from './catalogo.js';

export function multijugador({prefs,change,selectMode,prepare,run,initSound,timeText}){
 const $=id=>document.getElementById(id);
 let room=null,code='',preparing=false;
 const set=(id,text)=>{if($(id).textContent!==text)$(id).textContent=text};
 const show=(id,on)=>$(id).hidden=!on;
 const img=(id,n)=>{const src='coche'+n+'.webp';if($(id).getAttribute('src')!==src)$(id).src=src};
 function lobby(r){
  const me=room.slot,other=room.peer,solo=r.car1===null;
  const mine=!!(r.ready&room.seat),theirs=!!(r.ready&(1<<other));
  $('lobby').style.setProperty('--coverPic','url(mapa'+r.track+'.webp)');
  set('raceTrack',circuits[r.track].name);
  $('otherSide').classList.toggle('waiting',solo);
  img('localPic',r['car'+me]);img('otherPic',r['car'+other]??0);
  set('localName',garage[r['car'+me]].name);
  set('otherName',solo?'Buscando piloto':garage[r['car'+other]].name);
  set('localState',mine?'Listo':'En sala');
  set('otherState',solo?'Sin conectar':theirs?'Listo':'En sala');
  set('roomNote',solo?'Envía el enlace a un amigo. La sala dura 20 min.':mine?'Esperando a que tu rival esté listo…':theirs?'Tu rival está listo. ¡Cuando quieras!':'La cuenta atrás empieza cuando los dos estéis listos.');
  show('inviteBtns',solo);
  if(!solo)show('roomURL',false);
  show('readyBtn',!solo);
  $('readyBtn').disabled=mine||preparing;
  $('readyBtn').querySelector('strong').textContent=mine?'Listo':preparing?'Preparando…':'Estoy listo';
  if($('lobby').hidden)change('lobby')
 }
 function result(r){
  const c=room.sim.car,win=r.winner===room.slot,tie=r.winner===2;
  const gap=Math.round(Math.abs(c.s-c.rival.s));
  set('resultTitle',circuits[r.track].name+'  ·  '+timeText(c.elapsed));
  set('finalScore',tie?'¡Empate!':win?'¡Victoria!':'Gana tu rival');
  set('bestTime',tie?'Los dos a la vez':(gap||'Menos de 1')+' m de diferencia');
  set('bestRun','Tú '+room.record[room.slot]+'  –  '+room.record[room.peer]+' Rival');
  show('switchCar',false);$('repeat').disabled=false;
  $('repeat').querySelector('strong').textContent='Revancha';
  change('result')
 }
 function notify(event,r){
  if(event==='lobby')lobby(r);
  if(event==='grid'){preparing=false;run(room.sim.car)}
  if(event==='result')result(r);
  if(event==='again'&&(r.again&room.seat)===0)set('bestTime','Tu rival quiere la revancha');
  if(event==='departed'||(event==='error'&&room.done)){
   set('bestTime','Tu rival ha salido de la sala');
   $('repeat').disabled=true;$('repeat').querySelector('strong').textContent='Sala cerrada'
  }else if(event==='error')problem(r)
 }
 function problem(text){
  set('reason',text);change('problem')
 }
 function reset(){
  room?.close();room=null;code='';preparing=false;
  if(location.hash.startsWith('#sala='))history.replaceState(null,'',location.pathname);
  $('openGame').href='https://deriva-costa-brava.iznnull.chatgpt.site/';
  show('roomURL',false);set('linkLabel','Copiar enlace');
  $('repeat').disabled=false;$('repeat').querySelector('strong').textContent='Otra partida';
  show('switchCar',true)
 }
 async function enter(action){
  const current=room;
  change('loading');
  try{
   await current.open(action,prefs);
   if(current!==room)return;
   history.replaceState({id:current.id,slot:current.slot,key:current.key},'','#sala='+current.id)
  }catch(e){if(current===room)problem(e.fatal?e.message:'No se pudo conectar. Comprueba tu conexión e inténtalo otra vez.')}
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
  if(!/^[a-f0-9]{32}$/.test(hash)){problem('El enlace de invitación está incompleto.');return true}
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
  }catch(e){if(current===room)problem(e.fatal?e.message:'No se pudo abrir la invitación. Vuelve a abrir el enlace.')}
  return true
 }
 async function share(native){
  const url=enlace(code);
  if(native&&navigator.share){
   try{await navigator.share({title:'Deriva · 1 contra 1',text:'¿Echamos una carrera en '+circuits[prefs.track].name+'?',url});return}
   catch(e){if(e.name==='AbortError')return}
  }
  try{
   await navigator.clipboard.writeText(url);
   set('linkLabel','¡Copiado!');
   setTimeout(()=>set('linkLabel','Copiar enlace'),2600)
  }catch{
   const input=$('roomURL');input.value=url;input.hidden=false;input.focus();input.select()
  }
 }
 function ready(){
  if(!room||preparing)return;
  initSound();preparing=true;lobby(room.data);
  const local=room;
  requestAnimationFrame(()=>requestAnimationFrame(()=>{
   if(local!==room||local.closed)return;
   const r=room.data;
   prepare(r['car'+room.slot],r['car'+room.peer],room.slot);
   room.queue('ready')
  }))
 }
 function rematch(){
  if(!room?.done||room.closed)return;
  $('repeat').disabled=true;$('repeat').querySelector('strong').textContent='Esperando rival…';
  room.queue('again')
 }
 return {get room(){return room},open,invite,share,ready,rematch,reset}
}
