import html from './game.html?raw';
import {parseGoal} from '../public/calendario.js';
import {circuits,garage} from '../public/catalogo.js';

export function GET(request:Request){
 const query=new URL(request.url).searchParams;
 const reto=query.get('reto')||'';
 const goal=parseGoal(reto);
 const title=goal?'Supera '+goal.goal.toLocaleString('es-ES')+' puntos en '+circuits[goal.track].name+' · Deriva':
  reto==='diario'?'Reto diario de derrape · Deriva':'Deriva · Juego de drift y carreras 1 contra 1 online';
 const description=goal?'Una vuelta con el '+garage[goal.car].name+'. Abre el enlace y supera el reto de derrape.':
  'Derrapa en cuatro circuitos, supera el reto diario o reta a un amigo en una carrera online. Gratis, desde el móvil o el ordenador, sin instalar nada.';
 const url='https://deriva-costa-brava.iznnull.chatgpt.site/';
 const share=url+(goal||reto==='diario'?'?reto='+reto:'');
 const page=html.replaceAll('%%TITLE%%',title).replaceAll('%%DESCRIPTION%%',description).replaceAll('%%SHARE%%',share);
 return new Response(page,{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','Referrer-Policy':'no-referrer',...(reto?{'X-Robots-Tag':'noindex, follow'}:{})}})
}
