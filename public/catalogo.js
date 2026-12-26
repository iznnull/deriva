// Límites en m/s, aceleración en m/s² y escala de la carrocería.
export const garage=[
 {name:'Sol GT',style:'Equilibrado',color:'#ffca21',max:43,power:12.5,steer:1,slip:1,grip:3.85,pitch:1,size:[1,1,1]},
 {name:'Chispa RS',style:'Ágil',color:'#ff493d',max:40.5,power:15.5,steer:1.16,slip:.89,grip:4.7,pitch:1.14,size:[.935,1,.855]},
 {name:'Trueno V8',style:'Velocidad',color:'#e4eeff',max:49,power:11.2,steer:.96,slip:.97,grip:3.65,pitch:.73,size:[1.045,1,1.08]},
 {name:'Víbora R',style:'Derrape',color:'#ce78ff',max:45,power:13.6,steer:1.055,slip:1.21,grip:2.86,pitch:1.06,size:[1.045,1,.99]},
 {name:'Rayo X',style:'Extremo',color:'#b8ff29',max:60,power:17.5,steer:1.08,slip:1.02,grip:4.15,pitch:1.23,size:[1.08,.96,1.055]}
];
export const circuits=[
 {name:'Costa Brava',type:'Costas',detail:'Curvas enlazadas',fog:0xf8a59c},
 {name:'Tabernas',type:'Desierto',detail:'Rectas largas',fog:0xffc18b,
  path:[[0,0],[150,0],[280,-5],[375,-44],[438,-129],[428,-209],[350,-271],[270,-276],[198,-244],[126,-243],[58,-295],[-52,-388],[-185,-407],[-320,-391],[-416,-324],[-447,-238],[-413,-141],[-352,-102],[-244,-103],[-151,-27],[-86,0]]},
 {name:'Pirineos',type:'Montaña',detail:'Curvas cerradas',fog:0xb8deff,
  path:[[0,0],[82,0],[156,-32],[223,-18],[282,19],[337,-3],[358,-63],[317,-113],[234,-123],[181,-161],[192,-222],[249,-246],[326,-245],[359,-302],[321,-368],[252,-382],[166,-338],[101,-335],[22,-393],[-69,-398],[-145,-345],[-231,-345],[-283,-282],[-243,-222],[-173,-214],[-93,-263],[-35,-238],[-29,-180],[-81,-130],[-176,-125],[-237,-66],[-216,-11],[-145,13],[-76,-8]]},
 {name:'Barcelona',type:'Noche',detail:'Noche urbana',fog:0x503576,
  path:[[0,0],[106,0],[181,-6],[211,-56],[216,-140],[270,-174],[351,-179],[395,-229],[393,-306],[348,-356],[240,-360],[167,-322],[82,-320],[-29,-360],[-139,-357],[-200,-317],[-200,-245],[-152,-210],[-63,-205],[-20,-164],[-58,-118],[-211,-111],[-251,-70],[-218,-9],[-118,0]]}
];
