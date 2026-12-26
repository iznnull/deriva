import {garage} from './catalogo.js?v=10';
import * as T from './motor.js';
import {Batch,matte,plain,surface,fadeSpot,plane} from './malla.js';
import {side,PI} from './fisica.js?v=10';
const rubber=0x171629,ink=0x101326,silver=0xd2d8e6,orange=0xff830b;
function wheel(sign,id){
 let b=new Batch(),d=sign;
 b.pipe([-.135,0,0],[.135,0,0],.356,.356,24,rubber);
 b.pipe([d*.115,0,0],[d*.14,0,0],.315,.295,24,0x211e31);
 b.pipe([d*.14,0,0],[d*.15,0,0],.262,.253,24,0xe5e7ee);
 b.pipe([d*.15,0,0],[d*.153,0,0],.231,.231,24,0x303141);
 b.pipe([d*.154,0,0],[d*.17,0,0],.068,.068,12,silver);
 const spokes=[6,10,5,7,9][id];
 for(let i=0;i<spokes;i++){
  const t=i*PI*2/spokes;
  b.pipe([d*.165,0,0],[d*.16,.244*Math.cos(t),.244*Math.sin(t)],.048,id===2?.055:.031,5,[0xfff9df,0xfffaeb,0xb6c1cf,0xffbd63,0xc0ff42][id])
 }
 b.pipe([d*.17,0,0],[d*.176,0,0],.038,.038,8,ink);
 return b.mesh(matte)
}
export function coupe(rival=false,id=0){
 const gt=id===0,hatch=id===1,v8=id===2,low=id===3,rayo=id===4;
 const size=garage[id].size;
 const pipes=rayo?[-.82,-.615,.615,.82]:hatch?[.69]:v8?[-.71,.71]:low?[-.125,.125]:[-.78,-.59];
 const car=new T.Group(),chassis=new T.Group(),wheels=[];
 car.add(chassis);
 const paint=new Batch(),trim=new Batch(),light=new Batch(),shine=new Batch();
 const gloss=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,shininess:30,specular:0x634429});
 // Perfiles sucesivos del capó, pasos de rueda, puertas y maletero.
 const sections=[[-2.25,.875,.62],[-2.12,.972,.73],[-1.53,1.017,.80],[-.91,.956,.845],[-.73,.941,.85],[.52,.958,.882],[1.24,1.034,.918],[1.7,1.035,.922],[2.11,.976,.894],[2.2,.913,.838]];
 if(v8){
  for(const a of sections){if(a[0]<-.95){a[1]=.974;a[2]=.84}if(a[0]>1.68){a[1]=.99;a[2]=.944}}
 }
 if(low){
  for(const a of sections){if(a[0]<-1.6)a[2]=.585}
 }
 if(rayo){
  for(const a of sections){if(a[0]<-1.6)a[2]=.57;if(a[0]>.7)a[1]+=.04}
 }
 const band=[[-.075,.135],[-.013,.24],[0,.32],[.004,.565],[-.006,.671],[-.018,.71],[-.067,0],[-.145,.019]];
 function pts(sec,k,d){
  const [z,w,h]=sec,[o,v]=band[k];return [(w+o)*d,k<6?v:h+v,z]
 }
 for(let i=1;i<sections.length;i++){
  const a=sections[i-1],b=sections[i];
  for(let d of [-1,1]){
   for(let j=0;j<band.length-1;j++){
    const c=[0x99501a,0xffab0b,0xffbf02,0xffd21e,0xffac05,0xffd21e,0xffe45a][j];
    paint.quad(pts(a,j,d),pts(b,j,d),pts(b,j+1,d),pts(a,j+1,d),c)
   }
  }
  paint.quad(pts(a,7,1),pts(b,7,1),pts(b,7,-1),pts(a,7,-1),0xffcf0c);
 }
 for(let sec of [sections[0],sections.at(-1)])for(let k=0;k<band.length-1;k++)paint.quad(pts(sec,k,1),pts(sec,k,-1),pts(sec,k+1,-1),pts(sec,k+1,1),k<2?0xcc6806:0xffb300);
 trim.box(0,.15,0,1.82,.14,4.35,ink);
 // Cristal, montantes y techo.
 const axle=rayo?[[-1.385,.805,.838],[-.38,.648,1.173],[.27,.64,1.195],[1.51,.794,.949]]:
 hatch?[[-1,.84,.83],[-.17,.73,1.56],[1.45,.745,1.56],[2.125,.889,.934]]:
 v8?[[-.87,.843,.85],[-.15,.735,1.315],[.69,.75,1.315],[1.58,.886,.964]]:
 low?[[-1.42,.854,.809],[-.27,.684,1.19],[.48,.67,1.196],[1.344,.802,.95]]:[
 [-.935,.802,.848],[-.17,.679,1.322],[.68,.66,1.343],[1.526,.84,.932]];
 const top=(j,d)=>[axle[j][1]*d,axle[j][2],axle[j][0]];
 for(let j=0;j<3;j++){
  const win=(j===1?paint:trim);win.quad(top(j,1),top(j,-1),top(j+1,-1),top(j+1,1),j===1?0xffcd06:j===0?0x243650:0x171d36);
 }
 if(gt)for(let j=1;j<=6;j++){
  const z=.70+j*.11,y=1.343-(z-.68)*.486+.004,w=.642+.193*(z-.68);
  trim.box(0,y,z,w*2,.007,.012,0x3f435c)
 }
 if(gt)trim.quad([-.66,1.34,.71],[.66,1.34,.71],[.69,1.27,.85],[-.69,1.27,.85],0x526388);
 for(let d of [-1,1]){
  const pt=(x,y,z)=>[x*d,y,z];
  trim.quad(top(0,d),top(1,d),top(2,d),top(3,d),0x17233b);
  if(gt)trim.tri(pt(.805,.85,-.91),pt(.672,1.316,-.19),pt(.8,.937,-.5),0x436682);
  paint.pipe(top(0,d),top(1,d),.052,.044,6,0xffb020);paint.pipe(top(1,d),top(2,d),.041,.039,6,0xffe240);
  paint.tri(top(2,d),pt(.862,.899,axle[2][0]+.1),top(3,d),0xffae0d);
  if(hatch){
   paint.pipe(pt(.83,.88,1.13),pt(.73,1.51,1.13),.04,.04,5,0xffca18);
   light.quad(pt(1.002,.316,-.9),pt(1.002,.32,.82),pt(1.009,.61,.8),pt(1.009,.426,-.89),0xfff8ea)
  }
  if(low){
   trim.quad(pt(1.014,.36,.19),pt(1.038,.33,.92),pt(1.056,.739,.9),pt(1.016,.61,.6),ink)
  }
  paint.pipe(top(2,d),top(3,d),.046,.075,6,0xffd224);
  trim.pipe(pt(.83,.865,.375),pt(axle[2][1],axle[2][2],hatch?.44:.327),.047,.042,4,ink);
  trim.pipe(pt(.82,.85,-.875),pt(.84,.898,.77),.022,.025,5,ink);
  trim.box(.943*d,.72,.35,.045,.042,.17,ink);
  trim.box(.94*d,.934,-.617,.233,.06,.076,ink);paint.box(1.076*d,.961,-.65,.21,.115,.155,0xffb500);trim.box(1.076*d,.963,-.56,.198,.087,.021,0x20243d);
  trim.box(.973*d,.188,0,.117,.086,1.93,ink);paint.box(.984*d,.26,0,.068,.064,1.87,orange);
  for(let i=0;i<3;i++)trim.quad(pt(.978,.33,.15+.17*i),pt(.983,.33,.236+.17*i),pt(.968,.59,.42+.17*i),pt(.96,.59,.32+.17*i),0x232439);
  for(let z of [-1.416,1.381]){
   const anchor=new T.Group();anchor.position.set(d*.947,.354,z);const wh=wheel(d,id);wh.scale.z=1/size[2];anchor.add(wh);car.add(anchor);wheels.push({anchor,wh,z});
   const arch=(a,r,w)=>pt(w,.352+Math.cos(a)*r,z+Math.sin(a)*r);
   for(let j=-9;j<9;j++){
    let a=j*.207,b=a+.207;
    trim.quad(arch(a,.36,1.069),arch(b,.36,1.069),arch(b,.408,1.075),arch(a,.408,1.075),ink);
    paint.quad(arch(a,.408,1.076),arch(b,.408,1.076),arch(b,.481,1.004),arch(a,.481,1.004),0xffbf0a)
   }
  }
  if(rayo){
   trim.quad(pt(1.014,.29,-.25),pt(1.088,.295,.955),pt(1.097,.803,.985),pt(1.04,.63,.54),ink);
   light.pipe(pt(1.036,.32,-.65),pt(1.092,.32,.73),.023,.022,5,0xcdff4d);
   trim.pipe(pt(.469,.917,1.66),pt(.615,1.233,2.025),.066,.037,5,ink);
   trim.box(d*1.059,1.217,2.03,.047,.227,.435,ink);
   paint.box(d*1.086,1.27,2.03,.018,.036,.41,0xffcf0c);
   trim.box(d*.915,.156,-2.015,.335,.078,.558,ink);
  }
  // Soportes, aletas y detalles del paragolpes.
  if(gt){
  trim.box(.67*d,1.041,1.87,.052,.25,.16,0x202136);
  trim.box(.948*d,1.197,1.934,.044,.18,.373,ink);
  trim.box(.948*d,1.233,1.934,.047,.021,.34,silver);
  }
  if(v8){
   // Franjas del capó, techo y tapa posterior.
   for(const [z1,z2,y1,y2] of [[-2.24,-.928,.866,.875],[-.15,.69,1.324,1.324],[1.58,1.7,.974,.978],[1.7,2.185,.978,.978]]){
    trim.quad(pt(.04,y1,z1),pt(.29,y1,z1),pt(.29,y2,z2),pt(.04,y2,z2),0x1b2441)
   }
   trim.box(d*.171,.875,2.215,.25,.193,.022,0x1b2441)
  }
  if(low){
   trim.pipe(pt(.58,.924,1.652),pt(.69,1.283,2.016),.058,.044,5,ink);
   trim.box(.999*d,1.275,2.004,.046,.262,.44,ink);
   light.box(1.023*d,1.28,2.004,.007,.06,.37,0xf772ff)
  }
  light.box(.77*d,.325,2.214,.211,.041,.018,0xf23329);
  trim.box(.952*d,.653,2.065,.047,.134,.21,0x481930);
  trim.box(.908*d,.348,2.125,.094,.084,.085,ink);
  trim.box(.6*d,.545,-2.253,.5,.136,.04,ink);light.box(.6*d,.55,-2.286,.47,.09,.04,0xfffbdf)
 }
 if(hatch){
  trim.box(0,1.576,1.59,1.657,.083,.46,ink);
  shine.box(0,1.56,1.824,.814,.045,.02,0xff2a1a);
  paint.box(0,.874,2.113,1.793,.168,.192,0xffbc02);
  trim.box(0,.966,2.094,1.676,.053,.138,ink)
 }
 if(v8){
  trim.box(0,.888,-1.34,.66,.095,.64,0x191b2e);
  trim.box(0,.987,2.02,1.947,.073,.195,0x191b2e);
  trim.box(0,.563,-2.253,1.92,.454,.095,ink);
  for(const x of [-.792,-.55,.55,.792]){
   trim.pipe([x,.62,-2.29],[x,.62,-2.325],.118,.114,16,silver);
   light.pipe([x,.62,-2.325],[x,.62,-2.34],.085,.085,14,0xfff0cc)
  }
 }
 if(low){
  trim.box(0,1.29,1.999,2.019,.063,.335,ink);
  light.box(0,1.303,2.173,1.97,.016,.015,0xe765ff);
  trim.box(0,.946,1.596,1.5,.044,.596,ink);
  for(let i=0;i<5;i++)paint.box(0,.977,1.375+i*.107,1.37,.026,.037,0xffc90c)
 }
 if(gt){
 trim.box(0,1.168,1.91,1.895,.05,.302,0x171a2b);
 trim.box(0,1.196,2.063,1.896,.018,.024,0x4d4a56);
 }
 if(rayo){
  trim.box(0,1.22,2.018,2.13,.052,.325,ink);
  light.box(0,1.248,2.18,2.117,.021,.022,0xcaff44);
  trim.box(0,.964,1.826,1.41,.054,.64,ink);
  for(let i=0;i<5;i++)trim.box(0,.993,1.56+i*.117,1.33,.026,.065,0x424652);
  trim.quad([-.26,1.18,-.38],[.26,1.18,-.38],[.26,1.204,.27],[-.26,1.204,.27],ink);
  trim.box(0,.69,2.237,1.86,.307,.041,ink);
 }
 if(gt||low)trim.box(0,.884,2.135,1.812,.055,.116,0x281e28);
 if(!hatch)trim.box(0,.681,2.209,1.85,low?.206:.255,.045,0x20182a);
 trim.box(0,.458,2.211,.84,.244,.041,0x8c4a0d);
 trim.box(0,.254,2.227,1.77,.028,.03,ink);
 trim.box(0,.172,2.184,1.849,.148,.135,ink);
 trim.box(0,.122,2.24,1.868,.044,.167,0x090e18);
 for(let i=-3;i<=3;i++)trim.box(i*.152,.13,2.29,.033,.116,.16,0x202336);
 for(let x of pipes){
  trim.pipe([x,.196,2.18],[x,.196,2.343],.087,.093,16,silver);
  trim.pipe([x,.196,2.344],[x,.196,2.35],.071,.071,16,ink)
 }
 for(let d of [-1,1]){
  if(hatch){
   trim.box(d*.794,.722,2.22,.209,.483,.077,ink);
   shine.box(d*.794,.778,2.271,.165,.31,.033,0xff251a);
   light.box(d*.794,.566,2.271,.16,.063,.033,0xffdfae)
  }else if(v8){
   for(let j=0;j<3;j++){
    const u=d*(.419+j*.168);
    light.box(u,.678,2.248,.124,.227,.028,0x881b2e);
    shine.box(u,.678,2.267,.074,.201,.02,0xff2f26)
   }
  }else if(rayo){
   for(let j=0;j<3;j++){
    const x=.34+j*.207;
    shine.quad([d*x,.602,2.267],[d*(x+.104),.602,2.267],[d*(x+.195),.773,2.267],[d*(x+.086),.773,2.267],0xff1744)
   }
   shine.box(d*.464,.785,2.27,.923,.028,.018,0xff2648)
  }else if(low){
   shine.box(d*.438,.68,2.261,.88,.046,.024,0xff174b);
   shine.box(d*.706,.605,2.254,.34,.026,.02,0xff343e)
  }else{
  for(let i=0;i<2;i++){
   const x=d*(.496+i*.28);
   light.box(x,.674,2.24,.27,.155,.037,0xb3122b);
   for(let j of [-1,1])shine.box(x,.681+j*.038,2.265,.249,.029,.015,0xff322c);
   light.box(x,.736,2.266,.256,.012,.014,0xffb05a)
  }
  light.box(d*.291,.685,2.254,.099,.139,.014,0xfac7a2);
  }
  trim.box(.639*d,.43,2.23,.37,.017,.024,0xffdb55)
 }
 light.box(0,.68,2.256,.108,.028,.024,0xd7d8f7);
 const license=surface(256,80,g=>{
  g.fillStyle='#101624';g.fillRect(0,0,256,80);g.strokeStyle='#ffcb31';g.lineWidth=5;g.strokeRect(4,4,248,72);
  g.fillStyle='#fff4c9';g.font='900 italic 53px sans-serif';g.textAlign='center';g.fillText(rival?'RIVAL':'DERIVA',128,60)
 });
 const plate=plane(license,.665,.198);plate.position.set(0,.45,2.25);chassis.add(plate);
 if(!gt&&!rival){
  const tone=new T.Color([0xffc208,0xff2b21,0xecf5ff,0xa239ef,0xaeff12][id]);
  gloss.specular.setHex([0x634429,0x782521,0x526783,0x662273,0x569b54][id]);
  for(let i=0;i<paint.rgb.length;i+=3){
   const f=.24*paint.rgb[i]+1.19*paint.rgb[i+1];
   paint.rgb[i]=tone.r*f;paint.rgb[i+1]=tone.g*f;paint.rgb[i+2]=tone.b*f
  }
 }
 if(rival){
  // La carrocería usa los mismos relieves en una librea azul eléctrico.
  for(let i=0;i<paint.rgb.length;i+=3){
   const lum=paint.rgb[i]*.32+paint.rgb[i+1]*.68;
   paint.rgb[i]=.008*lum;paint.rgb[i+1]=.61*lum;paint.rgb[i+2]=Math.min(1,lum*1.72)
  }
  gloss.specular.setHex(0x244662);
  if(gt)for(let side of [-1,1]){
   const x=side*.128;
   light.quad([x-.087,1.328,-.16],[x+.087,1.328,-.16],[x+.087,1.35,.67],[x-.087,1.35,.67],0xf1ffff);
   light.box(x,1.199,1.914,.173,.01,.28,0x24d3ff)
  }
 }
 car.scale.set(...size);
 const glow=shine.mesh(plain.clone());chassis.add(trim.mesh(matte),paint.mesh(gloss),light.mesh(plain),glow);
 const spot=fadeSpot(true);
 const flares=[-1,1].map(d=>{
  const m=new T.SpriteMaterial({map:spot,color:0xff1814,blending:T.AdditiveBlending,transparent:true,opacity:.26,depthWrite:false});
  const spr=new T.Sprite(m);spr.scale.set(1.39,.51,1);spr.position.set(d*.635,.69,2.33);chassis.add(spr);return m
 });
 const shadow=plane(fadeSpot(),3.18,6.1);shadow.position.set(.03,.033,.08);shadow.rotation.x=-PI/2;shadow.material.color.setHex(0x08091d);shadow.material.opacity=.93;car.add(shadow);
 const base=plane(fadeSpot(),2.6,4.2);base.position.set(0,.042,1.15);base.rotation.x=-PI/2;base.material.color.setHex(0x160d22);base.material.opacity=.8;car.add(base);
 const flames=[];
 if(!rival){
  const jet=surface(32,64,g=>{
   const grad=g.createLinearGradient(0,0,0,64);
   grad.addColorStop(0,'#ffffff');grad.addColorStop(.45,'#75eaff');grad.addColorStop(1,'#197aff00');
   g.fillStyle=grad;g.beginPath();g.moveTo(1,0);g.lineTo(31,0);g.lineTo(16,64);g.fill()
  });
  for(const x of pipes){
   const flame=plane(jet,.195,.83);flame.visible=false;flame.rotation.x=-1.52;
   flame.position.set(x,.196,2.75);chassis.add(flame);flames.push(flame)
  }
 }
 function update(c,dt){
  for(const flame of flames){
   flame.visible=c.boost>0&&!c.braking;
   flame.scale.y=.8+.36*Math.sin(91*c.elapsed);flame.position.z=2.35+flame.scale.y*.414
  }
  const p=c.frame,r=c.dir+c.slip;
  car.position.set(...side(p,c.offset,.018));
  car.rotation.set(0,-p.a-r-PI/2,0,'YXZ');
  car.rotation.x=p.slope*Math.cos(r);
  car.rotation.z=-p.slope*Math.sin(r);
  chassis.rotation.z=c.roll;chassis.rotation.x=-.018*(+c.braking);chassis.position.y=.006*Math.sin(c.s*1.52);
  for(const w of wheels){
   w.wh.rotation.x-=c.v*dt/.355;
   if(w.z<0)w.anchor.rotation.y=-.31*c.wheel+.74*c.slip
  }
  glow.material.color.setScalar(c.braking?3:1);
  flares.forEach(m=>m.opacity=c.braking?.89:.28)
 }
 return {car,update}
}
