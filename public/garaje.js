import {tr,decimal,en} from './idioma.js?v=16';
import {stages} from './historia.js?v=16';
import {garage,circuits} from './catalogo.js?v=10';
import {mapShape,routes} from './fisica.js?v=10';

const $=id=>document.getElementById(id);
const shapes=circuits.map((_,i)=>mapShape(i));
const km=i=>decimal((routes[i].length/1000).toFixed(2))+' km';
const check='<svg class="check" viewBox="0 0 20 20" aria-hidden="true"><path d="m3 10 5 5 9-10"/></svg>';

// En recta, sin rebufo ni turbo. Las barras largas indican mejor prestación.
const topSpeed=Math.max(...garage.map(g=>g.max));
const bestPower=Math.max(...garage.map(g=>g.power));
export function stats(g){
 const metric=(label,value,fraction)=>'<span class="metric" style="--level:'+100*fraction+'%">'+label+'<strong>'+value+'</strong></span>';
 const time=decimal((100/3.6/g.power).toFixed(1));
 return metric(tr('Punta'),Math.round(g.max*3.6)+' km/h',g.max/topSpeed)
       +metric('0–100',time+' s',g.power/bestPower)
       +metric(tr('Manejo'),g.handling+'/10',g.handling/10)
}

export function selector(prefs,save,timeText,story){
 function choice(container,key,id,image,name,info,color){
  const button=document.createElement('button');
  if(color)button.style.setProperty('--paint',color);
  const details=color?'<span class="specs">'+stats(garage[id])+'</span>':'<span>'+info+'</span>';
  button.innerHTML='<img alt="" draggable="false" src="'+image+id+'.webp"><b>'+name+'</b>'+details+check;
  button.onclick=()=>{
   if(mode==='duel'){
    if(!(key==='vehicle'?story.choose(id):story.select(id)))return
   }else prefs[key]=id;
   update();
   save()
  };
  $(container).append(button)
 }
 garage.forEach((g,i)=>choice('cars','vehicle',i,'coche',g.name,null,g.color));
 circuits.forEach((t,i)=>choice('tracks','track',i,'mapa',t.name,tr(t.detail)+' · '+km(i)));
 let mode='free';
 function update(){
  const vehicle=mode==='duel'?story.vehicle:prefs.vehicle;
  const {laps}=prefs;
  const track=mode==='duel'?story.track:prefs.track;
  for(const [row,index] of [['cars',vehicle],['tracks',track]]){
   Array.from($(row).children).forEach((el,i)=>el.setAttribute('aria-pressed',String(index===i)))
  }
  const duel=mode==='duel',guest=mode==='guest',online=mode==='online';
  $('carLabel').textContent=duel?(en?'Story progress':'Progreso de Historia')+' · '+story.wins+' / '+story.total:tr('Coche');
  Array.from($('cars').children).forEach((el,v)=>{
   const locked=duel&&!story.available(v);
   el.disabled=locked;el.classList.toggle('locked',locked);
   el.querySelector('.carProgress')?.remove();
   el.removeAttribute('aria-label');
   if(!duel)return;
   const n=story.cleared(v);
   const label=locked?(en?'Locked. Finish all tracks with ':'Bloqueado. Completa los circuitos con ')+garage[v-1].name:n+' / '+stages.length;
   el.setAttribute('aria-label',garage[v].name+', '+label+', '+el.querySelector('.specs').innerText);
   const icon=locked?'lock':n===stages.length?'cup':'storyFlag';
   el.insertAdjacentHTML('beforeend','<i class="carProgress" aria-hidden="true"><svg><use href="#'+icon+'"/></svg>'+(locked?'':n+'/'+stages.length)+'</i>')
  });
  $('boardBtn').hidden=mode!=='free';
  $('profile').style.display=mode==='free'?'none':'';
  $('modeName').textContent=duel?tr('Historia'):guest||online?tr('1 contra 1 · Online'):tr('Derrape');
  $('tracks').classList.toggle('story',duel);
  Array.from($('tracks').children).forEach((el,i)=>{
   const locked=duel&&!story.unlocked(i),done=duel&&i<story.cleared(vehicle);
   const t=circuits[i];
   el.disabled=guest||locked;
   el.classList.toggle('locked',locked);
   el.classList.toggle('done',done);
   el.querySelector('span').textContent=tr(duel?stages[i].level:t.detail)+' · '+km(i);
   el.querySelector('.stageBadge')?.remove();
   if(duel){
    const status=locked?tr('Bloqueada. Gana en ')+circuits[i-1].name:done?tr('Superada'):tr('Disponible');
    el.setAttribute('aria-label',tr('Etapa ')+(i+1)+', '+t.name+', '+tr(stages[i].level)+'. '+status);
    const icon=locked?'lock':done?'cup':'storyFlag';
    el.insertAdjacentHTML('beforeend','<i class="stageBadge" aria-hidden="true"><svg><use href="#'+icon+'"/></svg>0'+(i+1)+'</i>')
   }else el.removeAttribute('aria-label')
  });
  $('trackLabel').textContent=duel?garage[vehicle].name+' · '+tr('Etapas superadas · ')+story.cleared(vehicle)+' / '+stages.length:guest?tr('Circuito elegido por tu rival'):tr('Circuito');
  $('driveText').textContent=guest?tr('Unirme'):online?tr('Crear sala'):tr('Salir a pista');
  $('pick').textContent=garage[vehicle].name+' · '+tr(garage[vehicle].style)+' · '+circuits[track].name;
  if(duel){
   const next=circuits[track+1]||garage[vehicle+1],rival=stages[track].driver;
   $('trackInfo').textContent=track<story.cleared(vehicle)?tr('Superada · ')+(laps[track]?tr('Récord ')+timeText(laps[track]):tr('Contra ')+rival):
    tr('Vence a ')+rival+(next?tr(' para desbloquear ')+next.name:tr(' para completar la historia'))
  }else $('trackInfo').textContent=online?tr('Invita a un amigo por enlace'):guest?tr('Elige tu coche y únete'):tr('1 vuelta lanzada · Suma el máximo de puntos');
  $('profile').setAttribute('viewBox',shapes[track].box);
  $('shape').setAttribute('d',shapes[track].d)
 }
 return {
  translate(){
   garage.forEach((g,i)=>$('cars').children[i].querySelector('.specs').innerHTML=stats(g));
   update()
  },
  show(next){mode=next;update()},
  setMap(track=prefs.track){
   const {box,d}=shapes[track];
   $('map').setAttribute('viewBox',box);
   $('path').setAttribute('d',d);
   $('road').setAttribute('aria-label',en?circuits[track].name+' track':'Circuito de '+circuits[track].name)
  }
 }
}
