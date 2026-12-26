import {garage,circuits} from './catalogo.js?v=7';
import {mapShape,routes} from './fisica.js?v=7';

const $=id=>document.getElementById(id);
const shapes=circuits.map((_,i)=>mapShape(i));
const km=i=>(routes[i].length/1000).toFixed(2).replace('.',',')+' km';
const check='<svg class="check" viewBox="0 0 20 20" aria-hidden="true"><path d="m3 10 5 5 9-10"/></svg>';

export function selector(prefs,save,timeText){
 function choice(container,key,id,image,name,info,color){
  const button=document.createElement('button');
  if(color)button.style.setProperty('--paint',color);
  button.innerHTML='<img alt="" draggable="false" src="'+image+id+'.webp"><b>'+name+'</b><span>'+info+'</span>'+check;
  button.onclick=()=>{
   prefs[key]=id;
   update();
   save()
  };
  $(container).append(button)
 }
 garage.forEach((g,i)=>choice('cars','vehicle',i,'coche',g.name,g.style+' · '+Math.round(g.max*3.6)+' km/h',g.color));
 circuits.forEach((t,i)=>choice('tracks','track',i,'mapa',t.name,t.detail+' · '+km(i)));
 let mode='free';
 function update(){
  const {vehicle,track,laps}=prefs;
  for(const [row,index] of [['cars',vehicle],['tracks',track]]){
   Array.from($(row).children).forEach((el,i)=>el.setAttribute('aria-pressed',String(index===i)))
  }
  const duel=mode==='duel',guest=mode==='guest',online=mode==='online';
  $('modeName').textContent=duel?'1 contra 1 · IA':guest||online?'1 contra 1 · Online':'Libre';
  for(const el of $('tracks').children)el.disabled=guest;
  $('trackLabel').textContent=guest?'Circuito elegido por tu rival':'Circuito';
  $('driveText').textContent=guest?'Unirme':online?'Crear sala':'Salir a pista';
  $('pick').textContent=garage[vehicle].name+'  ·  '+circuits[track].name;
  $('trackInfo').textContent=online?'Invita a un amigo por enlace':guest?'Elige tu coche y únete':duel?(laps[track]?'Récord del circuito · '+timeText(laps[track]):'1 vuelta contra la IA'):'Vueltas ilimitadas';
  $('profile').setAttribute('viewBox',shapes[track].box);
  $('shape').setAttribute('d',shapes[track].d)
 }
 return {
  show(next){mode=next;update()},
  setMap(){
   const {box,d}=shapes[prefs.track];
   $('map').setAttribute('viewBox',box);
   $('path').setAttribute('d',d);
   $('road').setAttribute('aria-label','Circuito de '+circuits[prefs.track].name)
  }
 }
}
