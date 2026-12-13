/* MIT • StreetPulse. Hotel matching and age evidence, independent of the UI. */
const Stays=(()=>{
 const M=typeof module==='undefined'?Model:require('./model.js');
 const P=typeof module==='undefined'?Places:require('./places.js');
 const E=typeof module==='undefined'?Expansion:require('./expansion.js');
 const groups=['华住','首旅如家','锦江'];
 const brands=[
   ['全季酒店',0,'全季'],['汉庭酒店',0,'汉庭'],['桔子酒店',0,'桔子水晶|桔子酒店'],['星程酒店',0,'星程酒店'],
   ['如家酒店',1,'如家'],['如家商旅',1,'如家商旅'],['如家精选',1,'如家精选'],['和颐酒店',1,'和颐'],
   ['锦江之星',2,'锦江之星'],['维也纳酒店',2,'维也纳'],['麗枫酒店',2,'麗枫|丽枫'],['7天酒店',2,'7天|七天']
 ].map(([name,g,pattern])=>({name,group:groups[g],re:new RegExp(pattern,'i')}));
 const yearNow=()=>Number(new Intl.DateTimeFormat('en-US',{year:'numeric',timeZone:'Asia/Shanghai'}).format(new Date()));
 function num(v){
   if(v==null||!String(v).trim())return NaN;
   return Number(v);
 }
 function year(v,now){
   const input=String(v??'').trim().match(/^(\d{4})(?:年|[-/.]\d{1,2}(?:[-/.]\d{1,2})?(?:T.*| .*)?)?$/);
   const n=input?Number(input[1]):NaN;
   return Number.isInteger(n)&&n>=1800&&n<=now?n:null;
 }
 const short=(v,n=100)=>String(v??'').trim().slice(0,n);
 function groupFor(name,group){
   if(/首旅|如家/.test(group))return groups[1];
   if(/华住/.test(group))return groups[0];
   if(/锦江/.test(group))return groups[2];
   return brands.find(b=>b.re.test(name))?.group||'其他';
 }
 function normalize(rows,from,to,now=yearNow()){
   if(rows.length>10000)throw Error('酒店数据请分批导入，每批不超过一万行');
   const hotels=[],seen=new Set();let bad=0,duplicates=0;
   for(const row of rows){
     const name=short(row.name||row['酒店名称']||row['名称']),address=short(row.address||row['地址'],180);
     const raw={lng:num(row.lng??row.lon??row['经度']),lat:num(row.lat??row['纬度'])};
     const crs=short(row.crs||row['坐标系']||from).toUpperCase();
     if(!name||!Number.isFinite(raw.lng+raw.lat)||Math.abs(raw.lng)>180||Math.abs(raw.lat)>85||!['WGS84','GCJ-02'].includes(crs)){bad++;continue}
     const {lng,lat}=P.convert(raw,crs,to);
     const key=name.replace(/\s/g,'')+'|'+lng.toFixed(5)+'|'+lat.toFixed(5);
     if(seen.has(key)){duplicates++;continue}
     seen.add(key);
     const opened=year(row.opened||row['开业年份']||row.firstOpeningDate,now);
     const refreshed=year(row.renovated||row['翻新年份']||row['装修年份']||row.overhaulTime,now);
     const built=year(row.built||row['竣工年份']||row.whenBuilt,now);
     hotels.push({name,lng,lat,address,group:groupFor(name,row.group||row['集团']),opened,renovated:refreshed,
       built,
       source:short(row.source||row['年份来源'],200),id:short(row.id||row['高德ID'])});
   }
   if(!hotels.length)throw Error('未识别有效酒店，请检查名称、坐标和坐标系');
   return {hotels,bad,duplicates};
 }
 function parse(text,from,to){
   const t=text.replace(/^\uFEFF/,'').trim();
   let rows;
   if(t.startsWith('{')){
     const geo=JSON.parse(t);
     if(!Array.isArray(geo.features))throw Error('需要 GeoJSON 点图层');
     rows=geo.features.map(f=>f?.geometry?.type==='Point'?{...f.properties,lng:f.geometry.coordinates[0],lat:f.geometry.coordinates[1]}:{});
   }else{
     const [keys,...values]=M.csvRows(t);
     if(!keys)throw Error('酒店文件为空');
     rows=values.map(v=>Object.fromEntries(keys.map((k,i)=>[k,v[i]])));
   }
   return normalize(rows,from,to);
 }
 function teaHubs(shops,min=5){
   return M.peaks(shops.filter(p=>M.brands[p.id].type==='茶饮'),min,false);
 }
 function pair(hotels,hubs,box){
   const result=[];
   for(const hotel of hotels){
     if(box&&!M.inside(hotel,box))continue;
     let hub,distance=Infinity;
     for(const h of hubs){
       const d=M.distance(hotel,h);
       if(d<distance){distance=d;hub=h}
     }
     if(hub)result.push({hotel,hub,distance:distance*1000});
   }
   return result;
 }
 const defaults={radius:1000,limit:3,age:'opened',group:'全部',district:2018,min:5};
 function describe(pair,opts,now){
   const {hotel:h,hub}=pair;
   const conflict=!!(h.opened&&h.renovated&&h.renovated<h.opened||h.built&&[h.opened,h.renovated].some(y=>y&&y<h.built));
   const field=opts.age;
   const date=conflict?null:h[field],age=date?now-date:null;
   const label={renovated:'翻新',opened:'开业',built:'竣工'}[field];
   const area=E.evaluate(hub.expansion,opts.district||2018),district=area.label;
   const areaOK=!opts.district||area.newArea===true;
   const excluded=opts.district&&area.newArea===false||age!==null&&age>opts.limit;
   const status=excluded?'不符':areaOK&&age!==null?'符合':'待核';
   return {...pair,age,date,label,conflict,district,areaOK,status};
 }
 function analyse(pairs,opts,now=yearNow()){
   const list=pairs.filter(p=>p.distance<=opts.radius&&(opts.group==='全部'||p.hotel.group===opts.group))
     .map(p=>describe(p,opts,now)).filter(p=>p.status!=='不符');
   list.sort((a,b)=>Number(b.status==='符合')-Number(a.status==='符合')||
     Number(b.areaOK)-Number(a.areaOK)||
     (a.age??Infinity)-(b.age??Infinity)||(opts.age==='opened'?(b.hotel.renovated||0)-(a.hotel.renovated||0):0)||
     a.distance-b.distance||b.hub.total-a.hub.total);
   return list;
 }
 function demo(hubs,now=yearNow()){
   const examples=[['全季酒店',6,1],['如家商旅',2,null],['锦江之星',3,null],['汉庭酒店',null,null],['维也纳酒店',1,null],['如家精选',8,2],['星程酒店',9,6],['麗枫酒店',2,null],['桔子酒店',4,1]];
   if(!hubs.length)return [];
   return examples.map(([brand,start,last],i)=>{
     const hub=hubs[i%hubs.length],p=M.offset(hub,.21*Math.cos(i*2)*((i%3)+1),.34*Math.sin(i*2));
     return {...p,name:brand+' · 模拟店 '+(i+1),group:groupFor(brand,''),address:'虚构示例，请勿用于预订',
       opened:start?now-start:null,renovated:last?now-last:null,built:start?now-start-2:null,source:'模拟年份'};
   });
 }
 return {brands,groups,defaults,yearNow,parse,normalize,teaHubs,pair,analyse,demo,describe};
})();
if(typeof module!=='undefined')module.exports=Stays;
