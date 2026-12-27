import {garage,circuits} from './catalogo.js?v=10';
import {en,pts,tr} from './idioma.js?v=16';
import {calendario,parseGoal} from './calendario.js';
import {count} from './actividad.js';
const $=id=>document.getElementById(id);
const base='https://deriva-costa-brava.iznnull.chatgpt.site/';
export function fromLink(){
 const input=new URLSearchParams(location.search).get('reto');
 return input==='diario'?calendario():parseGoal(input)
}
export function dailyLabel(){
 $('dailyName').textContent=circuits[calendario().track].name
}
export function eventScreen(e){
 $('eventPoster').style.backgroundImage='url(mapa'+e.track+'.webp)';
 $('eventCar').src='coche'+e.car+'.webp';
 $('eventModel').textContent=garage[e.car].name;
 $('eventTrack').textContent=circuits[e.track].name;
 $('eventType').textContent=e.goal?(en?'Friend challenge':'Reto entre amigos'):tr('Reto diario');
 $('eventGoal').textContent=e.goal?(en?'Beat ':'Supera ')+pts(e.goal)+' pts':(en?'One flying lap':'Una vuelta lanzada');
 $('eventRules').textContent=e.goal?(en?'Drift to score. A crash wipes out your combo.':'Suma puntos derrapando. Si chocas, pierdes el combo.'):(en?'Same track and car for everyone. Top 10 resets at midnight in Madrid.':'Mismo coche y pista para todos. El top 10 se renueva a medianoche de Madrid.');
 $('eventLink').hidden=true;
 $('inviteEvent').onclick=()=>share(e,$('inviteEvent'),$('eventLink'))
}
export async function share({goal,car,track},button,field){
 const url=base+'?reto='+(goal?[track,car,goal].join('.'):'diario');
 const title='Deriva · '+circuits[track].name;
 const text=goal?(en?'Can you beat ':'¿Superas ')+pts(goal)+' pts '+(en?'at ':'en ')+circuits[track].name+(en?' with the ':' con el ')+garage[car].name+'?':(en?'Try today’s drift challenge!':'¿Quién gana el reto de derrape de hoy?');
 if(navigator.share){
  try{await navigator.share({title,text,url});count('invitaciones');return}
  catch(err){if(err.name==='AbortError')return}
 }
 try{
  await navigator.clipboard.writeText(text+' '+url);count('invitaciones');
  const label=button.textContent;
  button.textContent=tr('¡Copiado!');button.disabled=true;
  setTimeout(()=>{button.textContent=button.id==='dailyShare'?tr('Compartir'):label;button.disabled=false},1800)
 }catch{
  field.hidden=false;field.value=url;field.focus();field.select()
 }
}
export function sharing(run){
 const playable=!!run?.goal;
 $('social').hidden=!playable;
 $('challengeLink').hidden=true;
 $('honor').classList.toggle('scored',playable);
 $('sendGoal').onclick=()=>share(run,$('sendGoal'),$('challengeLink'));
 $('saveCard').onclick=async()=>{
  const btn=$('saveCard');
  btn.textContent=tr('Guardar imagen');
  btn.disabled=true;
  try{
   const blob=await poster(run);
   const name='Deriva-'+run.goal+'.png';
   const file=new File([blob],name,{type:'image/png'});
   if(navigator.canShare?.({files:[file]})){
    try{await navigator.share({files:[file],title:'Deriva'});count('tarjetas');return}
    catch(err){if(err.name==='AbortError')return}
   }
   const a=document.createElement('a');
   a.href=URL.createObjectURL(blob);a.download=name;a.click();
   setTimeout(()=>URL.revokeObjectURL(a.href),60000);count('tarjetas')
  }catch{btn.textContent=tr('Reintentar')}
  finally{btn.disabled=false}
 }
}
export async function poster({track,car,goal},english=en){
 const paper=document.createElement('canvas');
 paper.width=1080;paper.height=1920;
 const ctx=paper.getContext('2d');
 function image(src){const img=new Image();img.src=src;return img.decode().then(()=>img)}
 const [sky,ride]=await Promise.all([image('mapa'+track+'.webp'),image('coche'+car+'.webp'),...['Race','Fast','Label'].map(name=>document.fonts.load('72px '+name))]);
 const gold='#ffce20',white='#fff9ea';
 ctx.fillStyle='#0a1026';ctx.fillRect(0,0,1080,1920);
 const w=sky.width/sky.height*1380;
 ctx.drawImage(sky,(1080-w)/2,0,w,1380);
 const shade=ctx.createLinearGradient(0,0,0,1380);
 shade.addColorStop(0,'#050a20d9');shade.addColorStop(.49,'#0a102612');shade.addColorStop(1,'#0a1026');
 ctx.fillStyle=shade;ctx.fillRect(0,0,1080,1380);
 function label(copy,font,y,color=white){
  ctx.textAlign='center';ctx.font=font;ctx.fillStyle=color;ctx.fillText(copy.toUpperCase(),540,y,956)
 }
 for(let i=0;i<18;i++)for(let j=0;j<2;j++)if((i+j)%2===0){ctx.fillStyle='#ffffff33';ctx.fillRect(i*60,0+j*60,60,60)}
 label('Deriva','180px Race',385);
 label(circuits[track].name+'  /  '+garage[car].name,'72px Fast',505,gold);
 ctx.save();ctx.shadowColor='#03051edd';ctx.shadowBlur=37;ctx.shadowOffsetY=42;
 const h=ride.height/ride.width*980;
 ctx.drawImage(ride,50,844-h/2,980,h);ctx.restore();
 label(new Intl.NumberFormat(english?'en-GB':'es-ES',{useGrouping:'always'}).format(goal),'241px Race',1340,gold);
 label(english?'DRIFT POINTS':'PUNTOS DE DERRAPE','62px Label',1435);
 ctx.fillStyle=gold;ctx.fillRect(360,1520,360,9);
 label(english?'CAN YOU BEAT ME?':'¿ME SUPERAS?','105px Fast',1690);
 label('deriva-costa-brava.iznnull.chatgpt.site','34px Label',1790);
 return new Promise((ok,fail)=>paper.toBlob(b=>b?ok(b):fail(),'image/png'))
}
