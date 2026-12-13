/* Comparable built-up fractions within the same 500 m circle. */
const Expansion=(()=>{
 const M=typeof module==='undefined'?Model:require('./model.js');
 const P=typeof module==='undefined'?Places:require('./places.js');
 const xy=(p,crs)=>P.convert(p,crs,'WGS84');
 function key(p,crs){
   const q=xy(p,crs);
   return 'H'+q.lng.toFixed(5)+'_'+q.lat.toFixed(5);
 }
 function parse(text,allowed,lastYear){
   const [keys,...rows]=M.csvRows(text.replace(/^\uFEFF/,''));
   if(!keys||!['hub_id','source','coverage'].every(k=>keys.includes(k)))throw Error('需要 hub_id、source、coverage 和 b年份 列');
   const cols=keys.filter(k=>/^b\d{4}$/.test(k)&&+k.slice(1)<=lastYear).sort();
   if(cols.length<3||new Set(cols).size!==cols.length)throw Error('至少需要 3 个不同的完整年份');
   const data=new Map(),sources=new Set();
   for(const row of rows){
     const r=Object.fromEntries(keys.map((k,i)=>[k,row[i]]));
     if(!allowed.has(r.hub_id))continue;
     if(data.has(r.hub_id))throw Error('商圈编码重复，请按同一数据源分批导入');
     const number=v=>v!=null&&v.trim()!==''&&Number(v)>=0&&Number(v)<=1?Number(v):null;
     if(r.source)sources.add(r.source);
     if(sources.size>1)throw Error('请勿混用不同遥感产品');
     data.set(r.hub_id,{coverage:number(r.coverage),source:(r.source||'').slice(0,80),
        series:cols.map(k=>[+k.slice(1),number(r[k])])});
   }
   if(!data.size)throw Error('没有匹配当前商圈，请核对城市、茶饮筛选及阈值');
   return data;
 }
 function evaluate(obs,cut){
   const unknown=label=>({label,newArea:null});
   if(!obs)return unknown('扩张年代待核');
   const {series:s,coverage,source}=obs;
   if(!source||coverage==null||coverage<.8||s.length<3||s.some(v=>v[1]==null))return unknown('有效观测不足');
   const end=s.at(-1)[1];
   if(end<.15)return unknown('末期建成比例低');
   // Earliest sustained crossing of half the final built-up fraction.
   let i=s.length-1;
   while(i>0&&s[i-1][1]>=end*.5)i--;
   if(i===0)return {label:s[0][0]+'年或更早',newArea:s[0][0]<cut?false:null};
   const low=s[i-1][0],high=s[i][0],label=(low+1)+'–'+high+'年';
   if(i===s.length-1)return unknown('末期增长待核');
   if(end-s[0][1]<.1)return unknown('增长幅度不足');
   if(s.slice(0,i).some(v=>v[1]>=end*.5))return unknown('时序波动待核');
   return {label,newArea:low>=cut-1?true:high<cut?false:null};
 }
 function demo(i){
   const fractions=[[.05,.13,.38,.51,.57],[.06,.09,.14,.47,.52],[.12,.25,.49,.54,.61],[.02,.04,.11,.25,.31],[.49,.55,.60,.64,.67]];
   return {source:'模拟序列',coverage:1,series:fractions[i%5].map((v,j)=>[2017+j*2,v])};
 }
 function script(hubs,crs,method){
   const points=hubs.map(h=>{const p=xy(h,crs);return [key(h,crs),+p.lng.toFixed(6),+p.lat.toFixed(6)]});
   const dw=method==='DW',years=dw?[2017,2019,2021,2023,2025]:[1990,1995,2000,2005,2010,2015,2020];
   const source=dw?'DynamicWorld_V1':'GHSL_R2023A';
   return [
    '// StreetPulse | Run in the Earth Engine Code Editor. Only WGS84 centres are included.',
    '// '+(dw?'Dynamic World V1, Google/WRI, CC BY 4.0. Contains modified Copernicus Sentinel data 2016–2025.':'EC JRC GHSL GHS-BUILT-S R2023A, Pesaresi & Politis 2023.'),
    'var points = '+JSON.stringify(points)+';',
    'var zones = ee.FeatureCollection(points.map(function(p){',
    '  return ee.Feature(ee.Geometry.Point([p[1],p[2]]).buffer(500,1),{hub_id:p[0],source:"'+source+'"});',
    '}));',
    'var years = '+JSON.stringify(years)+';',
    'var images = years.map(function(y){',
    dw?[
     '  var labels=ee.ImageCollection("GOOGLE/DYNAMICWORLD/V1").filterBounds(zones.geometry().bounds())',
     '    .filterDate((y-1)+"-01-01",(y+1)+"-01-01").select("label");',
     '  var built=labels.map(function(im){return im.eq(6).toFloat()}).mean().gte(0.5);',
     '  return built.updateMask(labels.count().gte(6)).toFloat().rename("b"+y);'
    ].join('\n'):[
     '  return ee.Image("JRC/GHSL/P2023A/GHS_BUILT_S/"+y).select("built_surface")',
     '    .divide(10000).clamp(0,1).toFloat().rename("b"+y);'
    ].join('\n'),
    '});',
    'var stack=images.slice(1).reduce(function(a,b){return a.addBands(b)},images[0]);',
    'var valid=stack.mask().reduce(ee.Reducer.min()).unmask(0,false).rename("coverage");',
    'var out=stack.updateMask(valid).addBands(valid).reduceRegions({',
    '  collection:zones, reducer:ee.Reducer.mean(), crs:"EPSG:6933", scale:'+(dw?10:100)+', tileScale:4',
    '});',
    'Export.table.toDrive({collection:out,description:"StreetPulse_'+source+'",fileFormat:"CSV",',
    '  selectors:["hub_id","source","coverage"].concat(years.map(function(y){return "b"+y}))});'
   ].join('\n');
 }
 return {parse,key,evaluate,demo,script};
})();
if(typeof module!=='undefined')module.exports=Expansion;
