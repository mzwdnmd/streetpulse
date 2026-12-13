/* Input adapters and exports. No API credentials are bundled with this app. */
const localAPI=location.protocol==='http:'&&['localhost','127.0.0.1'].includes(location.hostname);
function download(name,text,type='text/csv;charset=utf-8'){
 const url=URL.createObjectURL(new Blob([type.includes('csv')?'\uFEFF':'',text],{type}));
 const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);
}
const csv=rows=>rows.map(r=>r.map(v=>{
 let s=String(v??'');if(typeof v==='string'&&/^\s*[=+@\-]/.test(s))s="'"+s;
 return '"'+s.replaceAll('"','""')+'"';
}).join(',')).join('\r\n');
$('#export').onclick=()=>{
 if(S.mode==='stay')return StayUI.exportList();
 if(S.browse)return manage();
 show('导出数据','<p>'+S.source+' · '+S.shown.length+' 家门店 · '+S.hubs.length+' 个候选商圈 · '+S.crs+'</p>'+btn('report','区域分析摘要 CSV','download')+btn('hubCSV','候选商圈排行 CSV','chart')+btn('shops','筛选后的门店 CSV','shop')+(S.crs==='WGS84'?btn('geo','门店 GeoJSON · WGS84','pin'):'<p>高德坐标按 GCJ-02 原样输出，未转换成 WGS84。</p>')+'<small>请遵守数据来源的使用许可。参考价用于描述样本，非实测交易价。</small>');
 const pre='烟火地图_'+S.source+'_',m=S.stats,props=p=>({name:p.name,brand:M.brands[p.id].name,price:M.price(p),source:S.source,address:p.address});
 $('#report').onclick=()=>download(pre+'区域.csv',csv([['项目','值'],['来源',S.source],['区域',S.city],['坐标系',S.crs],['范围 西南东北',(S.box||S.bounds).join(',')],['已选品牌',M.brands.filter(b=>S.brand.has(b.id)).map(b=>b.name).join('、')],['面积 km²',S.area],['门店数',m.total],['商圈最低门店数（500 m）',S.minimum.hub],['候选商圈数',S.hubs.length],['烟火气最低门店数（500 m）',S.minimum.fire],['烟火气热力图门店数',S.firePoints.length],['烟火气门店数',m.hot],['烟火气密度 家/km²',m.hot/S.area],['茶咖门店数',m.n],['茶咖均价 元/杯（假设值或导入值）',m.avg],['低于12元',m.bands[0]],['12至不足20元',m.bands[1]],['20元及以上',m.bands[2]],['采样说明',S.info],...M.brands.map(b=>[b.name,m.counts[b.id]])]));
 $('#hubCSV').onclick=()=>download(pre+'商圈.csv',csv([['排名','名称','经度','纬度','坐标系','门店数','品牌数','烟火气门店','茶咖参考均价','得分','数据来源','命名依据','自动名称','最低门店数（500 m）'],...S.hubs.map((p,i)=>[i+1,p.label,p.lng,p.lat,S.crs,p.total,p.kinds,p.hot,p.avg,p.score,S.source,p.naming,p.autoLabel,S.minimum.hub])]));
 $('#shops').onclick=()=>download(pre+'门店.csv',csv([['brand','name','lng','lat','price','crs','source','address'],...S.shown.map(p=>[M.brands[p.id].name,p.name,p.lng,p.lat,M.price(p),S.crs,S.source,p.address])]));
 if($('#geo'))$('#geo').onclick=()=>download(pre+'门店.geojson',JSON.stringify({type:'FeatureCollection',features:S.shown.map(p=>({type:'Feature',properties:props(p),geometry:{type:'Point',coordinates:[p.lng,p.lat]}}))}),'application/geo+json');
};
function demo(){S.info='随机生成的示例门店，仅用于验证流程。';loadData(M.demo(),'模拟数据','WGS84','成都市',null,Places.byCode.get('510100'))}
function accept(result,src,crs,name,extra='',bounds,place=null){
 close();S.info='纳入 '+result.points.length+' 家，跳过 '+result.bad+' 行，去重 '+result.duplicates+' 行。'+extra;
 loadData(result.points,src,crs,name,bounds,place);mode(S.hubs.length?'hub':S.stats.hot?'fire':'point');notify(S.info,7500);
}
function manage(){
 show('数据管理','<h3>'+S.source+' · '+esc(S.city)+'</h3><p>'+S.points.length+' 家门店 · '+S.crs+'。'+esc(S.info)+'</p>'+
 btn('gaode','高德地图 · 查询城市或区县门店','pin')+btn('import','导入 CSV 或 GeoJSON','database')+btn('osm','查询 OpenStreetMap 门店','map')+btn('editPrice','调整茶咖参考价','cup')+btn('restore','恢复成都模拟数据','reset')+
 '<p>更换数据将替换当前样本。文件在浏览器内解析，刷新页面后恢复演示。</p><small>StreetPulse · MIT 开源许可 · </small><a href="https://github.com/mzwdnmd/streetpulse/archive/refs/heads/main.zip" rel="noopener">下载源代码</a>');
 $('#gaode').onclick=amapForm;$('#import').onclick=importForm;$('#osm').onclick=osmForm;$('#editPrice').onclick=prices;
 $('#restore').onclick=()=>{close();demo();mode('fire')};
}
$('#dialog').addEventListener('close',()=>{$$('#dialog input[type=password]').forEach(i=>i.value='')});
$('#data').onclick=manage;
function importForm(){
 show('导入门店','<p>选择 UTF-8 CSV 或 GeoJSON 点图层。识别 15 个品牌，最多 30,000 行。必填品牌或门店名称、经度、纬度。可选单杯参考价。</p>'+btn('sample','下载 CSV 示例模板','download')+'<h3>原始坐标系（文件未标注时使用）</h3><select id="crs"><option value="WGS84">WGS84 · GPS / OSM / 标准 GeoJSON</option><option value="GCJ-02">GCJ-02 · 高德地图</option></select><h3>选择文件</h3><input id="file" type="file" accept=".csv,.json,.geojson"><p>字段名支持 brand、name、lng、lat、price、address 及中文列名。建议保留分店全名或地址用于商圈命名。忽略未知品牌、坐标错误行，按品牌和五位小数坐标去重。默认加载在线底图，底图服务会收到当前区域的瓦片请求。</p><p id="error" role="alert"></p>');
 $('#sample').onclick=()=>download('门店模板.csv',csv([['brand','name','lng','lat','price','crs'],...M.demo().slice(0,5).concat(M.demo().slice(10,28)).map(p=>[M.brands[p.id].name,p.name,p.lng,p.lat,M.price(p),'WGS84'])]));
 $('#file').onchange=async e=>{
   const f=e.target.files[0];if(!f)return;
   try{
     if(f.size>15*1024**2)throw Error('文件超过 15 MB，请分区导入');
     const t=await f.text();if(!e.target.isConnected||!$('#dialog').open)return;
     const gcj=/[,\s]"?GCJ-02"?(?=,|\s|$)/i.test(t),gps=/[,\s]"?WGS84"?(?=,|\s|$)/i.test(t);
     if(gcj&&gps)throw Error('发现多种坐标系，请拆分文件后分别导入。');
     const crs=gcj?'GCJ-02':gps?'WGS84':$('#crs').value;
     const result=M.parse(t);
     const place=S.place&&result.points.some(p=>M.distance(Places.convert(p,crs,'WGS84'),S.place)<(S.place.city?4:12))?S.place:null;
     accept(result,/示例店|模拟数据|模拟导入/.test(t)?'模拟导入':'本地导入',crs,place?.name||'导入区域',(gcj||gps?'已识别文件坐标系 ':'所选坐标系 ')+crs+'。',null,place);
   }catch(err){$('#error').textContent=err.message;e.target.value=''}
 };
}
function osmForm(){
 const c=Places.convert(MapView.center(),S.crs,'WGS84');
 show('查询 OpenStreetMap','<p>输入 WGS84 中心经纬度和正方形边长。将查询范围与品牌条件发送到 Overpass，公开地图可能存在大量漏标。</p><form id="over"><label>经度、纬度</label><div class="form"><input required type="number" min="-179" max="179" step="any" value="'+c.lng.toFixed(5)+'"><input required type="number" min="-80" max="80" step="any" value="'+c.lat.toFixed(5)+'"></div><label>边长（千米）</label><div class="form"><input required type="number" min="1" max="15" value="6"><button class="primary">查询门店</button></div></form><div id="error" class="warn"></div><a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap contributors · ODbL</a>');
 $('#over').onsubmit=async e=>{
   e.preventDefault();const form=e.target,b=form.querySelector('button');b.disabled=true;b.textContent='查询中…';
   try{
     const [lng,lat,size]=$$('#over input').map(i=>+i.value),p={lng,lat},[w,s,east,n]=M.extent([M.offset(p,-size/2,-size/2),M.offset(p,size/2,size/2)]);
     const pat=M.brands.map(b=>b.pattern).join('|');
     const data='[out:json][timeout:25][bbox:'+[s,w,n,east].join(',')+'];nwr[~"^(brand|name|name:zh)$"~"'+pat+'",i];out center tags;';
     const r=await fetch('https://overpass-api.de/api/interpreter',{method:'POST',body:new URLSearchParams({data}),signal:AbortSignal.timeout(32000)});
     if(!r.ok)throw Error('Overpass 服务暂不可用');
     const json=await r.json();if(json.remark)throw Error('查询不完整，请缩小范围重试');
     const rows=json.elements.map(t=>({...t.center,...t,name:(t.tags['name:zh']||t.tags.name||t.tags.brand||'')+(t.tags.branch?'('+t.tags.branch+')':''),address:t.tags['addr:street']||t.tags['addr:full'],brand:[t.tags.brand,t.tags.name,t.tags['name:zh']].join(' ')}));
     const place=S.place&&M.distance(S.place,p)<25?S.place:null;
     if(form.isConnected&&$('#dialog').open)accept(M.clean(rows),'OSM 样本','WGS84',place?.name||'查询区域','OSM 可能漏标。',[w,s,east,n],place);
   }catch(err){if(form.isConnected)$('#error').textContent='未切换数据。'+err.message}
   finally{b.disabled=false;b.textContent='查询门店'}
 };
}
async function config(){
 if(!localAPI)return {};
 try{const res=await fetch('/api/config');return res.ok?await res.json():{}}catch{return {}}
}
async function amapForm(candidate,task='shops'){
 const stays=task==='both'||task==='hotels',both=task==='both';
 const heading=both?'高德 · 查询茶饮和酒店':stays?'高德 · 叠加酒店':'高德地图 · 门店查询';
 const place=candidate?.code?candidate:S.place;
 const parent=place?.city||place;
 const regionValue=p=>p?(/^\d{6}$/.test(p.code)?p.code:p.name):'';
 const options=parent?[parent,...Places.all.filter(p=>p.city===parent)]:[];
 if (location.protocol==='https:'&&!location.hostname.endsWith('.github.io')) {
   show('高德地图 · 使用本地代理','<p>预览页面不接收密钥。请下载源码，运行 start.cmd 配置高德服务。也可以在数据管理中导入文件或查询 OpenStreetMap。</p><a href="https://github.com/mzwdnmd/streetpulse/archive/refs/heads/main.zip">下载源码</a>');return;
 }
 show(heading,'<p>正在检查本地服务…</p>');
 const cfg=await config();if(!$('#dialog').open||!$('#dialog h2').textContent.includes('高德'))return;
 const selected=M.brands.filter(b=>S.brand.has(b.id));
 const groups=Stays.groups,tea=M.brands.filter(b=>b.type==='茶饮');
 show(heading,'<form id="gaodeForm" novalidate><div class="row"><label for="regionPreset">城市与区县</label><button type="button" id="changeRegion">选择其他城市</button></div><div class="form"><select id="regionPreset" aria-label="城市与区县">'+options.map(p=>'<option value="'+regionValue(p)+'" '+(p===place?'selected':'')+'>'+esc(p===parent?p.name+' · 全域':p.name)+'</option>').join('')+'<option value="">手动输入</option></select><input aria-label="城市名或六位区划码" id="region" required maxlength="30" placeholder="城市名或区县编码" value="'+esc(regionValue(place))+'"></div>'+
 (stays?'<div class="hotelBrands"><p>'+(both?'先查询 '+tea.length+' 个茶饮品牌，再查询所选酒店。成功后替换当前样本。':'保留当前门店和框选范围，替换酒店图层。请确保查询同一地区。')+'</p>'+groups.map(group=>'<b>'+group+'</b><div>'+Stays.brands.filter(b=>b.group===group).map(b=>'<label><input type="checkbox" name="hotelBrand" value="'+b.name+'" '+(['全季酒店','汉庭酒店','如家酒店','锦江之星','维也纳酒店'].includes(b.name)?'checked':'')+'>'+b.name+'</label>').join('')+'</div>').join('')+'</div><p>高德提供位置，开业年需核实，扩张年代需导入遥感结果。品牌按店名推断。</p>':
 '<label>查询品牌</label><div class="form"><select id="pick"><option value="selected">当前勾选的 '+selected.length+' 个品牌</option><option value="two">仅蜜雪冰城、正新鸡排</option><option value="all">全部 '+M.brands.length+' 个品牌</option></select></div>')+
 (cfg.rest?'<div class="note">已连接本地 Web 服务代理</div>':'<label for="restKey">高德 Web 服务 Key</label><div class="form"><input type="password" required autocomplete="off" id="restKey" placeholder="仅本次查询使用"></div><small>个人调试模式，浏览器将直接向高德发送 Key。公开部署请使用服务端代理。</small>')+
 '<p>查询会消耗 API 配额，关闭弹窗停止后续请求。每品牌最多 8 页、200 条，可能存在漏收、误收或已停业门店。建议优先查询区县。采用 GCJ-02 坐标。</p><button type="submit" class="primary">开始查询</button><p id="progress" role="status" aria-live="polite"></p></form>'+btn('mapSetup','配置高德 Web 端底图','map'));
 $('#changeRegion').onclick=()=>CityUI.picker('',p=>amapForm(p,task));
 $('#mapSetup').onclick=()=>mapConfig(place,task);const form=$('#gaodeForm'),b=form.querySelector('.primary'),progress=$('#progress');
 $('#regionPreset').onchange=e=>{$('#region').value=e.target.value;$('#region').focus()};
 $('#region').oninput=()=>$('#regionPreset').value='';
 const keyField=$('#restKey'),setup=$('#mapSetup');
 function report(message,error=false){
   progress.textContent=message;
   progress.style.color=error?'#b33d16':'#007454';
   progress.scrollIntoView?.({block:'nearest'});
 }
 form.onsubmit=async ev=>{
   ev.preventDefault();
   if(b.disabled||!form.isConnected)return;
   const rows=[],hotelRows=[],limited=[],failed=[],seen=new Set();let count=0,started=false;
   const active=()=>form.isConnected&&$('#dialog').open&&form.dataset.stop!=='1';
   const stop=()=>form.dataset.stop='1';
   try{
     const region=$('#region').value.trim(),key=keyField?.value.trim();
     let list;
     if(stays){
       const chosen=new Set(Array.from(form.querySelectorAll('input[name="hotelBrand"]:checked'),i=>i.value));
       const hotels=Stays.brands.filter(b=>chosen.has(b.name));
       if(!hotels.length)return report('请至少选择一个酒店品牌。',true);
       list=both?[...tea,...hotels]:hotels;
     }else{
       list={two:M.brands.slice(0,2),all:M.brands,selected}[$('#pick').value];
       if(!list?.length)return report('尚未勾选品牌，请切换查询品牌或返回地图选择。',true);
     }
     if(!/^([\u3400-\u9fff]{2,24}|\d{6})$/.test(region))return report('请填写中文城市名或六位区县编码。',true);
     if(!cfg.rest&&!key)return report('请填写高德 Web 服务 Key 后再查询。',true);
     started=true;
     form.querySelectorAll('input,select,button').forEach(i=>i.disabled=true);
     b.textContent='查询中…';setup.disabled=true;
     $('#dialog').addEventListener('close',stop,{once:true});
     for(const brand of list){
       for(let page=1;page<=8;page++){
         if(count++)await new Promise(r=>setTimeout(r,650));
         if(!active())return;
         report('查询 '+brand.name+' · 第 '+page+' 页，已匹配 '+rows.length+' 家门店'+(stays?'、'+hotelRows.length+' 家酒店':'')+'。关闭窗口可停止。');
         const params=new URLSearchParams({region,keywords:brand.name,city_limit:'true',page_size:'25',page_num:page});
         let json;
         try{
           if(!cfg.rest)params.set('key',key);
           const url=cfg.rest?'/api/poi?':'https://restapi.amap.com/v5/place/text?';
           const r=await fetch(url+params,{signal:AbortSignal.timeout(14000),cache:'no-store',referrerPolicy:'no-referrer'});
           if(!r.ok)throw Error('服务返回 HTTP '+r.status);
           json=await r.json();
           if(json.status!=='1'||!Array.isArray(json.pois))throw Error('高德错误 '+(json.infocode||'未知')+' '+(json.info||''));
         }catch(err){failed.push(brand.name);throw err}
         for(const poi of json.pois){
           if(!brand.re.test(poi.name)||!poi.location||/停车场|停车位|配送站|招聘|仓库|原料厂/.test(poi.name))continue;
           if(/^\d{6}$/.test(region)&&!region.endsWith('00')&&String(poi.adcode)!==region)continue;
           const [lng,lat]=poi.location.split(','),id=poi.id||[brand.id,lng,lat].join(',');
           if(seen.has(id))continue;
           if(brand.group){
             if(/停车|出入口|健身|会议室|棋牌|餐厅|早餐|大堂|咖啡|售楼|公寓出租|洗衣|暂停营业|已关闭|充电|旅行社|公司|后门|酒店用品|酒店管理/.test(poi.name)||!/(酒店|宾馆|旅店|旅馆|锦江之星|如家商旅|如家精选|汉庭|全季|和颐)/.test(poi.name))continue;
             hotelRows.push({id:poi.id,name:poi.name,address:[poi.adname,poi.address].filter(Boolean).join(' '),group:brand.group,lng,lat});
           }else rows.push({brand:brand.name,name:poi.name,address:poi.address,lng,lat});
           seen.add(id);
         }
         if(json.pois.length<25)break;
         if(page===8)limited.push(brand.name);
       }
     }
     const target=Places.byCode.get(region)||Places.top.find(p=>p.name===region||p.name===region+'市');
     if(!active())return;
     if(stays){
       const hotels=Stays.normalize(hotelRows,'GCJ-02',both?'GCJ-02':S.crs);
       if(both)accept(M.clean(rows),'高德样本','GCJ-02',target?.name||region,'茶饮门店样本，搜索结果不代表全量。',null,target);
       return StayUI.use(hotels,'高德样本',limited);
     }
     if(active())accept(M.clean(rows),'高德样本','GCJ-02',target?.name||region,'查询 '+list.length+' 个品牌。'+(limited.length?'达到上限：'+limited.join('、')+'。':'')+'搜索结果不代表全量。',null,target);
   }catch(err){
     if(active()){
       const detail=err?.name==='TimeoutError'?'请求超时，请重试。':err instanceof TypeError?
         (failed.length?'网络不可用或浏览器跨域受限，请检查网络或使用本地代理。':'无法处理查询数据，请重试。'):
         (err?.message||'查询失败，请重试。');
       report('未替换原数据。'+(failed.length?failed.join('、')+' 查询中断。':'')+detail,true);
     }
   }finally{
     if(started){
       $('#dialog').removeEventListener('close',stop);
       form.querySelectorAll('input,select,button').forEach(i=>i.disabled=false);
       b.textContent='开始查询';setup.disabled=false;
       if(keyField)keyField.value='';
     }
   }
 };
}
async function mapConfig(returnPlace,returnTask='shops'){
 if (location.protocol==='https:'&&!location.hostname.endsWith('.github.io'))return amapForm();
 const cfg=await config();
 show('高德 Web 端底图','<p>地图会按当前城市定位。WGS84 数据仅在显示时近似转换，导出仍使用原始坐标。</p><form id="jsConfig">'+(cfg.jsKey?'<div class="note">本地代理已配置 Web 端 Key 和安全密钥。</div>':'<div class="form"><input type="password" required autocomplete="off" placeholder="Web 端 Key"></div><div class="form"><input type="password" required autocomplete="off" placeholder="Web 端安全密钥"></div><p>仅限个人调试，本页内存临时使用。公开部署应使用服务端代理。</p>')+'<button class="primary">加载高德地图</button></form><p id="mapError"></p>');
 $('#jsConfig').onsubmit=async e=>{
   e.preventDefault();const form=e.target,b=form.querySelector('button');b.disabled=true;
   const [k,securityJsCode]=$$('#jsConfig input').map(i=>i.value.trim());
   try{
     if(!window.AMap){
       window._AMapSecurityConfig=cfg.jsKey?{serviceHost:location.origin+'/_AMapService'}:{securityJsCode};
       await new Promise((resolve,reject)=>{
         const script=document.createElement('script');script.src='https://webapi.amap.com/maps?v=2.0&key='+encodeURIComponent(cfg.jsKey||k);
         script.onload=resolve;script.onerror=reject;document.head.append(script);setTimeout(reject,15000);
       });
     }
     if(!window.amapReady)window.amapReady=new AMap.Map('amap',{zoom:13,center:(p=>[p.lng,p.lat])(Places.convert(MapView.center(),S.crs,'GCJ-02')),viewMode:'2D',animateEnable:false,resizeEnable:true,dragEnable:false,zoomEnable:false});
     if(form.isConnected&&$('#dialog').open){
       if(returnPlace!==undefined){await amapForm(returnPlace,returnTask);if($('#progress'))$('#progress').textContent='已配置高德底图，查询成功后自动切换。'}
       else{close();MapView.setBase('amap')}
     }
   }catch{if(form.isConnected)$('#mapError').textContent='加载失败，请检查网络、Web 端密钥和域名白名单。'}
   finally{b.disabled=false}
 };
}
$('#layers').onclick=()=>{
 const opts=[...(S.demo?[['sketch','成都示意底图']]:[]),['osm','OpenStreetMap 街道图'],['vector','OpenFreeMap 矢量街道图'],['amap','高德地图 · Web 端'],['grid','坐标网格']];
 show('切换底图',opts.map(([k,n])=>btn(k+'Base',n+(S.base===k?' · 使用中':''),'layers')).join('')+'<p>原始数据为 '+S.crs+'。跨坐标系仅对显示位置进行近似转换，统计与导出保留原坐标。在线底图加载失败时可切换或重试。</p>');
 for(const [k] of opts)$('#'+k+'Base').onclick=()=>{
   if(k==='amap'&&!window.amapReady)return mapConfig();
   close();MapView.setBase(k);
 };
};
panel(!mobile());S.bounds=M.demoBox;MapView.resize();
const initialCity=Places.byCode.get(new URLSearchParams(location.hash.slice(1)).get('city'));
if(initialCity)CityUI.choose(initialCity);else demo();
CityUI.start();
if(new URLSearchParams(location.search).get('view')==='hotels'&&!S.browse)$('#stayNav').click();
window.addEventListener('resize',()=>{clearTip();MapView.resize()});
