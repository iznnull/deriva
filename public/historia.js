// El progreso cuenta etapas consecutivas ganadas, nunca victorias sueltas.
export const stages=[
 {level:'Fácil',driver:'Lola',throttle:.70,pace:-.080,wander:1.55},
 {level:'Normal',driver:'Nico',throttle:.82,pace:-.053,wander:1.15},
 {level:'Difícil',driver:'Vega',throttle:.93,pace:-.039,wander:.72},
 {level:'Experto',driver:'Álex',throttle:1,pace:-.021,wander:.40}
];

const key='deriva-costa:historia:1';
export function campaign(){
 function read(){
  try{
   const n=Number(localStorage.getItem(key));
   if(Number.isInteger(n)&&n>=0&&n<=stages.length)return n
  }catch{}
  return 0
 }
 let wins=read(),track=0;
 function unlocked(i){
  return Number.isInteger(i)&&i>=0&&i<stages.length&&i<=wins
 }
 function resume(){
  wins=Math.max(wins,read());
  track=Math.min(wins,stages.length-1)
 }
 function select(i){
  if(!unlocked(i))return false;
  track=i;return true
 }
 function finish(i,winner){
  if(winner!=='player'||i!==track||i!==wins||!unlocked(i))return false;
  wins=Math.max(wins+1,read());
  try{localStorage.setItem(key,String(wins))}catch{}
  return true
 }
 resume();
 return {resume,select,unlocked,finish,get track(){return track},get wins(){return wins}}
}
