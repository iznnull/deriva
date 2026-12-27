import {env} from 'cloudflare:workers'
import {calendario} from '../../../public/calendario.js'

const allowed=new Set(('aperturas jugadores historia derrape online diario reto metas repeticiones invitaciones recibidas tarjetas llegadas_reto llegadas_sala whatsapp instagram tiktok reddit linkedin youtube').split(' '))

// Solo incrementos de contadores predefinidos, sin identificadores ni consultas públicas.
export async function POST(request:Request){
 const invalid=()=>new Response(null,{status:400})
 if(!request.headers.get('Content-Type')?.startsWith('application/json')||
    request.headers.get('Sec-Fetch-Site')==='cross-site'||Number(request.headers.get('Content-Length'))>128)return invalid()
 const raw=await request.text()
 if(raw.length>128)return invalid()
 let events
 try{events=JSON.parse(raw)}catch{return invalid()}
 if(!Array.isArray(events)||!events.length||events.length>4||events.some(e=>!allowed.has(e)))return invalid()
 const cols=[...new Set<string>(events)]
 const sql='INSERT INTO actividad(fecha,'+cols.join(',')+') VALUES(?'+',1'.repeat(cols.length)+') ON CONFLICT(fecha) DO UPDATE SET '+cols.map(c=>c+'='+c+'+1').join(',')
 await env.DB.prepare(sql).bind(calendario().day).run()
 return new Response(null,{status:204})
}
