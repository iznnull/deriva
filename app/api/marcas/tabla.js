import {calendario} from '../../../public/calendario.js'
import {replay} from '../../../public/vuelta.js'
const reply=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}});
const invalid=()=>reply({error:'No se pudo validar la vuelta.'},400);
const order=' ORDER BY points DESC,id ASC LIMIT 10';

export async function marcas(req,db){
 const t=new URL(req.url).searchParams.get('track');
 if(!t||!/^[0-3]$/.test(t))return invalid();
 const track=Number(t);
 const q=(sql,...args)=>db.prepare(sql).bind(...args);
 const top=q('SELECT id,initials,points,car FROM marcas WHERE track=?'+order,track);
 const calendar=calendario();
 const weekly='w'+calendar.week,daily='d'+calendar.day;
 const table=period=>q('SELECT id,initials,points,car FROM podios WHERE period=? AND track=?'+order,period,track);
 const queries=[top,table(weekly),table(daily)];
 function result(lists){
  return {rows:lists[0].results,weekly:lists[1].results,daily:lists[2].results,calendar}
 }
 if(req.method==='GET')return reply(result(await db.batch(queries)));
 if(!req.headers.get('Content-Type')?.startsWith('application/json')||req.headers.get('Sec-Fetch-Site')==='cross-site')return invalid();
 if(Number(req.headers.get('Content-Length'))>135000)return invalid();
 let data;
 try{
  const raw=await req.text();
  if(raw.length>135000)return invalid();
  data=JSON.parse(raw)
 }catch{return invalid()}
 const {initials,car,inputs}=data||{};
 if(typeof initials!=='string'||!/^[A-ZÑ0-9]{3}$/.test(initials)||!Number.isInteger(car)||car<0||car>4||typeof inputs!=='string')return invalid();
 let binary;
 try{binary=atob(inputs)}catch{return invalid()}
 // El cliente no decide los puntos. Solo se conserva la huella de cada vuelta.
 const points=replay(track,car,binary);
 if(!points)return invalid();
 const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(track+'-'+car+'-'+binary));
 const key=btoa(String.fromCharCode(...new Uint8Array(digest)));
 // En una sola transacción se resuelven empates, reintentos y altas simultáneas.
 const writes=[
  q('INSERT OR IGNORE INTO marcas(track,car,initials,points,replay) VALUES(?,?,?,?,?)',track,car,initials,points,key),
  q('DELETE FROM marcas WHERE track=? AND id NOT IN (SELECT id FROM marcas WHERE track=?'+order+')',track,track)
 ];
 const periods=[weekly];
 if(track===calendar.track&&car===calendar.car)periods.push(daily);
 for(const period of periods){
  writes.push(q('INSERT OR IGNORE INTO podios(period,track,car,initials,points,replay) VALUES(?,?,?,?,?,?)',period,track,car,initials,points,key),
   q('DELETE FROM podios WHERE period=? AND track=? AND id NOT IN (SELECT id FROM podios WHERE period=? AND track=?'+order+')',period,track,period,track))
 }
 writes.push(q("DELETE FROM podios WHERE period NOT IN (?,?) AND period < CASE WHEN period LIKE 'd%' THEN ? ELSE ? END",weekly,daily,daily,weekly));
 const lists=await db.batch([...writes,...queries,q('SELECT id FROM marcas WHERE replay=?',key),q('SELECT period,id FROM podios WHERE replay=? AND period IN (?,?)',key,weekly,daily)]);
 const id=lists.at(-2).results[0]?.id??null;
 const ids=Object.fromEntries(lists.at(-1).results.map(row=>[row.period,row.id]));
 return reply({...result(lists.slice(writes.length)),id,points,ids:{rows:id,weekly:ids[weekly],daily:ids[daily]}})
}
