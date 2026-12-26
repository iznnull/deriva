import {garage,circuits} from './catalogo.js?v=10';
import {mapShape,routes} from './fisica.js?v=10';

const $=id=>document.getElementById(id);
const shapes=circuits.map((_,i)=>mapShape(i));
const km=i=>(routes[i].length/1000).toFixed(2).replace('.',',')+' km';
const check='<svg class="check" viewBox="0 0 20 20" aria-hidden="true"><path d="m3 10 5 5 9-10"/></svg>';

// En recta, sin rebufo ni turbo. Las barras largas indican mejor prestación.
const topSpeed=Math.max(...garage.map(g=>g.max));
const bestPower=Math.max(...garage.map(g=>g.power));
export function stats(g){
 const metric=(label,value,fraction)=>'<span class="metric" style="--level:'+100*fraction+'%">'+label+'<strong>'+value+'</strong></span>';
 const time=(100/3.6/g.power).toFixed(1).replace('.',',');
 return metric('Punta',Math.round(g.max*3.6)+' km/h',g.max/topSpeed)
       +metric('0–100',time+' s',g.power/bestPower)
       +metric('Manejo',g.handling+'/10',g.handling/10)
}

export function selector(prefs,save,timeText){
 function choice(container,key,id,image,name,info,color){
  const button=document.createElement('button');
  if(color)button.style.setProperty('--paint',color);
  const details=color?'<span class="specs">'+stats(garage[id])+'</span>':'<span>'+info+'</span>';
  button.innerHTML='<img alt="" draggable="false" src="'+image+id+'.webp"><b>'+name+'</b>'+details+check;
  button.onclick=()=>{
   prefs[key]=id;
   update();
   save()
  };
  $(container).append(button)
 }
 garage.forEach((g,i)=>choice('cars','vehicle',i,'coche',g.name,null,g.color));
 circuits.forEach((t,i)=>choice('tracks','track',i,'mapa',t.name,t.detail+' · '+km(i)));
 let mode='free';
 function update(){
  const {vehicle,track,laps}=prefs;
  for(const [row,index] of [['cars',vehicle],['tracks',track]]){
   Array.from($(row).children).forEach((el,i)=>el.setAttribute('aria-pressed',String(index===i)))
  }
  const duel=mode==='duel',guest=mode==='guest',online=mode==='online';
  $('boardBtn').hidden=mode!=='free';
  $('profile').style.display=mode==='free'?'none':'';
  $('modeName').textContent=duel?'1 contra 1 · IA':guest||online?'1 contra 1 · Online':'Libre';
  for(const el of $('tracks').children)el.disabled=guest;
  $('trackLabel').textContent=guest?'Circuito elegido por tu rival':'Circuito';
  $('driveText').textContent=guest?'Unirme':online?'Crear sala':'Salir a pista';
  $('pick').textContent=garage[vehicle].name+' · '+garage[vehicle].style+' · '+circuits[track].name;
  $('trackInfo').textContent=online?'Invita a un amigo por enlace':guest?'Elige tu coche y únete':duel?(laps[track]?'Récord del circuito · '+timeText(laps[track]):'1 vuelta contra la IA'):'1 vuelta lanzada · Suma el máximo de puntos';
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
