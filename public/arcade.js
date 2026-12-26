import {garage,circuits} from './catalogo.js?v=10';

const $=id=>document.getElementById(id);
const alphabet='ABCDEFGHIJKLMNÑOPQRSTUVWXYZ0123456789';
export function position(rows,points){
 if(points<=0)return 0;
 const place=rows.filter(row=>row.points>=points).length+1;
 return place<=10?place:0
}

export function arcade({prefs,save,pts,change,sound}){
 let current,active=0,letters=['A','A','A'];
 const reels=letters.map((_,i)=>{
  const reel=document.createElement('div');
  const arrow=(direction,label)=>{
   const b=document.createElement('button');
   b.setAttribute('aria-label','Inicial '+(i+1)+' · '+label);
   b.innerHTML='<svg viewBox="0 0 24 24"><path d="M5 15l7-7 7 7"/></svg>';
   b.onclick=()=>shift(i,direction);
   return b
  };
  const letter=document.createElement('b');
  letter.onclick=()=>shift(i,1);
  reel.append(arrow(1,'Siguiente'),letter,arrow(-1,'Anterior'));
  $('reels').append(reel);
  return reel
 });
 function paint(){
  reels.forEach((reel,i)=>{
   reel.classList.toggle('selected',i===active);
   reel.querySelector('b').textContent=letters[i]
  })
 }
 function shift(i,step){
  if(current.busy)return;
  active=i;sound.event('letter',i);
  letters[i]=alphabet[(alphabet.indexOf(letters[i])+step+alphabet.length)%alphabet.length];
  paint()
 }
 function key(e){
  if($('entry').hidden||current.busy||e.ctrlKey||e.altKey||e.metaKey)return;
  const k=e.key.toUpperCase();
  if(k==='ENTER'&&e.target instanceof HTMLButtonElement)return;
  if(k.length===1&&alphabet.includes(k)){if(e.repeat)return;sound.event('letter',active);letters[active]=k;active=(active+1)%3}
  else if(k==='ARROWLEFT'||k==='BACKSPACE')active=(active+2)%3;
  else if(k==='ARROWRIGHT')active=(active+1)%3;
  else if(k==='ARROWUP'||k==='ARROWDOWN')shift(active,k==='ARROWUP'?1:-1);
  else if(k==='ENTER'){if(!e.repeat)submit()}
  else return;
  e.preventDefault();paint()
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
  $('arcCar').hidden=on;
  $('againArc').classList.toggle('ok',!on)
 }
 function show(round,{rows,id,points}){
  list(rows,id);
  const c=round.car;
  let note;
  if(!c)note=rows.length===10?'Supera '+pts(rows[9].points)+' pts para entrar.':'Hay sitio en el top 10. ¡A por él!';
  else if(id){
   const index=rows.findIndex(r=>r.id===id);
   sound.event('signed');
   $('arcTitle').textContent='¡Puesto '+(index+1)+'.º!';
   $('total').textContent=pts(points)+' PTS';
   note=rows[index].initials+' · Marca inscrita en '+circuits[round.track].name;
   try{localStorage.setItem('deriva:iniciales',rows[index].initials)}catch{}
  }else if(!c.points)note='Derrapa y evita chocar para sumar puntos.';
  else{
   const rank=position(rows,c.points);
   if(rank&&id===undefined){
    $('arcTitle').textContent='¡Top 10! · '+rank+'.º';
    note='Elige tus tres iniciales públicas';
    offer(true);sound.event('top')
   }else{
    $('arcTitle').textContent='¡Meta!';
    const gap=Math.max(1,rows[9].points-c.points+1);
    note=gap===1?'Te falta 1 punto para entrar.':'Te faltan '+pts(gap)+' pts para entrar.'
   }
  }
  $('rankNote').textContent=note
 }
 async function request(round,posting=false){
  if(round.busy)return;
  round.busy=true;
  $('reloadBoard').hidden=true;
  $('register').disabled=true;
  $('rankNote').textContent=posting?'Validando tu vuelta…':'Cargando clasificación…';
  try{
   const options={cache:'no-store',signal:AbortSignal.timeout?.(10000)};
   if(posting)Object.assign(options,{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({initials:letters.join(''),car:round.car.id,inputs:round.car.encode()})});
   const res=await fetch('/api/marcas?track='+round.track,options);
   const data=await res.json();
   if(current!==round||$('honor').hidden)return;
   if(!res.ok){
    if(res.status===400){$('rankNote').textContent=data.error;offer(false);return}
    throw new Error()
   }
   offer(false);
   show(round,data)
  }catch{
   if(current!==round||$('honor').hidden)return;
   $('rankNote').textContent=posting?'No se pudo confirmar. Vuelve a intentarlo.':'Sin conexión con el top 10.';
   $('reloadBoard').hidden=posting;
   if(!posting)$('arcCar').hidden=true
  }finally{
   round.busy=false;
   if(current===round)$('register').disabled=false
  }
 }
 function submit(){
  if(!$('entry').hidden)request(current,true)
 }
 $('reloadBoard').onclick=()=>request(current);
 $('register').onclick=submit;
 function open(car=null){
  const track=prefs.track,best=prefs.scores[track];
  current={track,car,busy:false};
  const improved=car&&car.points>best;
  if(improved){prefs.scores[track]=car.points;save()}
  $('honor').style.setProperty('--venue','url(mapa'+track+'.webp)');
  $('venue').textContent='Libre · '+circuits[track].name;
  $('rankTrack').textContent=circuits[track].name;
  $('arcTitle').textContent=car?'¡Meta!':'Tu récord';
  $('total').textContent=pts(car?car.points:best)+' PTS';
  $('personal').textContent=car?(improved?'¡Nueva mejor vuelta!':'Tu récord · '+pts(best)+' pts')+'   /   Mejor derrape · '+pts(car.best)+' pts':'Una vuelta lanzada · Máxima puntuación';
  $('arcCar').src='coche'+prefs.vehicle+'.webp';
  $('againArc').textContent=car?'Otra vuelta':'Jugar';
  offer(false);
  active=0;
  try{
   const last=localStorage.getItem('deriva:iniciales');
   if(last&&/^[A-ZÑ0-9]{3}$/.test(last))letters=last.split('')
  }catch{}
  paint();list([]);change('honor');request(current)
 }
 return {open,key}
}
