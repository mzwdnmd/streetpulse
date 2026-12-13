const paths={
 bed:'M3 18V6m0 9h18v3M3 11h18v4M5 11V8h4v3m2 0V7h8a2 2 0 0 1 2 2v2',
 pin:'M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0ZM15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 down:'m6 9 6 6 6-6',map:'m2 5 7-3 6 3 7-3v17l-7 3-6-3-7 3ZM9 2v17m6-14v17',
 chart:'M3 20V10h4v10zm7 0V4h4v16zm7 0v-7h4v7z',
 database:'M3 6a9 3.5 0 1 0 18 0 9 3.5 0 1 0-18 0v12a9 3.5 0 1 0 18 0V6M3 12a9 3.5 0 1 0 18 0',
 help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 4 2.83q-1 .35-1 2M12 17h.01',
 download:'M12 3v12m-5-5 5 5 5-5M3 15v4q0 2 2 2h14q2 0 2-2v-4',
 flame:'M12 2c1 6-6 6-4 12Q5 13 5 9C-5 26 28 27 19 10Q17 5 12 2ZM12 14q6 6 0 8-5-2 0-8Z',
 shop:'M3 10l2-7h14l2 7a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0M4 13v8h16v-8M10 21v-5h4v5',
 cup:'M3 9h14v6a6 6 0 0 1-6 6H9a6 6 0 0 1-6-6Zm14 1h2a3 3 0 1 1 0 6h-2M6 3v2m4-2v2m4-2v2',
 dots:'M12 8a3 3 0 1 1 .01 0M5 20a3 3 0 1 1 .01 0M19 20a3 3 0 1 1 .01 0',
 panel:'M2 5q0-2 2-2h16q2 0 2 2v14q0 2-2 2H4q-2 0-2-2ZM9 3v18',
 box:'M3 8V3h5m8 0h5v5m0 8v5h-5m-8 0H3v-5m0-5v2m18-2v2M11 3h2m-2 18h2',
 search:'M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0Zm-2 6 6 6',
 reset:'M3 11a9 9 0 1 1 2 7M3 4v7h7',x:'M5 5l14 14M5 19 19 5',
 target:'M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0M12 1v5m0 12v5M1 12h5m12 0h5M14 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
 layers:'m2 8 10-5 10 5-10 5ZM2 12l10 5 10-5M2 16l10 5 10-5',plus:'M4 12h16M12 4v16',minus:'M4 12h16'
};
const svg=i=>'<svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[i]+'"/></svg>';
$$('[data-i]').forEach(i=>i.innerHTML=svg(i.dataset.i));
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const btn=(id,text,icon='database')=>'<button class="action" id="'+id+'">'+svg(icon)+text+'</button>';
const money=v=>v==null?'—':'¥'+v.toFixed(1);
const close=()=>$('#dialog').close();
function show(title,html){
 clearTip();$('#dialog h2').textContent=title;$('#content').innerHTML=html;
 if(!$('#dialog').open)$('#dialog').showModal();
 $('#dialog').scrollTop=0;
}
$('#dialog .close').onclick=close;
$('#dialog').onclick=e=>{if(e.target===$('#dialog')){const r=e.target.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close()}};
let timer;
function notify(msg,delay=3500){clearTimeout(timer);$('#notice').hidden=false;$('#notice').textContent=msg;timer=setTimeout(()=>$('#notice').hidden=true,delay)}
const mobile=()=>innerWidth<=800;
function panel(open){$('#panel').hidden=!open;$('#show').hidden=open;$('main').classList.toggle('mini',!open);clearTip();MapView.schedule()}
$('#hide').onclick=()=>panel(false);$('#show').onclick=()=>panel(true);$('#explore').onclick=()=>{if(S.mode==='stay')mode('hub');panel(!mobile());MapView.fit()};
function toggleBox(on){
 S.selecting=on;$('#box').classList.toggle('active',on);$('#map').classList.toggle('box',on);
 $('#box span').textContent=on?'取消框选':'框选区域';
 if(on){clearTip();if(mobile())panel(false);notify('拖动框选分析范围，再次点击工具可取消')}
 else $('#notice').hidden=true;
}
$('#box').onclick=()=>toggleBox(!S.selecting);
document.addEventListener('keydown',e=>{if(e.key==='Escape'){clearTip();toggleBox(false)}});
const ids=()=>new Set(M.brands.map(b=>b.id));
function loadData(points,src='模拟数据',crs='WGS84',city='成都市',bounds,place=null){
 StayUI.reset(src);
 S.aliases=new Map();S.minimum={...M.defaultMin};
 S.place=place;S.browse=src==='待查门店';
 S.demo=src==='模拟数据';S.points=points;S.source=src;S.osm=src==='OSM 样本';S.crs=crs;S.city=city;
 S.brand=ids();S.box=null;S.category='全部';
 S.base=S.demo?'sketch':window.amapReady&&(crs==='GCJ-02'||S.browse)?'amap':'osm';
 if(S.demo||!place)try{history.replaceState(null,'',location.pathname+location.search)}catch{}
 else if(place)try{history.replaceState(null,'','#city='+place.code)}catch{}
 $('#cityPrompt').hidden=!S.browse;$('#panel').classList.toggle('browse',S.browse);
 $('#placeTitle').textContent=place?CityUI.regionLabel(place):city;
 $('#city').title=(place?CityUI.regionLabel(place):city)+' · 切换城市';
 $('#show').lastChild.textContent=S.browse?'查询门店':'区域概览';
 const [w,s,e,n]=M.extent(points),p=M.offset({lng:w,lat:s},-.25,-.25),q=M.offset({lng:e,lat:n},.25,.25);
 S.bounds=bounds||(S.demo?M.demoBox:[p.lng,p.lat,q.lng,q.lat]);
 $('#city span').textContent=city;$('#source').textContent=src;$('#source').classList.toggle('real',!src.includes('模拟'));
 $('#brands').scrollTop=0;toggleBox(false);refresh();MapView.fit();
}
const hubKey=p=>p.lng+','+p.lat;
function applyAlias(p){
 const alias=S.aliases.get(hubKey(p));
 p.label=alias||p.autoLabel;
 p.naming=alias?'手动命名 · 原名为“'+p.autoLabel+'”':p.evidence;
}
function renameHub(p){
 show('修改商圈名称','<form id="renameForm"><label for="alias">商圈名称</label><input id="alias" required maxlength="36" autocomplete="off"><p>修改会同步到地图、排行、搜索和商圈 CSV。仅保留在当前页面，刷新或更换数据后重置。</p><div class="row"><button type="button" id="undoName">恢复自动命名</button><button class="primary">保存名称</button></div></form>');
 const input=$('#alias');input.value=p.label;input.select();
 const save=name=>{
   if(name)S.aliases.set(hubKey(p),name);else S.aliases.delete(hubKey(p));
   applyAlias(p);close();inspect(p);
 };
 $('#undoName').onclick=()=>save('');
 $('#renameForm').onsubmit=e=>{
   e.preventDefault();
   const name=input.value.trim();
   if(!name||S.hubs.some(h=>h!==p&&h.label===name)){
     input.setCustomValidity(name?'请使用可区分的商圈名称':'请输入名称');input.reportValidity();return;
   }
   save(name===p.autoLabel?'':name);
 };
 input.oninput=()=>input.setCustomValidity('');
}
function updateHubs(){
 S.hubs=M.peaks(S.shown,S.minimum.hub);
 HubNames.assign(S.hubs,S);
 S.hubs.forEach(applyAlias);
 S.hubPoints=M.hubPoints(S.hubs);
}
function updateFire(){
 S.firePoints=M.firePoints(S.shown,S.minimum.fire);
 S.fireSet=new Set(S.firePoints);
}
const minRange=$('#minRange'),minCount=$('#minCount');
function thresholdUI(){
 const hub=S.mode==='hub';
 $('#threshold').hidden=S.browse||(!hub&&S.mode!=='fire');
 if($('#threshold').hidden)return;
 const n=S.minimum[S.mode],floor=hub?5:1;
 $('#minLabel').textContent=hub?'商圈最低门店数':'烟火气最低门店数';
 minRange.min=minCount.min=floor;
 minRange.max=Math.max(hub?30:10,n);
 minRange.value=minCount.value=n;
 minRange.setAttribute('aria-valuetext',n+' 家');
}
function setMinimum(n){
 if($('#threshold').hidden)return;
 n=Math.min(30000,Math.max(+minRange.min,Math.round(n)));
 if(!Number.isFinite(n)||n===S.minimum[S.mode])return;
 S.minimum[S.mode]=n;clearTip();
 if(S.mode==='hub'){
   updateHubs();
   $('.metrics>div:nth-child(2) strong').textContent=S.hubs.length;
 }else updateFire();
 minRange.max=Math.max(+minRange.max,n);
 minRange.value=n;minRange.setAttribute('aria-valuetext',n+' 家');
 if(document.activeElement!==minCount)minCount.value=n;
 legend();MapView.schedule();
}
minRange.oninput=()=>{minCount.value=minRange.value;setMinimum(+minRange.value)};
minCount.oninput=()=>{if(minCount.value&&minCount.validity.valid)setMinimum(minCount.valueAsNumber)};
minCount.onchange=()=>{if(minCount.value)setMinimum(minCount.valueAsNumber);thresholdUI()};
minCount.onkeydown=e=>{if(e.key==='Enter')minCount.blur()};
minCount.onblur=thresholdUI;
function refresh(){
 clearTip();
 S.list=S.box?S.points.filter(p=>M.inside(p,S.box)):S.points;
 S.shown=S.list.filter(p=>S.brand.has(p.id));S.stats=M.stats(S.shown);
 updateHubs();updateFire();thresholdUI();
 S.area=M.area(S.box||S.bounds);
 const m=S.stats;
 $('#title').textContent=S.box?'框选区域':S.browse?'城市浏览':'区域概览';
 $('#bounds').innerHTML=S.box?S.area.toFixed(2)+' km² <button id="clearBox">取消范围</button>':'';
 if(S.box)$('#clearBox').onclick=()=>{S.box=null;refresh()};
 $('.metrics').innerHTML=['门店总数','识别商圈','茶咖均价'].map((t,i)=>'<div><small>'+t+'</small><strong>'+[m.total,S.hubs.length,money(m.avg).replace('¥','<span>¥</span>')][i]+'</strong></div>').join('');
 $('#density').innerHTML='<i>'+svg('flame')+'</i>烟火气密度<i>'+svg('help')+'</i><strong>'+(m.hot/S.area).toFixed(2)+'</strong><small>家/km²</small>';
 $('#selected').innerHTML='已选 <b>'+S.brand.size+'</b> / '+M.brands.length+' 个品牌';
 if(S.mode==='stay')StayUI.compute();
 brands();legend();MapView.schedule();
}
const marks=[
 '<path fill="#fff" d="M8 9 6 3l5 2 4-4 4 4 5-2-2 6Z"/><circle cx="15" cy="15" r="8" fill="white"/><ellipse cx="15" cy="24" rx="9" ry="5" fill="white"/><path d="M8 21h14" stroke="#ef3344" stroke-width="2"/><path d="M11 14h2m4 0h2m-6 3q2 2 4 0" stroke="#25262c" stroke-width="1.5" fill="none"/>',
 '<g transform="rotate(-9 15 15)"><text x="15" y="20" font-size="13" font-weight="900" fill="#d52818" text-anchor="middle">正新</text></g>',
 '<path d="M6 4q-2 7 8 9M10 3q-2 6 4 8m10-7q2 7-8 9m4-10q2 6-4 8" fill="none" stroke="white" stroke-width="1.4"/><path fill="white" d="M15 12 5 10l6 6 1 5 3 5 3-5 1-5 6-6Z"/>',
 '<text x="15" y="20" font-size="13" fill="white" text-anchor="middle">古茗</text>',
 '<circle cx="15" cy="15" r="11" fill="white"/><path d="M7 10q0-5 5-3l-1 4m12-1q0-5-5-3l1 4" fill="#19384f"/><ellipse cx="11" cy="15" rx="2.6" ry="3.5" fill="#19384f"/><ellipse cx="19" cy="15" rx="2.6" ry="3.5" fill="#19384f"/><path d="M13 19q2 3 4 0" fill="#19384f"/>',
 '<path d="M5 13Q1 6 10 7L8 3l6 3 3-4 3 6q7-2 6 6l-5-1v5l-3 2-2 6-6-2 3-5-2-4Z" fill="#ffecd6"/><path stroke="#a62429" fill="none" d="M4 12q9-7 19 0m-9 3 4 1"/>',
 '<circle cx="15" cy="15" r="12" stroke="white" fill="none"/><path d="M15 4l2 4 4-1-2 5q-4-3-8 0L9 7l4 1Zm-3 9q3-2 6 0l-1 5-2 1-2-1Zm-2 0q-3 4-4 3m4 0q-1 4-3 4m4-1-2 4m11-10q3 4 4 3m-4 0q1 4 3 4m-4-1 2 4" stroke="white" fill="white"/>'
];
function logo(b){return '<span class="logo" style="background:'+b.color+'">'+(marks[b.id]?'<svg viewBox="0 0 30 30" width="30" height="30">'+marks[b.id]+'</svg>':b.name[0])+'</span>'}
const category=()=>M.brands.filter(b=>S.category==='全部'||b.type===S.category);
function brands(){
 const counts=M.stats(S.list).counts,scroll=$('#brands').scrollTop;
 $$('#categories button').forEach(b=>b.classList.toggle('on',b.textContent===S.category));
 $('#brands').innerHTML=category().map(b=>'<label class="brand">'+logo(b)+b.name+'<small>'+counts[b.id]+' 家</small><input type="checkbox" aria-label="'+b.name+'" value="'+b.id+'" '+(S.brand.has(b.id)?'checked':'')+'></label>').join('');
 $('#brands').scrollTop=scroll;
}
$('#brands').onchange=e=>{const id=+e.target.value;S.brand[e.target.checked?'add':'delete'](id);refresh();$('#brands input[value="'+id+'"]').focus({preventScroll:true})};
$$('#categories button').forEach(b=>b.onclick=()=>{S.category=b.textContent;$('#brands').scrollTop=0;brands()});
$('#all').onclick=()=>{category().forEach(b=>S.brand.add(b.id));refresh()};
$('#none').onclick=()=>{category().forEach(b=>S.brand.delete(b.id));refresh()};
$('#reset').onclick=()=>{S.minimum={...M.defaultMin};S.box=null;S.category='全部';S.brand=ids();$('#brands').scrollTop=0;toggleBox(false);refresh();MapView.fit()};
function legend(){
 if(S.mode==='stay')return StayUI.legend();
 const m=S.stats;
 if(S.browse){
   $('#legend').innerHTML='<b>'+esc(S.city)+'</b><small>暂无门店数据</small><button id="lookupHere">查询门店</button>';
   $('#lookupHere').onclick=manage;return;
 }
 $('#legend').innerHTML=!m.total?'没有选中门店，请调整范围或品牌':({
 fire:!m.hot?'请选择蜜雪冰城或正新鸡排':heatLegend('烟火气',S.firePoints.length,'家'),
 hub:heatLegend('商圈热力',S.hubs.length,'处'),
 price:m.n?'<b>茶咖均价</b><span style="color:#098061">＜12 元</span><span style="color:#ad650b">12–＜20 元</span><span style="color:#8843bf">≥20 元</span>':'当前范围无茶咖门店',
 point:'<b>门店点位</b> '+m.total+' 家 · 点击查看详情'
 })[S.mode];
 const button=$('#legend .heatMin');
 if(button)button.onclick=()=>{panel(true);minCount.focus();minCount.select()};
}
function heatLegend(label,n,unit){
 const edit='<button class="heatMin" title="调整半径 500 米内最低门店数">≥ '+S.minimum[S.mode]+' 家</button>';
 return n?'<b>'+label+' · '+n+unit+'</b><small>低</small><em></em><small>高</small>'+edit:
  (S.mode==='hub'?'无达标商圈，需至少 2 个品牌':'无达标烟火气门店')+' · '+edit;
}
function mode(v){S.mode=v;StayUI.switchPanel(v);thresholdUI();clearTip();$$('#modes button').forEach(b=>b.classList.toggle('on',v===b.dataset.mode));legend();MapView.schedule()}
$$('#modes button').forEach(b=>b.onclick=()=>mode(b.dataset.mode));
function clearTip(){S.focus=null;$('#tip').hidden=true;MapView.schedule()}
function bands(m){
 return !m.n?'<p>无茶咖样本</p>':'<div class="band">'+m.bands.map((n,i)=>'<span style="background:'+['#1aa881','#ee952d','#975bd5'][i]+';width:'+(100*n/m.n)+'%"></span>').join('')+'</div><small>低于 12 元 / 12 至不足 20 元 / 20 元起</small><p>'+m.bands.map(n=>n+' 家').join('　·　')+'</p>';
}
function inspect(p,q={}){
 if(S.mode==='stay'&&q.stay)return StayUI.detail(q.stay);
 if(S.browse){notify('当前位置 '+p.lng.toFixed(5)+', '+p.lat.toFixed(5)+' · 点击“查询门店”获取数据');return}
 if(mobile())panel(false);
 S.focus={...p,cell:!!q.items||!!q.shop};MapView.schedule();
 const [x,y]=MapView.project(p),t=$('#tip'),m=M.stats(q.items||S.shown.filter(a=>M.distance(p,a)<=.5));
 const title=q.shop?p.name:q.items?'消费网格':p.label||'周边分析';
 t.innerHTML='<div class="row"><h2>'+esc(title)+'</h2><button class="close">'+svg('x')+'</button></div>'+
 (q.shop?'<p>'+M.brands[p.id].name+' · '+M.brands[p.id].type+(M.price(p)?' · 参考 '+money(M.price(p)):'')+'</p>':
 '<p>'+(q.items?'约 650 m 网格':'半径 500 m')+' · '+m.total+' 家门店</p>'+(q.items?'':'<p>烟火气样本 '+m.hot+' 家 · '+(m.hot/(Math.PI*.25)).toFixed(1)+' 家/km²</p>')+'<p>茶咖均价 <b>'+money(m.avg)+'</b> · '+m.n+' 家</p>'+bands(m))+
 (p.naming?'<div class="nameNote"><small>'+esc(p.naming)+'</small><button id="renameHub">修改名称</button></div>':'')+
 '<small>'+p.lng.toFixed(5)+', '+p.lat.toFixed(5)+' · '+S.crs+'</small>';
 t.hidden=false;t.querySelector('button').onclick=clearTip;
 if(p.naming)$('#renameHub').onclick=()=>renameHub(p);
 // Keep the selected map label visible beside the card or above it on small screens.
 t.style.maxHeight='';t.scrollTop=0;
 const left=MapView.left()+9,right=innerWidth-t.offsetWidth-9,bottom=$('#map').clientHeight-9;
 const gap=p.label?36+Math.min(p.label.length,12)*7:26;
 let tx=x+gap,ty=y-t.offsetHeight/2;
 if(tx>right){
   if(x-gap-t.offsetWidth>=left)tx=x-gap-t.offsetWidth;
   else{
     tx=x-t.offsetWidth/2;
     if(bottom-y>=220){
       ty=y+22;t.style.maxHeight=(bottom-ty)+'px';
     }else if(y>350){
       t.style.maxHeight=(y-150)+'px';ty=y-75-t.offsetHeight;
     }
   }
 }
 t.style.left=Math.max(left,Math.min(right,tx))+'px';
 t.style.top=Math.max(70,Math.min(bottom-t.offsetHeight,ty))+'px';
}
function locate(p){close();if(mobile())panel(false);MapView.go(p,15);inspect(p)}
$('#ranking').onclick=()=>{
 if(S.mode==='stay')return StayUI.ranking();
 if(S.browse)return manage();
 show('商圈排行','<p>'+S.source+' · 500 米内至少 '+S.minimum.hub+' 家、2 个品牌。得分为门店数加蜜雪、正新门店数。名称由附近分店名或地址推测，点击查看依据或修改名称。</p><select id="sort"><option value="score">按商圈得分</option><option value="hot">按烟火气样本数</option><option value="avg">按茶咖参考均价</option></select><div id="ranks"></div>');
 function render(){
   const k=$('#sort').value,rows=[...S.hubs].sort((a,b)=>b[k]-a[k]);
   $('#ranks').innerHTML=rows.map((p,i)=>'<button class="rank"><b>'+(i+1)+'</b><span>'+esc(p.label)+'<small>'+p.total+' 家 · 烟火气 '+p.hot+' 家 · '+money(p.avg)+'</small></span><strong>'+(k==='score'?p.score+' 分':k==='hot'?p.hot+' 家':money(p.avg))+'</strong></button>').join('')||'<p>没有满足条件的商圈，请放宽筛选。</p>';
   $$('.rank').forEach((b,i)=>b.onclick=()=>{mode('hub');locate(rows[i])});
 }
 $('#sort').onchange=render;render();
};
$('#search').onclick=()=>{
 if(S.mode==='stay')return StayUI.search();
 if(S.browse)return CityUI.picker();
 show('搜索地点','<input id="q" placeholder="搜索当前数据中的商圈或门店" autocomplete="off"><div id="hits"></div>');
 const input=$('#q');input.focus();
 input.oninput=()=>{
   const t=input.value.trim().toLowerCase(),list=[...S.hubs,...(S.demo?M.centers.filter(c=>!S.hubs.some(h=>h.anchor===c.name)):[]),...S.shown].filter(p=>(p.name||p.label).toLowerCase().includes(t)).slice(0,15);
   $('#hits').innerHTML=btn('findOther','查找全国城市或区县','pin')+(list.map((p,i)=>btn('result'+i,esc(p.name||p.label),'pin')).join('')||'<p>当前样本未匹配到地点。</p>');
   $('#findOther').onclick=()=>CityUI.picker(t);
   $$('#hits button:not(#findOther)').forEach((b,i)=>b.onclick=()=>{if(list[i].label)mode('hub');locate(list[i])});
 };input.oninput();input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();($('#hits button:not(#findOther)')||$('#findOther'))?.click()}};
};
$('#help').onclick=$('#density').onclick=()=>{
 if(S.mode==='stay')return StayUI.help();
 show('指标说明','<h3>烟火气密度</h3><p>当前选中的蜜雪冰城、正新鸡排共 '+S.stats.hot+' 家，除以分析面积 '+S.area.toFixed(2)+' km²。'+(S.box?'使用手动框选范围。':S.demo?'使用成都示例矩形。':S.osm?'使用查询矩形。':'使用全部样本外接矩形向四边各扩 250 米。')+'平移或缩放不会改变该范围。密度与门店总数使用全部已选样本。烟火气图仅绘制 500 米内含自身至少 '+S.minimum.fire+' 家蜜雪或正新的门店。调为 1 家可显示全部。两张热力图用高斯核平滑，带宽约 300 米（6–175 像素），颜色按当前视野峰值归一化。跨区比较请使用同面积框选密度，避免比较热力图颜色。</p><h3>商圈识别</h3><p>每个约 83 米网格取首个门店作候选中心。半径 500 米内至少 '+S.minimum.hub+' 家、2 个品牌，按门店数加烟火气样本数排序，同分优先品牌多者。中心相距不足 1 公里只保留优先者。商圈热力图使用达标商圈 500 米内的已选门店，每家只计算一次。它们是候选热点，边缘和漏收录会影响结果。</p><h3>商圈名称</h3><p>从中心 500 米内已选门店的分店名和地址提取地标、街区或道路，优先考虑多个品牌共同提及且离中心较近的名称。线索不足时显示相对附近区县参考点的方位或中心坐标。名称会随样本变化，不代表官方商圈或行政边界。模拟数据使用示例地标。</p><h3>茶咖消费结构</h3><p>选中 '+S.stats.n+' 家茶咖门店，每店等权。优先采用导入的单杯参考价，其余使用可调品牌假设价。正新鸡排不参与均价。地图按约 650 米网格汇总。</p>'+bands(S.stats)+'<div class="note">结果仅描述样本供给。折扣、客流、消费频次与非连锁店均未计入，无法据此推算居民收入、实际客单价或销售额。</div>'+btn('edit','调整品牌参考价','cup'));
 $('#edit').onclick=prices;
};
function prices(){
 show('品牌参考价 · 元 / 杯','<p>初始值为演示假设。仅对没有单店价格的茶咖生效，刷新页面后恢复初始值。</p><form id="prices">'+M.brands.filter(b=>b.price!=null).map(b=>'<label class="field">'+logo(b)+b.name+'<input type="number" data-id="'+b.id+'" value="'+b.price+'" step=".1" min=".1" max="1000" required></label>').join('')+'<button class="primary">应用价格</button></form>');
 $('#prices').onsubmit=e=>{e.preventDefault();$$('#prices input').forEach(i=>M.brands[i.dataset.id].price=+i.value);close();refresh();mode('price')};
}

