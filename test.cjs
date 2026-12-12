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
