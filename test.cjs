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

const Names=require('./dist/names.js');
const sampleHub=(names,origin=P.byCode.get('110000'),address='')=>M.peaks(names.map((s,id)=>({
  ...M.offset(origin,id*.012,0),id,name:M.brands[id].name+(s?'（'+s+'）':''),address
})))[0];
test('同一街区不同商场共用地名，命名不影响得分和样本',()=>{
 const h=sampleHub(['北京三里屯太古里店','三里屯SOHO店','三里屯地铁站店','暂停营业','']);
 const before=[h.score,h.total,h.hot,h.avg];
 Names.assign([h],{place:P.byCode.get('110000')});
 assert.equal(h.label,'三里屯商圈');
 assert.match(h.naming,/3 家门店、3 个品牌/);
 assert.deepEqual([h.score,h.total,h.hot,h.avg],before);
});
test('商场入口、楼层和全角括号归一，保留含城市名的地标',()=>{
 const a=sampleHub(['星光广场2号门店','星光广场3F店','星光广场分店','星光广场东区店','']);
 const b=sampleHub(['北京南站店','北京南站店','北京南站店','','']);
 Names.assign([a,b]);assert.equal(a.label,'星光广场商圈');assert.equal(b.label,'北京南站商圈');
});
test('无分店名时读取道路，只有品牌时使用方位，忽略停业提示和异常输入',()=>{
 const h=sampleHub(['','','','',''],undefined,'北京市朝阳区朝阳北路101号');
 const g=sampleHub(['暂停营业','<img>','旗舰店','外卖专送','']);
 Names.assign([h,g]);assert.equal(h.label,'朝阳北路商圈');assert.match(h.naming,/地址/);
 assert.match(g.naming,/参考点/);assert.doesNotMatch(g.label,/img|旗舰|暂停|商圈 [0-9]/);
 const csv=M.parse('品牌,名称,经度,纬度,地址\n星巴克,星巴克,116,39,星光路').points;
 assert.equal(csv[0].address,'星光路');
});
test('同名商圈按方位区分，模拟商圈有名字',()=>{
 const names=['星光路店','星光路店','星光路店','',''];
 const a=sampleHub(names),b=sampleHub(names,M.offset(a,2,0));
 Names.assign([a,b]);assert.match(a.label,/西侧/);assert.match(b.label,/东侧/);
 const hubs=Names.assign(M.peaks(M.demo()),{demo:true});
 assert.equal(new Set(hubs.map(c=>c.label)).size,hubs.length);
 assert(hubs.some(c=>c.label==='春熙路商圈'));
});

test('商圈门槛含等号，仍要求两个品牌，按门店去重生成热力点',()=>{
 const group=Array.from({length:8},(_,i)=>({...M.offset(P.byCode.get('110000'),i*.009,0),id:i%3}));
 const hubs=M.peaks(group,M.defaultMin.hub);
 assert.equal(hubs.length,1);
 assert.equal(M.peaks(group,9).length,0);
 assert.equal(M.peaks(group.map(p=>({...p,id:0})),5).length,0);
 assert.equal(M.hubPoints([...hubs,...hubs]).length,8);
 assert.equal(M.hubPoints([]).length,0);
});
test('烟火气只用两类门店，按 500 米距离筛选，阈值为 1 时还原全部',()=>{
 const list=[0,.49,1.05,1.06].map((x,i)=>({...M.offset(P.byCode.get('110000'),x,0),id:[0,1,0,2][i]}));
 assert.deepEqual(M.firePoints(list),list.slice(0,2));
 assert.deepEqual(M.firePoints(list,1),list.slice(0,3));
 assert.deepEqual(M.firePoints(list,3),[]);
 assert.deepEqual(M.firePoints([]),[]);
 assert.deepEqual(M.firePoints(list.filter(p=>p.id!==1)),[]);
});
test('先用数量筛选，再做相邻商圈取舍',()=>{
 const group=[...Array(7).fill(0),...Array(8).fill(.85)].map((x,i)=>({...M.offset(P.byCode.get('110000'),x,i*.003),id:i<7?i%2:2+i%2}));
 assert.equal(M.peaks(group,5)[0].total,7);
 assert.equal(M.peaks(group,8)[0].total,8);
});

