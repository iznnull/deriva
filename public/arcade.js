import {sharing} from './retos.js?v=16';
import {tr,place,en} from './idioma.js?v=16';
import {garage,circuits} from './catalogo.js?v=10';

const $=id=>document.getElementById(id);
const alphabet='ABCDEFGHIJKLMNÑOPQRSTUVWXYZ0123456789';
export function position(rows,points){
 if(points<=0)return 0;
 const place=rows.filter(row=>row.points>=points).length+1;
 return place<=10?place:0
}

export function arcade({prefs,save,pts,change,sound}){
 let current,active,letters;
 const slots=Array.from({length:3},(_,i)=>{
  const b=document.createElement('button');
  b.onclick=()=>{active=i;paint()};
  $('slots').append(b);
  return b
 });
 const valid=()=>/^[A-ZÑ0-9]{3}$/.test(letters.join(''));
 function paint(){
  slots.forEach((b,i)=>{
   b.classList.toggle('selected',i===active);
   b.textContent=letters[i]||'–';
   b.setAttribute('aria-label',tr('Inicial ')+(i+1)+', '+(letters[i]||tr('vacía')));
   b.setAttribute('aria-pressed',String(i===active))
  });
  $('review').disabled=!valid();
  $('nameHint').textContent=valid()?tr('Toca una letra para cambiarla'):tr('Elige tres letras o números')
 }
 function enter(letter){
  if(active===-1)return;
  sound.event('letter',active);
  letters[active]=letter;
  active=letters.indexOf('');
  paint()
 }
 function erase(){
  const i=active!==-1&&letters[active]?active:letters.findLastIndex(Boolean);
  if(i<0)return;
  active=i;letters[i]='';paint()
 }
 for(const row of ['1234567890','QWERTYUIOP','ASDFGHJKLÑ','ZXCVBNM']){
  const line=document.createElement('div');
  for(const char of row){
   const b=document.createElement('button');
   b.textContent=char;b.onclick=()=>enter(char);line.append(b)
  }
  $('keyboard').append(line)
 }
 const del=document.createElement('button');
 del.onclick=erase;$('keyboard').lastChild.append(del);
 function edit(){
  if(current.busy||$('entry').hidden)return;
  $('namePad').hidden=false;
  $('register').hidden=true;
  $('signedTrack').textContent=circuits[current.track].name+' · '+tabName(current.table);
  $('signedPlace').textContent=place(current.rank)+' · '+pts(current.car.points)+' pts';
  paint()
 }
 function preview(review){
  if(current.busy||$('namePad').hidden||(review&&!valid()))return;
  $('namePad').hidden=true;
  $('rankNote').textContent=review?(en?'Publish to qualifying public top 10s?':'¿Publicar en los top 10 que has alcanzado?'):tr('Puedes firmar tu marca antes de salir');
  $('signatureText').textContent=review?letters.join(''):'';
  $('editName').firstElementChild.textContent=review?tr('Editar'):tr('Elegir nombre');
  $('register').hidden=!review;
  $('register').disabled=!review
 }
 $('review').onclick=()=>preview(true);
 $('skipName').onclick=()=>preview(false);
 $('editName').onclick=edit;
 function back(){
  if(current?.busy)return true;
  if(!$('namePad').hidden){preview(false);return true}
  if(!$('entry').hidden&&!$('register').hidden){edit();return true}
  return false
 }
 function key(e){
  if(e.ctrlKey||e.altKey||e.metaKey)return;
  if(e.repeat&&(e.key==='Enter'||e.key===' ')){e.preventDefault();return}
  if($('namePad').hidden||current.busy)return;
  const k=e.key.toUpperCase();
  if(k.length===1&&alphabet.includes(k)){if(!e.repeat)enter(k)}
  else if(k==='BACKSPACE'||k==='DELETE')erase();
  else if(k==='ARROWLEFT'||k==='ARROWRIGHT'){
   active=active===-1?(k==='ARROWLEFT'?2:0):(active+(k==='ARROWLEFT'?2:1))%3;
   paint()
  }else if(k==='ENTER'&&!(e.target instanceof HTMLButtonElement))preview(true);
  else return;
  e.preventDefault()
 }
 function list(rows,id){
  $('ten').replaceChildren();
  for(let i=0;i<10;i++){
   const r=rows[i],item=document.createElement('li');
   item.className='place'+(!r?' empty':r.id===id?' mine':'');
   const fields=[String(i+1).padStart(2,'0'),r?.initials??'···',r?garage[r.car].name:'—',r?pts(r.points):'—'];
   for(const text of fields){
    const cell=document.createElement('span');
    cell.textContent=text;item.append(cell)
   }
   $('ten').append(item)
  }
 }
 function offer(on){
  $('entry').hidden=!on;
  $('namePad').hidden=true;
  $('register').hidden=true;
  $('arcCar').hidden=on;
  $('againArc').classList.toggle('ok',!on)
 }
 const tabs=Array.from(document.querySelectorAll('[data-table]'));
 const tabName=key=>tr(key==='rows'?'Histórico':key==='weekly'?'Semana':'Reto diario');
 function displayTable(round,key){
  const data=round.data;
  round.table=key;
  for(const tab of tabs){
   tab.hidden=tab.dataset.table==='daily'&&data.calendar?.track!==round.track;
   tab.setAttribute('aria-pressed',String(tab.dataset.table===key))
  }
  list(data[key],data.ids?.[key]);
  if(!round.car){
   const rows=data[key];
   $('rankNote').textContent=key==='daily'?garage[data.calendar.car].name+' · '+tr('Reto diario'):
    rows.length===10?tr('Supera ')+pts(rows[9].points)+tr(' pts para entrar.'):tr('Hay sitio en el top 10. ¡A por él!')
  }
 }
 for(const tab of tabs)tab.onclick=()=>{
  if(current?.data&&!current.busy)displayTable(current,tab.dataset.table)
 };
 function show(round,data){
  const c=round.car;
  round.data=data;
  const priority=round.challenge?.day?['daily','weekly','rows']:['rows','weekly','daily'];
  const keys=priority.filter(k=>k!=='daily'||(round.track===data.calendar?.track&&c?.id===data.calendar.car));
  const key=keys.find(k=>data.ids?data.ids[k]:c&&position(data[k],c.points))||keys[0];
  displayTable(round,key);
  if(!c)return;
  const rows=data[key],id=data.ids?.[key];
  let note;
  if(id){
   const index=rows.findIndex(r=>r.id===id);
   sound.event('signed');
   $('arcTitle').textContent=en?'Rank '+place(index+1):'¡Puesto '+place(index+1)+'!';
   $('total').textContent=pts(data.points)+' PTS';
   note=rows[index].initials+' · '+tabName(key)+' · '+(en?'Posted':'Marca inscrita');
   try{localStorage.setItem('deriva:iniciales',rows[index].initials)}catch{}
  }else if(!c.points)note=tr('Derrapa y evita chocar para sumar puntos.');
  else{
   const rank=position(rows,c.points);
   if(rank&&!data.ids){
    $('arcTitle').textContent=(en?'Top 10! · ':'¡Top 10! · ')+place(rank);
    round.rank=rank;
    note=tr('Elige tu nombre');
    offer(true);edit();sound.event('top')
   }else{
    $('arcTitle').textContent=tr('¡Meta!');
    const gap=Math.max(1,(rows[9]?.points||0)-c.points+1);
    note=gap===1?tr('Te falta 1 punto para entrar.'):en?'You need '+pts(gap)+' more pts to qualify.':tr('Te faltan ')+pts(gap)+tr(' pts para entrar.')
   }
  }
  $('rankNote').textContent=note
 }
 async function request(round,posting=false){
  if(round.busy)return;
  round.busy=true;
  $('reloadBoard').hidden=true;
  $('register').disabled=true;
  $('editName').disabled=posting;
  $('rankNote').textContent=posting?tr('Validando tu vuelta…'):tr('Cargando clasificación…');
  try{
   const options={cache:'no-store',signal:AbortSignal.timeout?.(10000)};
   if(posting)Object.assign(options,{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({initials:letters.join(''),car:round.car.id,inputs:round.car.encode()})});
   const res=await fetch('/api/marcas?track='+round.track,options);
   const data=await res.json();
   if(current!==round||$('honor').hidden)return;
   if(!res.ok){
    if(res.status===400){$('rankNote').textContent=tr(data.error);offer(false);return}
    throw new Error()
   }
   round.busy=false;
   offer(false);
   show(round,data)
  }catch{
   if(current!==round||$('honor').hidden)return;
   $('rankNote').textContent=posting?tr('No se pudo confirmar. Vuelve a intentarlo.'):tr('Sin conexión con el top 10.');
   $('reloadBoard').hidden=posting;
   if(!posting)$('arcCar').hidden=true
  }finally{
   round.busy=false;
   if(current===round){$('register').disabled=$('register').hidden;$('editName').disabled=false}
  }
 }
 function submit(){
  if(!$('entry').hidden&&!$('register').hidden&&$('namePad').hidden&&valid()&&$('signatureText').textContent===letters.join(''))request(current,true)
 }
 $('reloadBoard').onclick=()=>request(current);
 $('register').onclick=submit;
 function open(car=null,challenge=null){
  del.textContent=tr('⌫  Borrar');del.setAttribute('aria-label',tr('Borrar'));
  const track=challenge?.track??prefs.track,best=prefs.scores[track];
  current={track,car,challenge,busy:false};
  sharing(car?{track,car:car.id,goal:car.points}:null);
  for(const tab of tabs){
   tab.hidden=tab.dataset.table==='daily';
   tab.setAttribute('aria-pressed',String(tab.dataset.table==='rows'))
  }
  const improved=car&&car.points>best;
  if(improved){prefs.scores[track]=car.points;save()}
  $('honor').style.setProperty('--venue','url(mapa'+track+'.webp)');
  $('venue').textContent=tr('Derrape · ')+circuits[track].name;
  $('rankTrack').textContent=circuits[track].name;
  $('arcTitle').textContent=car?tr('¡Meta!'):tr('Tu récord');
  $('total').textContent=pts(car?car.points:best)+' PTS';
  $('personal').textContent=car?(improved?tr('¡Nueva mejor vuelta!'):tr('Tu récord · ')+pts(best)+' pts')+tr('   /   Mejor derrape · ')+pts(car.best)+' pts':tr('Una vuelta lanzada · Máxima puntuación');
  if(challenge?.goal){
   $('personal').textContent=(car.points>challenge.goal?(en?'Challenge won!':'¡Reto superado!'):(en?'Target to beat':'Objetivo a superar'))+' · '+pts(challenge.goal)+' pts'
  }
  $('arcCar').src='coche'+(car?.id??prefs.vehicle)+'.webp';
  $('againArc').textContent=car?tr('Otra vuelta'):tr('Jugar');
  offer(false);
  active=0;letters=['','',''];
  $('reuse').hidden=true;
  try{
   const last=localStorage.getItem('deriva:iniciales');
   if(last&&/^[A-ZÑ0-9]{3}$/.test(last)){
    $('reuse').textContent=tr('Usar ')+last;
    $('reuse').hidden=false;
    $('reuse').onclick=()=>{letters=last.split('');active=-1;paint()}
   }
  }catch{}
  paint();list([]);change('honor');request(current)
 }
 return {open,key,back}
}
