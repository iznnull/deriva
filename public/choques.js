import {at,side,clamp,delta} from './fisica.js?v=10';

// Rectángulos orientados en el plano de la carretera. La carrocería puede
// estar girada respecto a la velocidad en pleno derrape.

function body(car){
 const a=car.frame.a+car.dir+car.slip,cos=Math.cos(a),sin=Math.sin(a);
 const [x,y,z]=side(car.frame,car.offset,.54);
 return {x,y,z,cos,sin,length:car.halfLength,width:car.halfWidth}
}
function radius(b,nx,nz){
 return b.length*Math.abs(nx*b.cos+nz*b.sin)+b.width*Math.abs(nz*b.cos-nx*b.sin)
}
function overlap(a,b){
 const dx=b.x-a.x,dz=b.z-a.z;
 let depth=Infinity,nx=0,nz=0;
 for(const [x,z] of [[a.cos,a.sin],[-a.sin,a.cos],[b.cos,b.sin],[-b.sin,b.cos]]){
  const gap=dx*x+dz*z;
  const amount=radius(a,x,z)+radius(b,x,z)-Math.abs(gap);
  if(amount<=0)return null;
  if(amount<depth){
   depth=amount;
   nx=gap<0?-x:x;nz=gap<0?-z:z
  }
 }
 // Punto medio de la zona compartida por las dos caras.
 const u=dx*-nz+dz*nx,wa=radius(a,-nz,nx),wb=radius(b,-nz,nx);
 const t=(Math.max(-wa,u-wb)+Math.min(wa,u+wb))*.5;
 const r=radius(a,nx,nz)-depth*.5;
 return {depth,nx,nz,point:[a.x+nx*r-nz*t,(a.y+b.y)*.5,a.z+nz*r+nx*t]}
}
function move(c,x,z){
 const p=c.frame,dx=Math.cos(p.a),dz=Math.sin(p.a);
 c.s+=(x*dx+z*dz)/(p.scale*(1-p.k*c.offset));
 c.frame=at(c.s);
 c.dir+=delta(p.a,c.frame.a);
 c.offset+=z*dx-x*dz;
 const edge=c.edge();
 c.offset=clamp(c.offset,-edge,edge)
}
function impulse(c,nx,nz,j,loss){
 const a=c.frame.a+c.dir;
 const x=Math.cos(a)*c.v+j*nx,z=Math.sin(a)*c.v+j*nz;
 const dir=clamp(delta(Math.atan2(z,x),c.frame.a),-1.03,1.03);
 // El chasis tarda un instante en seguir el rebote de las ruedas.
 c.slip=clamp(c.slip*.82+(c.dir-dir)*.55,-.84,.84);
 c.dir=dir;c.turn*=.53;c.v=clamp(Math.hypot(x,z)*loss,0,c.spec.max)
}
export function collide(c,other){
 if(Math.abs(c.s-other.s)>9||Math.abs(c.offset-other.offset)>6)return;
 let hit=overlap(body(c),body(other));
 if(!hit)return;
 const {nx,nz,point}=hit;
 const heading=c.frame.a+c.dir,bearing=other.frame.a+other.dir;
 const front=Math.cos(heading)*nx+Math.sin(heading)*nz;
 const relative=front*c.v-(Math.cos(bearing)*nx+Math.sin(bearing)*nz)*other.v;
 const closing=Math.max(0,relative);
 const fresh=c.elapsed-c.lastContact>.28;
 // Impulso de igual magnitud en sentidos opuestos y pérdida por rozamiento.
 if(closing>.04||fresh){
  const j=closing*(fresh?.685:.51)+(fresh?1.32:0);
  const loss=fresh?1-clamp(.024+closing*.005,.024,.135):1;
  impulse(c,nx,nz,-j,loss);impulse(other,nx,nz,j,loss);
  if(fresh){
   const force=clamp(.24+closing*.056,.24,1);
   c.lastContact=other.lastContact=c.elapsed;
   c.crash(force,point,front<-.75?'rear':'contact');
   other.crash(force,point,'contact')
  }
 }
 // Varias pasadas si el guardarraíl impide desplazar a uno de los coches.
 for(let i=0;i<6&&hit;i++){
  const d=hit.depth*.5+.002;
  move(c,-hit.nx*d,-hit.nz*d);move(other,hit.nx*d,hit.nz*d);
  hit=overlap(body(c),body(other))
 }
}
