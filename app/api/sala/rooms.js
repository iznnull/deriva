// El enlace identifica la sala. Las claves de piloto se envían solo por POST.
const valid=s=>typeof s==='string'&&/^[a-f0-9]{32}$/.test(s);
const int=(n,max)=>Number.isInteger(n)&&n>=0&&n<=max;
const ttl=20*60*1000;
const json=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store'}});
const error=(msg,status=400)=>json({error:msg},status);
const gone=()=>error('La sala ha caducado o se ha cerrado.',410);
const full=()=>error('Esta sala ya tiene dos pilotos.',409);
const fields='track,car0,car1,a0,a1,ready,start,round,again,finished,winner,closed,seen0,seen1';
export async function handle(request,db){
 if(!db)return error('Las salas no están disponibles en este momento.',503);
 if(!request.headers.get('Content-Type')?.startsWith('application/json')||request.headers.get('Sec-Fetch-Site')==='cross-site')return error('Solicitud no válida.',403);
 if(Number(request.headers.get('content-length'))>8192)return error('Solicitud demasiado grande.',413);
 const raw=await request.text();
 if(raw.length>8192)return error('Solicitud demasiado grande.',413);
 let packet;
 try{packet=JSON.parse(raw)}catch{return error('Solicitud no válida.')}
 const {op,id,key,slot:i,round,track,car,assist,after=0,from=0,keys='',winner}=packet||{};
 if(!valid(id)||!valid(key)||id===key||!int(i,1)||!int(round,10000)||!int(after,14400)||after%2)return error('Invitación no válida.');
 const j=1-i,bit=1<<i,now=Date.now();
 const q=(sql,...args)=>db.prepare(sql).bind(...args);
 const response=r=>r?json({...r,now}):gone();
 const validCar=int(car,3)&&int(assist,100);
 if(op==='inspect'){
  const r=await q('SELECT track,car0,k1 IS NOT NULL AS taken,k1=? AS mine FROM rooms WHERE id=? AND expires>? AND closed=0',key,id,now).first();
  if(!r)return gone();
  if(r.taken&&!r.mine)return full();
  return response(r)
 }
 if(op==='create'){
  if(i!==0||!validCar||!int(track,3))return error('Selección no válida.');
  await db.batch([
   q('DELETE FROM rooms WHERE id IN (SELECT id FROM rooms WHERE expires<? ORDER BY expires LIMIT 50)',now),
   q('INSERT OR IGNORE INTO rooms (id,track,expires,k0,car0,a0,seen0) VALUES (?,?,?,?,?,?,?)',id,track,now+ttl,key,car,assist,now)
  ])
 }else if(op==='join'){
  if(i!==1||!validCar)return error('Coche no válido.');
  const result=await q('UPDATE rooms SET k1=?, car1=?, a1=?, seen1=? WHERE id=? AND k0<>? AND k1 IS NULL AND expires>? AND closed=0 RETURNING '+fields,key,car,assist,now,id,key,now).first();
  if(result)return response(result)
 }
 // Los índices de columna solo pueden ser 0 o 1. Los controles se añaden en orden
 // y nunca se sobrescriben, incluso si se reintenta un envío sin respuesta.
 const filter=' WHERE id=? AND k'+i+'=? AND expires>? AND closed=0 AND seen'+i+'>=0';
 const auth=[id,key,now];
 const read='SELECT '+fields+',length(t'+i+') AS ack,substr(t'+j+',?+1) AS remote FROM rooms'+filter;
 if(op==='leave'){
  await q('UPDATE rooms SET closed=CASE WHEN finished=0 THEN 1 ELSE 0 END,seen'+i+'=-1'+filter,...auth).run();
  return json({ok:true})
 }
 let set='seen'+i+'=?',args=[now],guard='';
 switch(op){
  case 'create':case 'join':case 'sync':break;
  case 'ready':
   set+=',expires=?,ready=ready|?,start=CASE WHEN (ready|?)=3 THEN ? ELSE 0 END';
   args.push(now+ttl,bit,bit,now+4400);
   guard=' AND start=0 AND k1 IS NOT NULL';break;
  case 'input':
   if(!int(from,14400)||from%2||typeof keys!=='string'||keys.length>6000||keys.length%2||from+keys.length>14400||!/^[0-9a-f]*$/.test(keys))return error('Controles no válidos.');
   set+=',t'+i+'=t'+i+'||?';args.push(keys);
   guard=' AND start>0 AND length(t'+i+')='+from+' AND start<='+Math.floor(now+600-(from+keys.length)*1000/60);
   break;
  case 'finish':
   if(!int(winner,2))return error('Resultado no válido.');
   set+=',finished=finished|?,winner=coalesce(winner,?)';args.push(bit,winner);
   guard=' AND start>0 AND start<'+now;break;
  case 'again':
   set+=',again=again|?';args.push(bit);
   guard=' AND (finished&'+bit+')<>0';break;
  default:return error('Acción no válida.')
 }
 const update=q('UPDATE rooms SET '+set+filter+' AND round=?'+guard+' RETURNING '+fields+',length(t'+i+') AS ack,substr(t'+j+',?+1) AS remote',...args,...auth,round,after);
 let r=await update.first();
 if(!r){
  r=await q(read,after+0,...auth).first();
  if(!r&&op==='join'){
   const taken=await q('SELECT id FROM rooms WHERE id=? AND closed=0 AND expires>?',id,now).first();
   if(taken)return full()
  }
 }
 if(r?.again===3){
  await q("UPDATE rooms SET again=0,round=round+1,t0='',t1='',winner=NULL,finished=0,start=?,expires=?"+filter+' AND again=3 AND round=?',now+4800,now+ttl,...auth,round).run();
  r=await q(read,0,...auth).first()
 }
 return response(r)
}
