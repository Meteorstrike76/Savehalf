export type PricePoint={at:number;price:number};
export function sydneyDay(at:number){
 const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'Australia/Sydney',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(at);
 return ['year','month','day'].map(type=>parts.find(p=>p.type===type)!.value).join('-');
}
export function priceRange(points:PricePoint[],from:string,to:string){
 const validDay=(day:string)=>/^\d{4}-\d{2}-\d{2}$/.test(day)&&Number.isFinite(Date.parse(day))&&new Date(day).toISOString().slice(0,10)===day;
 const valid=validDay(from)&&validDay(to)&&from<=to;
 const rows=valid?points.filter(p=>Number.isFinite(p.at)&&Number.isFinite(p.price)&&p.price>0&&sydneyDay(p.at)>=from&&sydneyDay(p.at)<=to).sort((a,b)=>a.at-b.at):[];
 const first=rows[0],last=rows[rows.length-1];
 return {valid,rows,lowest:rows.length?Math.min(...rows.map(p=>p.price)):null,change:rows.length>=2?Math.round((last.price-first.price)*100)/100:null,percent:rows.length>=2?(last.price/first.price-1)*100:null};
}
