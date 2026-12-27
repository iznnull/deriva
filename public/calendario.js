// Las fechas del calendario se calculan en Madrid, incluso durante cambios de hora.
const madrid=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Madrid',year:'numeric',month:'2-digit',day:'2-digit'});
export function calendario(now=new Date()){
 const day=madrid.format(now),n=Date.parse(day+'T00:00:00Z')/86400000;
 const monday=n-(n+3)%7;
 return {day,week:new Date(monday*86400000).toISOString().slice(0,10),track:n%4,car:n%5}
}
export function parseGoal(value){
 const match=/^([0-3])\.([0-4])\.([1-9]\d{0,7})$/.exec(value);
 return match?{track:+match[1],car:+match[2],goal:+match[3]}:null
}