const H=require('./dist/stays.js'),E=require('./dist/expansion.js');
test('茶饮商圈不计咖啡和鸡排，酒店只分配到最近的一个中心',()=>{
 const a=P.byCode.get('110000'),b=M.offset(a,1.1,0);
 const shops=[0,3,4,0,2,1].map((id,i)=>({...M.offset(a,i*.01,0),id}));
 assert.equal(H.teaHubs(shops).length,0);
 shops.push({...a,id:4});
 const hub=H.teaHubs(shops)[0];assert.equal(hub.total,5);assert.equal(hub.score,5);
 const hotel=M.offset(a,.8,0),pairs=H.pair([hotel],[a,b]);
 assert.equal(pairs.length,1);assert.equal(pairs[0].hub,b);assert(Math.abs(pairs[0].distance-300)<1);
 assert.equal(H.pair([hotel],[a,b],[0,0,1,1]).length,0);
});
test('酒店 CSV 坐标、集团、去重、不同日期字段和缺失年份',()=>{
 const csv='酒店名称,经度,纬度,坐标系,开业年份,翻新年份,竣工年份\n全季酒店,116.4,39.9,GCJ-02,2022-03-11,2025,2010\n全季酒店,116.4,39.9,GCJ-02,,,\n如家商旅,116.45,39.87,WGS84,2099,,\n锦江之星,116.46,39.87,WGS84,,,';
 const a=H.parse(csv,'WGS84','WGS84');
 assert.deepEqual(a.hotels.map(h=>h.group),H.groups);
 assert.equal(a.duplicates,1);assert.equal(a.hotels[0].opened,2022);
 assert.notEqual(a.hotels[0].lng,116.4);assert.equal(a.hotels[1].opened,null);
});
test('首次开业优先，同年比较翻新，未知不能当作新开，新区地名无法代替年代',()=>{
 const hub={label:'某新区商圈',total:10,expansion:E.demo(1)};
 const rows=[[2010,2026],[null,2025],[2024,null],[2024,2025],[2023,2018],[2026,null]].map(([opened,renovated])=>({hotel:{name:'新城酒店',opened,renovated},hub,distance:300}));
 const list=H.analyse(rows,H.defaults,2026);
 assert.deepEqual(list.filter(x=>x.status==='符合').map(x=>[x.hotel.opened,x.hotel.renovated]),[[2026,null],[2024,2025],[2024,null]]);
 assert.equal(list.filter(x=>x.status==='待核').length,2);
 assert.equal(H.analyse(rows,{...H.defaults,age:'renovated'},2026)[0].hotel.opened,2010);
 hub.expansion=null;
 assert(H.analyse(rows,H.defaults,2026).every(p=>p.status==='待核'));
});
test('扩张期必须持续跨越阈值，覆盖不足、阈值跨期和末期单次上升不确判',()=>{
 const s=E.demo(0);
 assert.equal(E.evaluate(s,2018).newArea,true);
 assert.equal(E.evaluate(s,2021).newArea,null);
 assert.equal(E.evaluate(s,2022).newArea,false);
 assert.equal(E.evaluate({...s,coverage:.79},2018).newArea,null);
 assert.equal(E.evaluate(E.demo(4),2018).newArea,false);
 assert.equal(E.evaluate({...s,series:[[2017,.02],[2019,.03],[2021,.4]]},2018).newArea,null);
});
test('遥感脚本只输出 WGS84 中心，结果按坐标编码匹配并检查覆盖',()=>{
 const point={lng:116.45,lat:39.9,label:'private',secret:'never-upload'};
 const id=E.key(point,'GCJ-02');
 for(const method of ['DW','GHSL']){
   const code=E.script([point],'GCJ-02',method);
   assert(code.includes(id));assert(!code.includes('never-upload'));new Function(code);
 }
 const file='hub_id,source,coverage,b2017,b2019,b2021,b2023\n'+id+',DW,0.96,.05,.1,.4,.5';
 assert.equal(E.evaluate(E.parse(file,new Set([id]),2025).get(id),2018).label,'2020–2021年');
 assert.throws(()=>E.parse(file,new Set(['wrong']),2025),/没有匹配/);
 assert.equal(E.evaluate(E.parse(file.replace(',.1,',',,'),new Set([id]),2025).get(id),2018).newArea,null);
});

