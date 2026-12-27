import {garage} from './catalogo.js?v=10';
// El progreso cuenta etapas consecutivas ganadas, nunca victorias sueltas.
export const stages=[
 {level:'Fácil',driver:'Lola',throttle:.70,pace:-.080,wander:1.55},
 {level:'Normal',driver:'Nico',throttle:.82,pace:-.053,wander:1.15},
 {level:'Difícil',driver:'Vega',throttle:.93,pace:-.039,wander:.72},
 {level:'Experto',driver:'Álex',throttle:1,pace:-.021,wander:.40}
];

const key='deriva-costa:historia:2';
export const total=garage.length*stages.length;
export function campaign(){
 function read(){
  try{
   const stored=localStorage.getItem(key);
   const n=Number(stored??localStorage.getItem('deriva-costa:historia:1'));
   if(Number.isInteger(n)&&n>=0&&n<=(stored===null?stages.length:total))return n
  }catch{}
  return 0
 }
 let wins=read(),vehicle=0,track=0;
 const index=(v,i)=>v*stages.length+i;
 const cleared=v=>Math.min(stages.length,Math.max(0,wins-index(v,0)));
 const available=v=>Number.isInteger(v)&&v>=0&&v<garage.length&&index(v,0)<=wins;
 const unlocked=i=>available(vehicle)&&Number.isInteger(i)&&i>=0&&i<stages.length&&i<=cleared(vehicle);
 function choose(v){
  if(!available(v))return false;
  vehicle=v;track=Math.min(cleared(v),stages.length-1);return true
 }
 function resume(){
  wins=Math.max(wins,read());
  choose(Math.floor(Math.min(wins,total-1)/stages.length))
 }
 function select(i){
  if(!unlocked(i))return false;
  track=i;return true
 }
 function next(){
  if(track+1<stages.length)return select(track+1);
  if(!available(vehicle+1))return false;
  vehicle++;track=0;return true
 }
 function finish(v,i,winner){
  if(winner!=='player'||vehicle!==v||track!==i||!unlocked(i)||index(v,i)!==wins)return false;
  wins=Math.max(wins+1,read());
  try{localStorage.setItem(key,String(wins))}catch{}
  return true
 }
 resume();
 return {resume,select,unlocked,finish,next,choose,available,cleared,index,
  get vehicle(){return vehicle},get track(){return track},get wins(){return wins},total}
}
