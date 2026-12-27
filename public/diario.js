import {garage,circuits} from './catalogo.js?v=10';
import {en,pts,tr,decimal} from './idioma.js?v=16';
import {mapShape,routes} from './fisica.js?v=10';
import {share} from './retos.js?v=16';

const $=id=>document.getElementById(id);
let active=null,request=null;

function status(kind){
 const failed=kind==='error',empty=kind==='empty';
 $('dailyState').hidden=kind==='rows';
 $('dailyTable').hidden=kind!=='rows';
 $('dailyStatus').textContent=failed?(en?'Couldn’t load the top 10':'No se pudo cargar el top 10'):
  empty?(en?'No scores yet':'Aún no hay marcas'):tr('Cargando clasificación…');
 $('dailyHint').textContent=failed?(en?'You can still play.':'Puedes jugar igualmente.'):
  empty?(en?'Set the first score of the day.':'Estrena el podio de hoy.'):'';
 $('dailyRetry').hidden=!failed
}
function render(rows){
 const list=$('dailyList');
 list.replaceChildren();
 if(!rows.length){status('empty');return}
 for(let i=0;i<10;i++){
  const r=rows[i],item=document.createElement('li');
  item.className='dayRow';
  if(!r){item.classList.add('vacant');item.setAttribute('aria-hidden','true')}
  for(const field of [String(i+1).padStart(2,'0'),r?.initials??'···',r?pts(r.points):'—']){
   const cell=document.createElement('span');
   cell.textContent=field;
   item.append(cell)
  }
  list.append(item)
 }
 status('rows')
}
export async function refreshDaily(){
 if(!active||request)return;
 const race=active,controller=new AbortController();
 request=controller;
 const timeout=setTimeout(()=>controller.abort(),8000);
 const button=$('dailyRefresh');
 button.disabled=true;
 $('dailyList').setAttribute('aria-busy','true');
 if($('dailyTable').hidden)status('loading');
 try{
  const res=await fetch('/api/marcas?track='+race.track,{cache:'no-store',signal:controller.signal});
  if(!res.ok)throw Error();
  const data=await res.json();
  if(controller!==request)return;
  if(data.calendar?.day!==race.day||data.calendar.track!==race.track||data.calendar.car!==race.car||!Array.isArray(data.daily))throw Error();
  render(data.daily)
 }catch{
  if(controller===request)status('error')
 }finally{
  clearTimeout(timeout);
  if(controller===request){
   request=null;
   button.disabled=false;
   $('dailyList').setAttribute('aria-busy','false')
  }
 }
}
export function hideDaily(){
 if(!active)return;
 active=null;
 request?.abort();
 request=null
}
export function showDaily(race){
 hideDaily();
 active=race;
 const {track,car,day}=race,shape=mapShape(track);
 $('dailyDate').dateTime=day;
 $('dailyDate').textContent=new Intl.DateTimeFormat(en?'en-GB':'es-ES',{day:'numeric',month:'short',timeZone:'UTC'}).format(new Date(day));
 $('dailyTrack').textContent=circuits[track].name;
 $('dailyDistance').textContent=(en?'1 flying lap':'1 vuelta lanzada')+' · '+decimal((routes[track].length/1000).toFixed(2))+' km';
 $('dailyModel').textContent=garage[car].name;
 $('dailyScene').style.backgroundImage='url(mapa'+track+'.webp)';
 $('dailyCar').src='coche'+car+'.webp';
 $('dailyRoute').setAttribute('viewBox',shape.box);
 $('dailyRoute').firstElementChild.setAttribute('d',shape.d);
 $('dailyHeading').textContent=en?'Today’s top 10':'Top 10 de hoy';
 $('dailyShare').onclick=()=>share(race,$('dailyShare'),$('dailyLink'));
 $('dailyLink').hidden=true;
 $('dailyRefresh').setAttribute('aria-label',en?'Refresh standings':'Actualizar clasificación');
 $('dailyRefresh').onclick=$('dailyRetry').onclick=refreshDaily;
 status('loading');
 refreshDaily()
}
