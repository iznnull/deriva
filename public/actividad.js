import {calendario} from './calendario.js';
const source=new URLSearchParams(location.search).get('src');
const sources=['whatsapp','instagram','tiktok','reddit','linkedin','youtube'];
let starts=0,lastDay='';
export function count(...events){
 if(navigator.globalPrivacyControl||navigator.doNotTrack==='1'||location.hostname==='127.0.0.1'||location.hostname==='localhost')return;
 fetch('/api/actividad',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(events),keepalive:true,referrerPolicy:'no-referrer'}).catch(()=>{})
}
export function opened(goal){
 const events=['aperturas'];
 if(sources.includes(source))events.push(source);
 if(goal)events.push('llegadas_reto');
 if(location.hash.startsWith('#sala='))events.push('llegadas_sala');
 count(...events)
}
export function started(mode){
 const events=[mode];
 if(starts++)events.push('repeticiones');
 if(!navigator.globalPrivacyControl&&navigator.doNotTrack!=='1'){
  const today=calendario().day;
  try{lastDay=localStorage.getItem('deriva:dia')||lastDay}catch{}
  if(lastDay!==today){
   events.push('jugadores');lastDay=today;
   try{localStorage.setItem('deriva:dia',today)}catch{}
  }
 }
 count(...events)
}
