/* MIT • StreetPulse. WGS84, distances in km. */
const Model = (() => {
  const brands = [
    ['蜜雪冰城','茶饮',7,'#ed2435','mixue|蜜雪冰城'],
    ['正新鸡排','小吃',null,'#ffcd22','正新鸡排|正新雞排|zhengxin'],
    ['瑞幸咖啡','咖啡',13,'#1150b3','瑞幸|luckin'],
    ['古茗','茶饮',14,'#183f35','古茗|goodme'],
    ['茶百道','茶饮',15,'#1675d4','茶百道|chabaidao|cha panda|chapanda'],
    ['霸王茶姬','茶饮',18,'#a62429','霸王茶姬|chagee'],
    ['星巴克','咖啡',31,'#00764c','星巴克|starbucks'],
    ['喜茶','茶饮',19,'#202322','喜茶|heytea'],
    ['库迪咖啡','咖啡',11,'#d83628','库迪|cotti'],
    ['沪上阿姨','茶饮',14,'#eb6f37','沪上阿姨'],
    ['奈雪的茶','茶饮',22,'#84ac28','奈雪|nayuki'],
    ['益禾堂','茶饮',10,'#963937','益禾堂'],
    ['书亦烧仙草','茶饮',12,'#ce2c31','书亦|書亦'],
    ['Manner','咖啡',17,'#603b28','manner'],
    ['一点点','茶饮',13,'#499350','一点点|一點點|1点点|1點點']
  ].map(([name,type,price,color,pattern],id)=>({name,type,price,color,pattern,id,re:new RegExp(pattern,'i')}));
  const rad=Math.PI/180, km=6371.0088*rad;
  const distance=(a,b)=>Math.hypot((a.lng-b.lng)*Math.cos((a.lat+b.lat)*rad/2),a.lat-b.lat)*km;
  const offset=(p,x,y)=>({lat:p.lat+y/km,lng:p.lng+x/(km*Math.cos(p.lat*rad))});
  const extent=list=>list.reduce((a,p)=>[Math.min(a[0],p.lng),Math.min(a[1],p.lat),Math.max(a[2],p.lng),Math.max(a[3],p.lat)],[180,90,-180,-90]);
  const inside=(p,[w,s,e,n])=>p.lng>=w&&p.lng<=e&&p.lat>=s&&p.lat<=n;
  const area=([w,s,e,n])=>km*km*(e-w)*(Math.sin(n*rad)-Math.sin(s*rad))/rad;
  const price=p=>p.id===1?null:p.price??brands[p.id].price;
  const fire=p=>p.id<2;
  function stats(list){
    let hot=0,sum=0,n=0,bands=[0,0,0],counts=brands.map(()=>0);
    for(const p of list){
      counts[p.id]++;
      if(fire(p))hot++;
      const v=price(p);
      if(v!=null){sum+=v; n++; bands[v<12?0:v<20?1:2]++}
    }
    return {total:list.length,hot,n,avg:n?sum/n:null,bands,counts};
  }
  const defaultMin={hub:8,fire:2};
  // A shared spatial index keeps the 500 m test independent of zoom and viewport.
  function spatialIndex(list){
    const k=km*Math.cos(list[0].lat*rad),cells=new Map();
    const key=(x,y)=>x+','+y;
    for(const p of list){
      const cell=key(Math.floor(p.lng*k*2),Math.floor(p.lat*km*2));
      if(!cells.has(cell))cells.set(cell,[]);
      cells.get(cell).push(p);
    }
    function neighbours(p,limit=Infinity){
      const x=Math.floor(p.lng*k*2),y=Math.floor(p.lat*km*2),near=[];
      for(let i=x-2;i<=x+2;i++)for(let j=y-1;j<=y+1;j++)
        for(const q of cells.get(key(i,j))||[])if(distance(p,q)<=.5){
          near.push(q);
          if(near.length>=limit)return near;
        }
      return near;
    }
    return {k,neighbours};
  }
  function firePoints(list,min=defaultMin.fire){
    const hot=list.filter(fire);
    if(min<=1)return hot;
    if(hot.length<min)return [];
    const {neighbours}=spatialIndex(hot);
    return hot.filter(p=>neighbours(p,min).length>=min);
  }
  function hubPoints(hubs){
    const points=new Set();
    for(const h of hubs)for(const {p} of h.near)points.add(p);
    return [...points];
  }
  // Test the threshold before suppression so a smaller peak cannot mask a valid one.
  function peaks(list,min=5,bonus=true){
    min=Math.max(5,min);
    if(list.length<min)return [];
    const {k,neighbours}=spatialIndex(list),seeds=new Map();
    for(const p of list){
      const fine=Math.floor(p.lng*k*12)+','+Math.floor(p.lat*km*12);
      if(!seeds.has(fine))seeds.set(fine,p);
    }
    const candidates=[];
    for(const p of seeds.values()){
      const near=neighbours(p);
      if(near.length<min)continue;
      const m=stats(near),kinds=m.counts.filter(Boolean).length;
      if(kinds>=2)candidates.push({lng:p.lng,lat:p.lat,...m,kinds,score:m.total+(bonus?m.hot:0)});
    }
    candidates.sort((a,b)=>b.score-a.score||b.kinds-a.kinds);
    const result=[];
    for(const c of candidates)if(!result.some(o=>distance(c,o)<1)){
      c.near=neighbours(c).map(p=>({p,d:distance(p,c)}));
      result.push(c);
    }
    return result;
  }
  const centers=[
    ['春熙路',104.076,30.6532,78,16,1],['建设路',104.1102,30.677,65,19,0],
    ['宽窄巷子',104.0502,30.665,52,13,.6],['玉林路',104.0548,30.6258,47,13,.55],
    ['九眼桥',104.0915,30.6382,38,10,.65],['文殊院',104.068,30.6788,27,7,.2],
    ['天府广场',104.0606,30.6572,32,5,.85],['荷花池',104.070,30.698,33,11,.05],
    ['牛市口',104.107,30.639,21,5,.25],['双楠',104.026,30.636,32,10,.2],
    ['万象城',104.119,30.652,30,5,.9],['金沙',104.005,30.676,25,7,.35],
    ['桐梓林',104.065,30.6105,24,5,.9],['抚琴',104.033,30.682,26,8,.15],
    ['武侯祠',104.0433,30.643,30,7,.45],['东郊记忆',104.124,30.672,24,5,.55],
    ['骡马市',104.062,30.669,15,3,.6],['红星桥',104.0903,30.673,22,6,.25],
    ['川大望江',104.083,30.623,28,8,.25],['西南交大',104.043,30.701,29,9,.3],
    ['成都理工大学',104.142,30.673,27,9,.25],['红牌楼',104.035,30.621,22,6,.3]
  ].map(([name,lng,lat,count,hot,high])=>({name,lng,lat,count,hot,high}));
  const demoBox=[103.989,30.598,104.154,30.712];
  function random(seed){return ()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)}
  function demo(){
    const rnd=random(6283),g=()=>(rnd()+rnd()+rnd()+rnd()-2)*1.65,points=[];
    const pick=a=>a[Math.floor(rnd()*a.length)];
    for(const c of centers)for(let i=0;i<c.count;i++){
      const id=i<c.hot?(rnd()<.62?0:1):rnd()<c.high*.64?pick([5,6,6,7,10,13]):pick([2,2,2,3,4,4,5,8,9,11,12,14]);
      const radius=i<c.hot?.39:.46;
      points.push({...offset(c,g()*radius,g()*radius*.78),id,name:brands[id].name+' · '+c.name+'示例店 '+(i+1)});
    }
    for(let i=0;i<125;i++){
      const id=pick([0,0,0,1,1,2,3,4,5,6,8,9,12]);
      points.push({lng:103.994+rnd()*.155,lat:30.603+rnd()*.103,id,name:brands[id].name+' · 示例店 '+(i+1)});
    }
    return points.filter(p=>inside(p,demoBox));
  }
  function csvRows(text){
    const rows=[];let row=[],str='',quote=false;
    for(let i=0;i<=text.length;i++){
      const c=text[i]??'\n';
      if(c==='"'){
        if(quote&&text[i+1]==='"'){str+='"';i++}
        else quote=!quote;
      }else if(!quote&&(c===','||c==='\n'||c==='\r')){
        row.push(str.trim());str='';
        if(c!==','){if(row.some(Boolean))rows.push(row);row=[]}
      }else str+=c;
    }
    if(quote)throw Error('CSV 引号未闭合');
    return rows;
  }
  function parse(text){
    text=text.replace(/^\uFEFF/,'').trim();
    let rows;
    if(text.startsWith('{')){
      const geo=JSON.parse(text);
      if(!Array.isArray(geo.features))throw Error('需要 GeoJSON FeatureCollection');
      rows=geo.features.map(f=>f?.geometry?.type==='Point'?{...f.properties,lng:f.geometry.coordinates?.[0],lat:f.geometry.coordinates?.[1]}:{});
    }else{
      const [keys,...values]=csvRows(text);
      if(!keys)throw Error('文件没有数据');
      rows=values.map(v=>Object.fromEntries(keys.map((k,i)=>[k.toLowerCase(),v[i]])));
    }
    return clean(rows);
  }
  function clean(rows){
    const points=[],seen=new Set();let bad=0,duplicates=0;
    if(rows.length>30000)throw Error('单次最多导入 30,000 行，请按区域拆分。');
    for(const r of rows){
      const name=String(r.name||r['名称']||r['门店名称']||r['店名']||'').trim();
      const b=brands.find(t=>t.re.test(String(r.brand||r['品牌']||name)));
      const lng=coord(r.lng??r.lon??r.longitude??r['经度']),lat=coord(r.lat??r.latitude??r['纬度']);
      const price=Number(r.price??r['参考价']??r['价格']);
      if(!b||!Number.isFinite(lng+lat)||Math.abs(lng)>180||Math.abs(lat)>85){bad++;continue}
      const key=[b.id,lng.toFixed(5),lat.toFixed(5)].join(',');
      if(seen.has(key)){duplicates++;continue}
      seen.add(key);
      points.push({id:b.id,address:String(r.address||r['地址']||'').slice(0,180),name:(name||b.name).slice(0,120),lng,lat,price:b.id!==1&&price>0&&price<=1000?price:null});
    }
    if(!points.length)throw Error('没有识别到有效门店。请检查品牌、经纬度或查询范围。');
    const [w,s,e,n]=extent(points);
    if(e-w>3||n-s>2)throw Error('范围过大，请按城市拆分或检查经纬度。');
    return {points,bad,duplicates};
  }
  function coord(v){return (typeof v==='string'&&v.trim()||typeof v==='number')?Number(v):NaN}
  return {brands,distance,offset,extent,area,inside,price,fire,stats,peaks,defaultMin,firePoints,hubPoints,demo,demoBox,centers,random,parse,clean,csvRows};
})();
if(typeof module!=='undefined')module.exports=Model;
