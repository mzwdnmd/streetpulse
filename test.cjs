const assert=require('node:assert/strict');
const test=require('node:test'),M=require('./dist/model.js');
const origin={lng:104.07,lat:30.66};
test('模拟点集可复现，商圈中心至少相距 1 km',()=>{
 const rows=M.demo();assert.deepEqual(rows,M.demo());assert.equal(rows.length,852);
 assert.equal(M.stats(rows).hot,236);
 const peaks=M.peaks(rows);assert.equal(peaks.length,26);
 for(const [i,p] of peaks.entries()){
   const m=M.stats(rows.filter(q=>M.distance(p,q)<=.5));
   assert.equal(p.score,m.total+m.hot);
   assert(p.total>=5&&p.kinds>=2);
   assert(peaks.slice(i+1).every(q=>M.distance(q,p)>=1));
 }
});
test('面积与距离、边界框、少于两个品牌',()=>{
 const a=M.offset(origin,-1,-1),b=M.offset(origin,1,1);
 assert(Math.abs(M.area(M.extent([a,b]))-4)<1e-5);
 assert(M.inside(origin,M.extent([a,b])));assert(Math.abs(M.distance(a,b)-Math.sqrt(8))<1e-5);
 assert.equal(M.peaks(Array(9).fill({...origin,id:0})).length,0);
});
test('CSV 引号、BOM、去重、坏行、中文字段和单店价',()=>{
 const r=M.parse('\ufeff品牌,名称,经度,纬度,参考价\r\n蜜雪冰城,"店,甲",104,30,8\n蜜雪冰城,重复,104,30,7\n正新鸡排,A,104,30,30\n瑞幸,B,104,31,20\n未知,C,104,31,9\n茶百道,X,,30,9');
 assert.equal(r.bad,2);assert.equal(r.duplicates,1);assert.equal(r.points[0].name,'店,甲');
 const m=M.stats(r.points);assert.equal(m.n,2);assert.equal(m.hot,2);assert.equal(m.avg,14);assert.deepEqual(m.bands,[1,0,1]);
 assert.equal(M.stats([{id:1}]).avg,null);assert.equal(M.stats([]).avg,null);
});
test('GeoJSON 点、经纬度检查和默认价格',()=>{
 const r=M.parse(JSON.stringify({type:'FeatureCollection',features:[{geometry:{type:'Point',coordinates:[104,30]},properties:{name:'Starbucks'}}]}));
 assert.equal(M.stats(r.points).avg,31);
 assert.throws(()=>M.parse('brand,lng,lat\n蜜雪冰城,30,104'));
 assert.throws(()=>M.parse('brand,lng,lat\n蜜雪冰城,104,30\n正新鸡排,115,30'));
});
test('本地代理限制品牌、页码和来源，不回传 Web 服务密钥和安全密钥',async()=>{
 process.env.AMAP_WEB_SERVICE_KEY='mock_rest_only';
 process.env.AMAP_JS_KEY='mock_js_public';
 process.env.AMAP_JS_SECURITY_CODE='mock_code_only';
 const calls=[],server=require('./server.cjs')(async url=>{
   calls.push(new URL(url));return Response.json({status:'1',pois:[{id:'s1',name:'蜜雪冰城',location:'104,30',adcode:'510108'}]});
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 try{
   const u='http://127.0.0.1:'+server.address().port;
   assert.deepEqual(await (await fetch(u+'/api/config')).json(),{rest:true,jsKey:'mock_js_public'});
   const url=u+'/api/poi?region=510108&keywords=蜜雪冰城&page_num=';
   assert.equal((await fetch(url+'9')).status,400);assert.equal((await fetch(url+'1',{headers:{Origin:'https://example.org'}})).status,403);
   assert.equal((await fetch(url.replace('蜜雪冰城','其他')+'1')).status,400);
   assert.equal((await fetch(u+'/server.cjs')).status,404);
   const r=await (await fetch(url+'2')).json();assert.equal(r.pois.length,1);
   assert.equal(calls[0].searchParams.get('key'),'mock_rest_only');
   assert.equal(calls[0].searchParams.get('page_num'),'2');
   await fetch(u+'/_AMapService/v4/map/styles');assert.equal(calls[1].hostname,'webapi.amap.com');
   assert.equal(calls[1].searchParams.get('jscode'),'mock_code_only');
 }finally{server.close()}
});

const P=require('./dist/places.js');
test('全国检索、编码、区县归属和同名地名',()=>{
 assert.equal(P.provinces.size,34);
 assert.equal(P.byCode.size,P.all.length);
 assert(P.top.length>=370&&P.all.length>3100);
 for(const p of P.all)assert(p.lng>70&&p.lng<140&&p.lat>10&&p.lat<56);
 for(const [q,code] of [['成都','510100'],['Chengdu','510100'],['cq','500000'],['beijing','110000'],['成华区','510108'],['510108','510108'],['长沙','430100'],['杭州','330100'],['深圳','440300'],['乌鲁木齐','650100']])
    assert.equal(P.search(q)[0].code,code);
 assert.equal(P.byCode.get('510108').city.name,'成都市');
 assert.equal(P.byCode.get('110105').city.name,'北京市');
 assert(P.search('朝阳区').length>=2);
});
test('跨底图显示近似配准，输入坐标保持不变',()=>{
 for(const name of ['成都市','北京市','上海市','西安市','深圳市']){
   const city=P.search(name)[0],copy={...city},gcj=P.convert(city,'WGS84','GCJ-02');
   assert(M.distance(city,gcj)>.05);
   assert(M.distance(city,P.convert(gcj,'GCJ-02','WGS84'))<.03);
   assert.deepEqual(city,copy);
 }
});
