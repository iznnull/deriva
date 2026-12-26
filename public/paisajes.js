import {side,PI,TAU} from './fisica.js?v=10';
import {dark} from './malla.js';
export const skies=[
 [0xffb978,0xff747b,0x42549d,0x0b3963,0xfffbb7,0x02899a],
 [0xffdd9b,0x99deea,0x409bd0,0x1a62a3,0xfffdea,0xd78f54],
 [0xf2f9ff,0xa9d7fb,0x5395d9,0x234d93,0xfffbe0,0xa1b7d4],
 [0xff638e,0x903d9f,0x332368,0x0a1234,0xeafaff,0x272242]
];
export function horizon(id,b,rand){
 const ring=(i,y,r=385,n=136)=>[Math.cos(i*TAU/n)*r,y,Math.sin(i*TAU/n)*r];
 for(let i=0;i<136;i++){
  const l=ring(i,-96),r=ring(i+1,-96);
  if(id===1){
   const h=j=>24+Math.sin(j*.5)*9+Math.cos(j*2.7)*6;
   b.quad(l,r,ring(i+1,h(i+1)),ring(i,h(i)),0xdc945d);
   if(i%5===1){
    const base=ring(i,0,410),height=29+rand()*53;
    b.pipe(base,[base[0],height-11,base[2]],65,30,7,0xc47755);
    b.pipe([base[0],height-11,base[2]],[base[0],height,base[2]],30,27,7,0xdb8356)
   }
  }else if(id===2){
   const h=j=>22+Math.sin(j*.51)*19+Math.cos(j*2.7)*13;
   const a=ring(i,h(i)),d=ring(i+1,h(i+1));
   b.quad(l,r,d,a,0x96a9c5);
   if(i%4===0){
    const y=60+rand()*77,peak=ring(i,y,423);
    for(let s=-6;s<6;s++){
     const x=ring(i+s,-52,382),z=ring(i+s+1,-52,382);
     const line=(v,t)=>v.map((q,m)=>q+(peak[m]-q)*t);
     const cut=j=>.68+.086*Math.sin(j*16.62+i)+.06*Math.cos(j*6.2);
     const p=line(x,cut(s)),q=line(z,cut(s+1));
     b.quad(x,z,q,p,s<0?0x7188ad:0x9baecd);
     b.tri(p,q,peak,s<0?0xb7d2f3:0xf7fbff)
    }
   }
  }else{
   const h=12+rand()**2*88,accent=i%3?0xe179da:0x65e1ff;
   b.quad(l,r,ring(i+1,h),ring(i,h),i%2?0x392760:0x271f4f);
   b.quad(ring(i+.12,h-1,384),ring(i+.88,h-1,384),ring(i+.88,h,384),ring(i+.12,h,384),accent);
   for(let j=7;j<h-9;j+=7){
    const x=i+.04+rand()*.45;
    b.quad(ring(x,j,384),ring(x+.37,j,384),ring(x+.37,j+1,384),ring(x,j+1,384),j%2?0x95619a:0xb995ab)
   }
  }
  b.tri([0,-98,0],l,r,skies[id][5])
 }
}
function mesa(b,x,y,z,h,rand){
 const layers=[[0,1.08,0xbf613f],[.27,.85,0xf09255],[.34,.83,0x9d4536],[.51,.59,0xdf7041],[.87,.52,0xffaa60],[.94,.53,0xab4436],[1,.49,0xefa45c]];
 const scale=5+rand()*3;
 let px=x,pz=z;
 for(let j=1;j<layers.length;j++){
  const [a,r,color]=layers[j-1],[t,s]=layers[j];
  const q=x+(rand()-.5)*.8,k=z+(rand()-.5)*.8;
  b.pipe([px,y+a*h,pz],[q,y+t*h,k],r*scale,s*scale,7,color);
  px=q;pz=k
 }
}
function spruce(b,x,y,z,h,rand){
 const c=rand()>.42?0x225166:0x16394c;
 b.pipe([x,y-1,z],[x,y+h*.68,z],.23,.135,4,0x493345);
 for(let i=0;i<3;i++){
  const y0=y+h*(.12+i*.225),rad=h*(.218-i*.035);
  b.pipe([x,y0,z],[x,y0+h*.435,z],rad,0,6,c);
  b.pipe([x,y0+h*.076,z],[x,y0+h*.45,z],rad*.88,0,6,i===2?0xf9fcff:0xd9edff)
 }
}
function tower(b,neon,p,d,i,rand){
 const w=10+rand()*6,h=9+rand()*27,sign=Math.sign(d);
 const xyz=(u,v,r=0)=>{const a=side(p,d+sign*r,v);return [a[0]+u*Math.cos(p.a),a[1],a[2]+u*Math.sin(p.a)]};
 const wall=[0x272346,0x223151,0x372c56,0x432952][Math.floor(rand()*4)];
 const accent=[0xff37a3,0x64edff,0xb47cff,0xff9951][Math.floor(rand()*4)];
 b.box(...xyz(0,h/2-3,4),w,h+6,8,wall,p.a);
 b.box(...xyz(-1,h+.7,4),w*.52,1.4,4,wall,p.a);
 const face=(u,v,w,h,c)=>neon.quad(xyz(u,v,-.055),xyz(u+w,v,-.055),xyz(u+w,v+h,-.055),xyz(u,v+h,-.055),c);
 for(let y=1.35;y<h-2;y+=3){
  for(let j=0;j<4;j++){
   const lit=rand();
   if(lit>.28)face((j-1.91)*w*.245,y,w*.18,.95,lit>.86?accent:lit>.66?0xf9c47a:0x58537a)
  }
 }
 face(-w/2,.56,w,.17,accent);
 face(-w/2,h-.27,w,.24,accent);
 if(i%32===0){
  face(w/2-.35,0,.24,h,accent);
  neon.box(...xyz(-w*.39,6,-.41),1.18,5.4,.76,0x140e35,p.a);
  for(let j=0;j<6;j++)neon.box(...xyz(-w*.39,4+j*.81,-.83),.77,.4,.1,accent,p.a)
 }
}
export function landscape(id,b,lit,i,p,q,sign,rand){
 const start=(u,h=0)=>side(p,sign*u,h),end=(u,h=0)=>side(q,sign*u,h);
 const ground=(d1,y1,d2,y2,c)=>b.quad(start(d1,y1),end(d1,y1),end(d2,y2),start(d2,y2),c);
 if(id===1){
  ground(10,-.1,21,-.57,0xffc478);ground(21,-.57,35,-2.5,0xe89c5b);
  if(i%28===0&&(sign<0||i>270)&&rand()>.29)mesa(b,...start(19+rand()*5,-1.7),7+rand()*18,rand);
  if(i%14===0){
   const [x,y,z]=start(11.9+rand()*2.2,-.25),h=1+rand()*2.5;
   if(rand()>.36){
    const c=0x407456;
    b.pipe([x,y,z],[x,y+h,z],.17,.13,6,c);
    for(const s of [-1,1]){
     const a=y+h*(s>0?.51:.28);
     b.pipe([x,a,z],[x+s*.43,a+.1,z],.11,.12,5,c);
     b.pipe([x+s*.43,a+.1,z],[x+s*.43,a+h*.38,z],.12,.096,5,c)
    }
   }else b.pipe([x,y-.21,z],[x+.48,y+.56,z],1.2,.7,5,0xce6539)
  }
  if(i%270===60){
   b.pipe(start(14,-2),start(11,10),4.6,3,7,0xc35934);
   b.pipe(start(11,9),start(0,12),2.56,2,7,0xdb7743);
   b.pipe(start(11,11),start(0,13),2.1,1.82,7,0xff9856)
  }
 }else if(id===2){
  const high=Math.sin(i*.012)*sign>.05;
  ground(10,-.1,16,high?4.7:1.6,0xeafaff);ground(16,high?4.7:1.6,25,-2,0xbdd2e3);
  if(i%10===0){
   spruce(b,...start(14+rand()*3,high?2.5:.6),4+rand()*8,rand);
   if(i%20===0)spruce(b,...start(19+rand()*4,1),7+rand()*6,rand)
  }
  if(high&&i%22===0){
   b.pipe(start(21,-1),start(19,8),7,3.8,5,0x66788c);
   b.pipe(start(19,7.56),start(19,9.1),4.24,2.4,5,0xe9f8ff)
  }
  if(i%18===0){
   b.box(...start(9.4,1.09),.1,2.2,.12,0xff5322,p.a);
   lit.box(...start(9.4,2.12),.14,.36,.15,0xffffee,p.a)
  }
 }else{
  ground(10,-.12,26,-.32,0x26263f);
  const bridge=i>=48&&i<176||i>=890&&i<1032;
  const accent=sign>0?0xff388c:0x30ddff;
  lit.quad(start(8.67,.76),end(8.67,.76),end(8.67,.85),start(8.67,.85),accent);
  if(!bridge&&i%16===0)tower(b,lit,p,sign*(12+rand()*4),i,rand);
  if(i%32===0){
   b.pipe(start(10,0),start(10,6.6),.155,.109,5,0x0b1536);
   lit.pipe(start(10,6.55),start(7.5,6.55),.087,.087,4,0xc3eeff)
  }
  if(bridge&&i%16===0){
   b.box(...start(9.95,6),.45,12,.54,0x362653,p.a);
   b.box(...start(5,11.86),.5,.48,10.05,0x362653,p.a);
   lit.pipe(start(9.62,.21),start(9.62,8),.09,.09,4,accent);
   lit.pipe(start(9.62,8),start(6.12,11.54),.09,.09,4,accent);
   lit.pipe(start(6.12,11.54),start(0,11.54),.09,.09,4,accent)
  }
 }
}