// Exercise the production submit handler with a mock POI service and no live key.
async function queryFixture(task,chosen=['全季酒店'],status='1',key='test-only'){
 const calls=[],outputs=[],button={textContent:'开始查询'},dialog={open:true,addEventListener(){},removeEventListener(){}};
 const form={isConnected:true,dataset:{},querySelector:()=>button,querySelectorAll:s=>
   s.includes('hotelBrand')?chosen.map(value=>({value})):[button]};
 const ui={'#dialog':dialog,'#gaodeForm':form,'#restKey':{value:key},'#progress':{style:{}},
   '#region':{value:'350100'},'#pick':{value:'two'},'#dialog h2':{textContent:'高德'}};
 const ctx={M,Places:P,Stays:H,S:{place:P.byCode.get('350100'),brand:new Set([0,1]),crs:'GCJ-02'},
   location:{hostname:'mzwdnmd.github.io',protocol:'https:',search:'',hash:'#city=350100'},
   $:s=>s.startsWith('input[')?(chosen.length?{value:chosen[0]}:null):(ui[s]??={}),
   $$:s=>form.querySelectorAll(s),show(){},esc:String,btn:()=>'',panel(){},mobile:()=>false,
   window:{addEventListener(){}},MapView:{resize(){}},CityUI:{choose(){},start(){}},
   StayUI:{use:r=>outputs.push(['hotels',r.hotels.length])},URLSearchParams,AbortSignal,
   setTimeout:f=>f(),fetch:async url=>{
     const params=new URL(url).searchParams,name=params.get('keywords');
     assert.equal(params.get('region'),'350100');
     assert.equal(params.get('key'),'test-only');
     assert.equal(button.disabled,true);
     assert.match(ui['#progress'].textContent,/查询/);
     calls.push(name);
     return {ok:true,json:async()=>({status,infocode:'10001',info:'INVALID_USER_KEY',
       pois:[{name,id:name,location:'119.30,26.08',adcode:'350102'}]})};
   }};
 require('node:vm').runInNewContext(require('node:fs').readFileSync(require.resolve('./dist/data.js'),'utf8'),ctx);
 ctx.accept=r=>outputs.push(['shops',r.points.length]);
 await ctx.amapForm(null,task);
 await form.onsubmit({preventDefault(){}});
 return {calls,outputs,button,progress:ui['#progress'].textContent,key:ui['#restKey'].value};
}
test('福州普通门店表单无酒店复选框也可以提交',async()=>{
 const r=await queryFixture('shops',[]);
 assert.deepEqual(r.calls,['蜜雪冰城','正新鸡排']);
 assert.deepEqual(r.outputs,[['shops',2]]);
});
test('仅酒店与联合查询读取勾选品牌并分别交付结果',async()=>{
 const hotel=await queryFixture('hotels',['汉庭酒店','锦江之星']);
 assert.deepEqual(hotel.calls,['汉庭酒店','锦江之星']);
 assert.deepEqual(hotel.outputs,[['hotels',2]]);
 const both=await queryFixture('both');
 const tea=M.brands.filter(b=>b.type==='茶饮').map(b=>b.name);
 assert.deepEqual(both.calls,[...tea,'全季酒店']);
 assert.deepEqual(both.outputs,[['shops',tea.length],['hotels',1]]);
});
test('空选酒店、服务错误均有可见反馈，不会替换样本',async()=>{
 const missing=await queryFixture('shops',[],'1',' ');
 assert.deepEqual(missing.calls,[]);assert.match(missing.progress,/Web 服务 Key/);
 const empty=await queryFixture('both',[]);
 assert.deepEqual(empty.calls,[]);assert.match(empty.progress,/酒店品牌/);
 const api=await queryFixture('hotels',['全季酒店'],'0');
 assert.deepEqual(api.outputs,[]);assert.match(api.progress,/10001/);
 assert.equal(api.button.disabled,false);assert.equal(api.key,'');
});
