/* Hotel explorer • uses the active shop sample without changing its brand filters. */
const StayUI=(()=>{
 const root=$('#stayPanel'),H=Stays;
 const options=(pairs,value)=>pairs.map(([v,title])=>'<option value="'+esc(v)+'" '+(v==value?'selected':'')+'>'+esc(title)+'</option>').join('');
 const groupOptions=v=>options(['全部',...H.groups,'其他'].map(g=>[g,g==='全部'?'全部集团':g]),v);
 const year=H.yearNow();
 let historyData=new Map(),opts,hotels,source,pairs=[],results=[],visible=[],tab='all',limit=50,selected=null,sim=false;
 function reset(src){
   historyData=new Map();opts={...H.defaults};hotels=[];pairs=[];results=[];visible=[];selected=null;tab='all';limit=50;
   sim=src.includes('模拟');source=sim?'模拟示例':'未导入酒店';S.tea=[];S.stayHeat=[];
 }
 function use(data,src,limited=[]){
   close();hotels=data.hotels;source=src;tab='all';selected=null;limit=50;
   mode('stay');panel(true);
   notify('载入 '+hotels.length+' 家酒店 · 跳过 '+data.bad+' 行 · 去重 '+data.duplicates+' 行'+(limited.length?' · 部分品牌达到分页上限':''),4500);
 }
 function enter(){
   if(S.browse)return sources();
   mode('stay');panel(true);
 }
 function switchPanel(v){
   const active=v==='stay';
   root.hidden=!active;$('#panel').classList.toggle('stayOpen',active);
   $('#stayNav').classList.toggle('current',active);$('#explore').classList.toggle('current',!active);
   $('#show').lastChild.textContent=active?'酒店筛选':S.browse?'查询门店':'区域概览';
   if(active)compute();
 }
 function compute(){
   S.tea=H.teaHubs(S.shown,opts.min);
   HubNames.assign(S.tea,S);
   S.tea.forEach((h,i)=>{
     applyAlias(h);
     h.uid=Expansion.key(h,S.crs);
     h.expansion=sim?Expansion.demo(i):historyData.get(h.uid);
   });
   S.stayHeat=M.hubPoints(S.tea);
   if(sim&&!hotels.length)hotels=H.demo(S.tea,year);
   pairs=H.pair(hotels,S.tea,S.box);
   render();
 }
 function render(){
   results=H.analyse(pairs,opts,year);
   visible=results.filter(p=>tab==='all'||p.status===tab);
   if(!visible.some(p=>p.hotel===selected))selected=null;
   for(const h of S.tea)h.epoch=Expansion.evaluate(h.expansion,opts.district||2018);
   const total=results.filter(p=>p.status==='符合').length;
   const control=(name,label,items)=>'<label>'+label+'<select data-opt="'+name+'">'+items+'</select></label>';
   const numbers=(name,label,list,suffix)=>control(name,label,options(list.map(n=>[n,n+suffix]),opts[name]));
   root.innerHTML='<section class="stayTop"><div class="row"><h2>商圈找酒店</h2><button id="stayHelp">说明</button><button id="stayHide" aria-label="收起酒店面板">'+svg('panel')+'</button></div>'+
   '<div class="staySource">'+esc(S.city)+' · '+esc(source)+'<button id="growth">扩张年代 '+S.tea.filter(h=>h.expansion).length+'/'+S.tea.length+'</button><button id="staySource">酒店数据</button></div>'+
   '<div class="stayMetrics"><span>茶饮商圈<b>'+S.tea.length+'</b></span><span>符合条件<b>'+total+'</b></span><span>待核实<b>'+(results.length-total)+'</b></span></div>'+
   '<div class="stayFilters">'+control('group','酒店集团',groupOptions(opts.group))+numbers('radius','距商圈中心',[300,500,800,1000,1500,2000,3000],' 米内')+
   control('age','年份依据',options([['opened','首次开业优先'],['renovated','仅按整体翻新'],['built','按建筑竣工']],opts.age))+
   numbers('limit','距今年限',[1,2,3,5,8,10,15,20],' 年内')+
   control('district','建成区扩张起点',options([[2018,'2018 年起'],[2020,'2020 年起'],[2022,'2022 年起'],[2016,'2016 年起'],[2011,'2011 年起'],[2006,'2006 年起'],[2001,'2001 年起'],[0,'不限年代']],opts.district))+
   numbers('min','500 m 内茶饮',[5,6,8,10,12,15,20],' 家起')+'</div>'+
   (S.box?'<div class="stayBox">仅分析框内酒店<button id="stayClear">取消框选</button></div>':'')+
   '</section><div class="stayTabs">'+[['all','全部候选'],['符合','符合'],['待核','待核实']].map(([v,t])=>'<button data-tab="'+v+'" class="'+(tab===v?'active':'')+'">'+t+'</button>').join('')+'</div>'+
   '<div class="stayList">'+(visible.length?rows(visible.slice(0,limit))+(visible.length>limit?'<button id="moreStay">查看更多</button>':''):'<p>'+(!S.tea.length?'没有达标茶饮商圈，请检查品牌筛选、框选范围和门店阈值。':!hotels.length?'已有茶饮商圈，接下来叠加酒店。':!pairs.length?'框内没有酒店，请调整范围。':tab==='符合'?'暂时没有符合项。可在待核实列表补充年份和片区。':'没有匹配结果，请调整筛选或检查数据范围。')+'</p>')+'</div>'+
   '<footer><button id="stayReset">重置条件</button><button id="stayDownload">'+svg('download')+'导出结果</button></footer>';
   $('#growth').onclick=growth;
   $('#stayHelp').onclick=help;$('#stayHide').onclick=()=>panel(false);$('#staySource').onclick=sources;
   $('#stayDownload').onclick=exportList;
   $('#stayReset').onclick=()=>{opts={...H.defaults};selected=null;tab='all';limit=50;compute()};
   root.querySelectorAll('[data-opt]').forEach(el=>el.onchange=()=>{
     const k=el.dataset.opt;opts[k]=typeof opts[k]==='number'?+el.value:el.value;
     limit=50;selected=null;clearTip();if(k==='min')compute();else render();
   });
   root.querySelectorAll('[data-tab]').forEach(el=>el.onclick=()=>{tab=el.dataset.tab;limit=50;render()});
   root.querySelectorAll('[data-stay]').forEach(b=>b.onclick=()=>detail(visible[+b.dataset.stay]));
   if($('#moreStay'))$('#moreStay').onclick=()=>{const top=$('.stayList').scrollTop;limit+=50;render();$('.stayList').scrollTop=top};
   if(S.box){
     $('#stayClear').onclick=()=>{S.box=null;refresh();MapView.fit()};

   }
   legend();MapView.schedule();
 }
 const ageText=p=>p.conflict?'年份冲突':p.age==null?'年份待核':p.date+' '+p.label+' · '+p.age+' 年';
 function rows(list){
   return list.map((p,i)=>'<button class="stayItem" data-stay="'+i+'"><span class="stayPin '+(p.status==='符合'?'yes':'')+'">'+(i+1)+'</span><span><b>'+esc(p.hotel.name)+'</b><small>'+esc(p.hub.label)+' · '+Math.round(p.distance)+' m · '+p.hub.total+' 家茶饮</small><small>'+esc(p.hotel.group)+' · '+ageText(p)+(opts.age==='opened'&&p.hotel.renovated?' · '+p.hotel.renovated+' 翻新':'')+'</small><small>扩张期 · '+p.district+'</small></span></button>').join('');
 }
 function legend(){
   $('#legend').innerHTML='<b>茶饮热力</b><em></em><span class="stayKey yes">符合</span><span class="stayKey">待核</span><button id="stayCount">'+visible.length+' 家</button>';
   $('#stayCount').onclick=()=>panel(true);
 }
 function draw(ctx,project,targets,W,Y){
   ctx.save();
   const placed=[];
   for(const [i,p] of visible.entries()){
     const [x,y]=project(p.hotel),chosen=selected===p.hotel;
     if(x<-14||x>W+14||y<-14||y>Y+14)continue;
     if(!chosen&&placed.some(([a,b])=>Math.hypot(x-a,y-b)<24))continue;
     placed.push([x,y]);
     const color=p.status==='符合'?'#5141be':'#aa5b0c';
     if(chosen){
       const [a,b]=project(p.hub);
       ctx.save();ctx.setLineDash([6,4]);ctx.strokeStyle=color;ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(a,b);ctx.stroke();ctx.restore();
     }
     const r=chosen?16:13;
     ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();ctx.lineWidth=chosen?4:2;ctx.strokeStyle='white';ctx.stroke();
     ctx.textAlign='center';ctx.fillStyle='white';ctx.font='bold 12px sans-serif';ctx.fillText(i+1,x,y+4,22);
     targets.push({x,y,w:r+2,h:r+2,p:p.hotel,stay:p});
   }
   ctx.restore();
 }
 function detail(p){
   const h=p.hotel;selected=h;if(mobile())panel(false);
   MapView.go(h,opts.radius>1500?13:14);
   show(h.name,'<div class="stayDetail"><small>'+esc(h.group)+' · '+esc(source)+' · '+p.status+'</small><p>'+esc(h.address||'地址未提供')+'</p><div class="note">'+esc(p.hub.label)+' · 直线 '+Math.round(p.distance)+' 米<br>500 米内 '+p.hub.total+' 家茶饮，覆盖 '+p.hub.kinds+' 个品牌</div>'+
     '<p>'+ageText(p)+' · 商圈扩张期 '+p.district+'</p>'+bars(p.hub)+
     '<form id="stayEdit"><div class="stayFilters">'+[['opened','首次开业'],['renovated','整体翻新'],['built','建筑竣工']].map(([k,t])=>'<label>'+t+'<input type="number" name="'+k+'" min="1800" max="'+year+'" placeholder="未知" value="'+(h[k]||'')+'"></label>').join('')+
     '</div><label>年份来源<input name="source" maxlength="200" value="'+esc(h.source||'')+'" placeholder="如酒店官网、核实日期"></label><p id="stayError" role="alert"></p><div class="row"><button type="button" id="stayLocate">在地图查看</button><button class="primary">保存并重算</button></div></form><small>仅在本页保留，切换数据或刷新前请导出。</small></div>');
   $('#stayLocate').onclick=close;
   $('#stayEdit').onsubmit=e=>{
     e.preventDefault();
     const edits=Object.fromEntries(new FormData(e.target));
     for(const k of ['opened','built','renovated'])edits[k]=+edits[k]||null;
     if(H.describe({...p,hotel:{...h,...edits}},opts,year).conflict){$('#stayError').textContent='请检查年份，应依次为竣工、开业、整体翻新。';return}
     Object.assign(h,edits);close();tab='all';render();
     notify(results.some(p=>p.hotel===h)?'已更新核实记录':'已保存，该酒店不符合当前条件');
   };
 }
 function bars(h){
   const obs=h.expansion;
   if(!obs)return '<small>尚无遥感数据。请在酒店面板点“扩张年代”。</small>';
   return '<div class="growthBars">'+obs.series.map(([y,v])=>'<div><span>'+(v==null?'—':Math.round(v*100)+'%')+'</span><i style="height:'+Math.round(55*(v||0))+'px"></i>'+y+'</div>').join('')+'</div><small>'+esc(obs.source)+' · 共同有效覆盖 '+(obs.coverage==null?'未知':Math.round(obs.coverage*100)+'%')+'</small>';
 }
 function growth(){
   show('建成区扩张年代','<p>以每个茶饮商圈中心为圆心，比较 500 米内同一范围的多期建成比例，估计主要形成期。默认筛选 2018 年及以后扩张的片区。</p>'+
     (sim?'<div class="note">模拟序列仅演示算法。切换到真实茶饮数据后，可按商圈生成遥感提取脚本并导入结果。</div>':
     !S.tea.length?'<p>请先放宽茶饮门槛或导入样本。</p>':
     '<h3>1 · 提取当前 '+S.tea.length+' 个商圈</h3><p>下载一份脚本，在 <a target="_blank" rel="noopener noreferrer" href="https://code.earthengine.google.com/">Earth Engine 编辑器</a> 中运行，打开 Tasks 启动表格导出。脚本只含商圈中心坐标和编码，运行后在自己的 Drive 中获取 CSV。</p>'+
     btn('dwScript','Dynamic World · 2016–2025 · 10 m','download')+btn('ghslScript','GHSL · 1990–2020 · 100 m','download')+
     '<h3>2 · 载入导出表格</h3><input type="file" id="growthFile" accept=".csv"><p id="stayError" role="alert"></p>')+
     '<h3>判断依据</h3><p>从首次持续达到末期建成比例一半的时段估计扩张期。共同有效覆盖低于 80%、末期建成少于 15%、增长不足 10 个百分点或仅末期越线时，保留待核。若该时段跨过筛选年份也不直接入选。首期已过线的商圈只能判断为该期或更早。</p><p>Dynamic World 按双年窗口计算建成类占多数的像元比例。GHSL 使用建筑覆盖面积估算，适合看更早的扩张。两种口径分开使用，载入新表将替换旧表。扩张期仅用于初筛。</p>'+
     S.tea.map(h=>'<h3>'+esc(h.label)+' · '+Expansion.evaluate(h.expansion,opts.district||2018).label+'</h3>'+bars(h)).join(''));
   if(sim||!S.tea.length)return;
   for(const [id,method] of [['dwScript','DW'],['ghslScript','GHSL']])$('#'+id).onclick=()=>download('StreetPulse_'+method+'.js',Expansion.script(S.tea,S.crs,method),'text/javascript;charset=utf-8');
   $('#growthFile').onchange=async e=>{
     const el=e.target,file=el.files[0];if(!file)return;
     try{
       if(file.size>10000000)throw Error('请使用 10 MB 以内的商圈统计表');
       const t=await file.text();if(!el.isConnected||!$('#dialog').open)return;
       historyData=Expansion.parse(t,new Set(S.tea.map(h=>h.uid)),year-1);
       close();tab='all';compute();notify('匹配 '+historyData.size+' / '+S.tea.length+' 个商圈，未匹配的年代待核');
     }catch(err){$('#stayError').textContent=err.message;el.value=''}
   };
 }
 function sources(){
   show('叠加酒店数据','<p>'+esc(S.city)+' · '+esc(S.source)+'。'+(sim?'当前酒店、年份和扩张期均为虚构示例。':'酒店集团按品牌词识别，可能漏收。')+'</p>'+
     btn('joint','高德查询茶饮和酒店','search')+
     (!sim&&!S.browse?btn('onlyHotel','仅查询酒店，保留现有门店','bed')+btn('hotelFile','导入酒店 CSV 或 GeoJSON','database'):'')+
     btn('teaFile','先导入茶饮门店文件','cup')+btn('stayTemplate','下载酒店 CSV 模板','download')+
     (hotels.length?btn('saveAll','导出全部酒店与补录信息','download'):'')+
     '<small>新查询或导入会替换对应图层，请先导出已补录的资料。酒店坐标按当前门店坐标系对齐。</small>');
   $('#joint').onclick=()=>amapForm(S.place,'both');
   $('#teaFile').onclick=importForm;
   if($('#onlyHotel'))$('#onlyHotel').onclick=()=>amapForm(S.place,'hotels');
   if($('#hotelFile'))$('#hotelFile').onclick=fileForm;
   $('#stayTemplate').onclick=()=>save([],false,true);
   if($('#saveAll'))$('#saveAll').onclick=()=>save(hotels.map(hotel=>({hotel})),false);
 }
 function fileForm(){
   show('导入酒店','<p>UTF-8 CSV 或 GeoJSON 点。必填酒店名称、经度和纬度，可选集团、开业年份、翻新年份、竣工年份、年份来源。支持按行指定坐标系，未知年份请留空。</p><label>未注明时的坐标系<select id="stayCRS"><option>WGS84</option><option>GCJ-02</option></select></label><p><input id="stayFile" type="file" accept=".csv,.geojson,.json"></p><p role="alert" id="stayError"></p>');
   $('#stayFile').onchange=async e=>{
     const el=e.target,file=el.files[0];if(!file)return;
     try{
       if(file.size>12000000)throw Error('请选择 12 MB 以内的文件');
       const t=await file.text();if(!el.isConnected||!$('#dialog').open)return;
       const data=H.parse(t,$('#stayCRS').value,S.crs);
       if(data.hotels.some(h=>h.source==='模拟年份'||h.name.includes('模拟店')))throw Error('请勿把演示酒店与真实门店混用');
       use(data,'酒店导入');
     }catch(err){$('#stayError').textContent=err.message;el.value=''}
   };
 }
 function save(list,analysed,template=false){
   const keys=['酒店名称','集团','经度','纬度','坐标系','地址','开业年份','翻新年份','竣工年份','年份来源','高德ID'];
   if(analysed)keys.push('匹配商圈','到中心直线距离_m','茶饮门店数','茶饮品牌数','年份口径','年限','扩张期','筛选结果','分析年','半径上限_m','茶饮门槛','年限上限','扩张起点','酒店数据来源','遥感来源','有效比例','时序','hub_id');
   const rows=list.map(p=>{
     const h=p.hotel,a=[h.name,h.group,h.lng,h.lat,S.crs,h.address,h.opened,h.renovated,h.built,h.source,h.id];
     if(analysed)a.push(p.hub.label,Math.round(p.distance),p.hub.total,p.hub.kinds,p.label,p.age,p.district,p.status,year,opts.radius,opts.min,opts.limit,opts.district||'不限',source,p.hub.expansion?.source,p.hub.expansion?.coverage,JSON.stringify(p.hub.expansion?.series||[]),p.hub.uid);
     return a;
   });
   download(template?'酒店模板.csv':(sim?'模拟_':'')+(analysed?'商圈酒店候选.csv':'全部酒店.csv'),csv([keys,...rows]));
 }
 function exportList(){
   show('导出酒店','<p>'+esc(source)+' · 当前列表 '+visible.length+' 家。待核实酒店的未知年份留空，候选结果包括距离、年份依据、状态和筛选条件。</p>'+btn('saveVisible','导出当前列表 CSV','download')+btn('saveAll','导出全部酒店与补录信息','download'));
   $('#saveVisible').onclick=()=>save(visible,true);$('#saveAll').onclick=()=>save(hotels.map(hotel=>({hotel})),false);
 }
 function ranking(){
   show('茶饮商圈排行','<p>500 米内至少 '+opts.min+' 家茶饮、2 个品牌。酒店统计按当前集团、距离、年限和片区筛选。</p>'+
    (S.tea.map((h,i)=>{const items=results.filter(p=>p.hub===h);return '<button class="rank" data-tea="'+i+'"><b>'+(i+1)+'</b><span>'+esc(h.label)+'<small>'+h.epoch.label+' · 符合 '+items.filter(p=>p.status==='符合').length+' 家 · 待核 '+items.filter(p=>p.status==='待核').length+' 家</small></span><strong>'+h.total+' 家茶饮</strong></button>'}).join('')||'<p>没有达标商圈</p>'));
   $$('[data-tea]').forEach(b=>b.onclick=()=>{close();if(mobile())panel(false);MapView.go(S.tea[+b.dataset.tea],14)});
 }
 function search(){
   show('搜索候选酒店','<input id="stayQuery" placeholder="酒店、集团、地址或茶饮商圈"><div id="stayHits"></div>');
   const input=$('#stayQuery');input.focus();
   input.oninput=()=>{
     const q=input.value.trim().toLowerCase();
     const list=results.filter(p=>[p.hotel.name,p.hotel.group,p.hotel.address,p.hub.label].join(' ').toLowerCase().includes(q)).slice(0,50);
     $('#stayHits').innerHTML=rows(list)||'<p>没有匹配酒店</p>';
     $$('#stayHits [data-stay]').forEach(b=>b.onclick=()=>{tab='all';render();detail(list[+b.dataset.stay])});
   };input.oninput();
 }
 function help(){
   show('商圈找酒店','<h3>茶饮定位商圈</h3><p>仅使用已选茶饮品牌。半径 500 米内至少两个品牌，按茶饮店数量排序，相距不足 1 公里保留较强中心。切回商圈热力可调整品牌。</p><h3>叠加酒店</h3><p>每家酒店只匹配最近一个商圈中心，按直线距离筛选。默认先筛首次开业年，同年开业的酒店优先展示整体翻新较新的，再比较距离和茶饮店数量。重叠标记在放大后展开。</p><h3>年份和新区分开核对</h3><p>年限为 '+year+' 减去所选年份。默认用首次开业年，整体翻新记录单列，不用翻新年替代缺失的开业年。可切换为仅看翻新或楼龄。点酒店可补录年份。</p><p>新区以茶饮商圈中心周边 500 米建成覆盖时间序列判定。点击“扩张年代”查看计算规则或载入遥感数据。没有数据时保留待核状态，地名不参与判断。</p><small>直线距离不等于步行距离，样本不反映实时价格、空房或客房实际状况。</small>');
 }
 $('#stayNav').onclick=enter;
 return {reset,use,switchPanel,compute,legend,draw,detail,exportList,ranking,search,help};
})();
