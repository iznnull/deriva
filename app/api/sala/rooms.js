// El enlace identifica la sala. Solo las claves de piloto autorizan cambios.
const valid=s=>typeof s==='string'&&/^[a-f0-9]{32}$/.test(s);
const int=(n,max)=>Number.isInteger(n)&&n>=0&&n<=max;
const ttl=20*60*1000;
const json=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store'}});
const error=(msg,status=400)=>json({error:msg},status);
const gone=()=>error('La sala ha caducado o se ha cerrado.',410);
const full=()=>error('Esta sala ya tiene dos pilotos.',409);
const fields='track,car0,car1,a0,a1,ready,start,round,again,finished,winner,closed,seen0,seen1,hz,direct';
export async function handle(request,db){
 if(!db)return error('Las salas no están disponibles en este momento.',503);
 if(!request.headers.get('Content-Type')?.startsWith('application/json')||request.headers.get('Sec-Fetch-Site')==='cross-site')return error('Solicitud no válida.',403);
 if(Number(request.headers.get('content-length'))>8192)return error('Solicitud demasiado grande.',413);
 const raw=await request.text();
 if(raw.length>8192)return error('Solicitud demasiado grande.',413);
 let packet;
 try{packet=JSON.parse(raw)}catch{return error('Solicitud no válida.')}
 const {op,id,key,slot:i,round,track,car,assist,after=0,from=0,keys='',winner}=packet||{};
 if(!valid(id)||!valid(key)||id===key||!int(i,1)||!int(round,10000)||!int(after,28800)||after%2)return error('Invitación no válida.');
 const j=1-i,bit=1<<i,now=Date.now();
 const q=(sql,...args)=>db.prepare(sql).bind(...args);
 const response=r=>r?json({...r,now}):gone();
 // No mezclar versiones de la física dentro de una misma carrera.
 const rules=[7,8,9,10].includes(packet.rules)?packet.rules:0,lastCar=rules>=7?4:3;
 const validCar=int(car,lastCar)&&int(assist,100);
 const hz=packet.hz===60?60:30;
 if(op==='inspect'){
  const r=await q('SELECT track,car0,rules,k1 IS NOT NULL AS taken,k1=? AS mine FROM rooms WHERE id=? AND expires>? AND closed=0',key,id,now).first();
  if(!r)return gone();
  if((r.rules||0)!==rules)return error('Las versiones del juego no coinciden. Actualizad la página y cread otra sala.',409);
  if(r.taken&&!r.mine)return full();
  return response(r)
 }
 if(op==='create'){
  if(i!==0||!validCar||!int(track,3))return error('Selección no válida.');
  await db.batch([
   q('DELETE FROM rooms WHERE id IN (SELECT id FROM rooms WHERE expires<? ORDER BY expires LIMIT 50)',now),
   q('INSERT OR IGNORE INTO rooms (id,track,expires,k0,car0,a0,seen0,hz,direct,rules) VALUES (?,?,?,?,?,?,?,?,0,?)',id,track,now+ttl,key,car,assist,now,hz,rules)
  ])
 }else if(op==='join'){
  if(i!==1||!validCar)return error('Coche no válido.');
  const result=await q('UPDATE rooms SET k1=?, car1=?, a1=?, seen1=?, expires=? WHERE id=? AND k0<>? AND k1 IS NULL AND expires>? AND closed=0 AND coalesce(hz,30)<=? AND coalesce(rules,0)=? RETURNING '+fields,key,car,assist,now,now+ttl,id,key,now,hz,rules).first();
  if(result)return response(result)
 }
 // Los índices de columna solo pueden ser 0 o 1. Cada reintento conserva
 // los controles ya confirmados. Un paquete antiguo no modifica otra vuelta.
 const filter=' WHERE id=? AND k'+i+'=? AND expires>? AND closed=0 AND seen'+i+'>=0 AND coalesce(rules,0)='+rules;
 const auth=[id,key,now];
 const read='SELECT '+fields+',length(t'+i+') AS ack,substr(t'+j+',?+1) AS remote FROM rooms'+filter;
 if(op==='leave'){
  await q('UPDATE rooms SET closed=CASE WHEN finished=0 THEN 1 ELSE 0 END,seen'+i+'=-1,signal0=NULL,signal1=NULL'+filter,...auth).run();
  return json({ok:true})
 }
 if(op==='signal'){
  const {sdp}=packet;
  if(typeof sdp!=='string'||sdp.length>5600||!sdp.startsWith('v=0')||!sdp.includes('m=application')||/m=(audio|video)/.test(sdp))return error('Canal no válido.');
  const result=await q('UPDATE rooms SET signal'+i+'=?'+filter+' AND round=? AND direct=3 AND start>0 AND start>? RETURNING round',sdp,...auth,round,now-11000).first();
  return response(result)
 }
 let set='seen'+i+'=?',args=[now],guard='';
 switch(op){
  case 'create':case 'join':case 'sync':break;
  case 'pick':
   if(!int(car,lastCar)&&!int(track,3))return error('Selección no válida.');
   if(int(car,lastCar)){set+=',car'+i+'=?';args.push(car)}
   // Un nuevo trazado exige que ambos vuelvan a confirmar la salida.
   if(int(track,3)){
    set+=',track=?,ready=CASE WHEN track=? THEN ready ELSE 0 END,direct=CASE WHEN track=? THEN direct ELSE 0 END';
    args.push(track,track,track)
   }
   guard=' AND start=0 AND (ready&'+bit+')=0';break;
  case 'unready':
   set+=',ready=ready&'+(3-bit)+',direct=direct&'+(3-bit);
   guard=' AND start=0';break;
  case 'ready':
   set+=',expires=?,ready=ready|?,direct=(coalesce(direct,0)&?)|?,start=CASE WHEN (ready|?)=3 THEN ? ELSE 0 END';
   args.push(now+ttl,bit,3-bit,packet.direct===true?bit:0,bit,now+3750);
   guard=' AND start=0 AND k1 IS NOT NULL';
   if(hz===60){
    if(!int(track,3)||!int(car,lastCar))return error('Confirma el coche y el circuito.');
    guard+=' AND track='+track+' AND car'+i+'='+car
   }
   break;
  case 'input':
   if(!int(from,28800)||from%2||typeof keys!=='string'||keys.length>6000||keys.length%2||from+keys.length>28800||!/^[0-9a-f]*$/.test(keys))return error('Controles no válidos.');
   set+=',t'+i+'=t'+i+'||?';args.push(keys);
   guard=' AND start>0 AND length(t'+i+')='+from+' AND (start-'+(now+600)+')*coalesce(hz,30)<='+(-(from+keys.length)*500);
   break;
  case 'finish':
   if(!int(winner,2))return error('Resultado no válido.');
   set+=',finished=finished|?,winner=coalesce(winner,?),signal0=NULL,signal1=NULL';args.push(bit,winner);
   guard=' AND start>0 AND start<'+now;break;
  case 'back':case 'again':
   set+=',again=again|?';args.push(op==='back'?4:bit);
   guard=' AND (finished&'+bit+')<>0';break;
  default:return error('Acción no válida.')
 }
 if(op==='sync'||op==='pick'){
  set+=',expires=max(expires,?)';args.push(now+ttl)
 }
 if(op==='input'||op==='sync'){
  set+=',signal0=CASE WHEN start<? THEN NULL ELSE signal0 END,signal1=CASE WHEN start<? THEN NULL ELSE signal1 END';
  args.push(now-12000,now-12000)
 }
 const signal=packet.pull===true?',CASE WHEN direct=3 THEN signal'+j+' END AS sdp':'';
 const update=q('UPDATE rooms SET '+set+filter+' AND round=?'+guard+' RETURNING '+fields+',length(t'+i+') AS ack,substr(t'+j+',?+1) AS remote'+signal,...args,...auth,round,after);
 let r=await update.first();
 if(!r){
  r=await q(read,after,...auth).first();
  if(!r&&op==='join'){
   const taken=await q('SELECT k1 IS NOT NULL AS full FROM rooms WHERE id=? AND closed=0 AND expires>?',id,now).first();
   if(taken)return taken.full?full():error('Actualiza el juego para entrar en esta sala.',409)
  }
 }
 // Un solo voto por volver a la sala tiene prioridad sobre una revancha.
 // Antes de borrar las entradas, ambos deben haber recibido la llegada.
 if(r&&r.finished===3&&r.again>=3){
  await q("UPDATE rooms SET start=CASE WHEN again=3 THEN ? ELSE 0 END,ready=CASE WHEN again=3 THEN 3 ELSE 0 END,direct=CASE WHEN again=3 THEN direct ELSE 0 END,again=0,round=round+1,t0='',t1='',winner=NULL,finished=0,signal0=NULL,signal1=NULL,expires=?"+filter+' AND finished=3 AND again>=3 AND round=? AND seen0>=0 AND seen1>=0',now+3950,now+ttl,...auth,round).run();
  r=await q(read,0,...auth).first()
 }
 return response(r)
}
