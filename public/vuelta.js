import {Car,L,clamp,selectTrack} from './fisica.js?v=10';

// La partida y la comprobación en el servidor usan las mismas entradas a 120 Hz.
// Dos bytes por paso para conservar el giro, el freno y los cambios de ayuda.
export class Vuelta extends Car{
 constructor(id){
  super(id);
  this.v=this.spec.max*.84;
  this.inputs=[]
 }
 step(dt,axis,brake,assist){
  if(this.finished)return;
  const control=Math.round(clamp(axis,-1,1)*63)+63+(brake?128:0);
  const help=Math.round(assist*100);
  this.inputs.push(control,help);
  this.drive(control,help)
 }
 drive(control,help){
  super.step(1/120,((control&127)-63)/63,control>=128,help/100);
  if(this.s>=L){
   this.bank();
   this.finished=true;
   this.event('finish')
  }
 }
 encode(){
  let binary='';
  for(let i=0;i<this.inputs.length;i+=4096)binary+=String.fromCharCode(...this.inputs.slice(i,i+4096));
  return btoa(binary)
 }
}

// Función síncrona para que ninguna otra petición cambie la pista a mitad de vuelta.
export function replay(track,car,binary){
 if(binary.length%2||binary.length>100000)return null;
 selectTrack(track);
 const c=new Vuelta(car);
 for(let i=0;i<binary.length;i+=2){
  const control=binary.charCodeAt(i),help=binary.charCodeAt(i+1);
  if(c.finished||help>100||(control&127)===127)return null;
  c.drive(control,help);
  c.events.length=0
 }
 return c.finished?c.points:null
}
