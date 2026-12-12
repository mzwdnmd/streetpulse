/* City browsing is independent of POI requests. Only recent place codes persist. */
const CityUI=(()=>{
 const hot=['110000','310000','440100','440300','510100','500000','330100','420100','430100','320100','610100','320500','120000','370200','350200','530100'];
 const {all,top,byCode,provinces}=Places;
 const nameOf=p=>p.name.replace(/市$|特别行政区$/,'');
 const path=p=>[p.province,p.city?.name].filter(Boolean).join(' · ');
 const recent=()=>{try{return JSON.parse(localStorage.getItem('sp-cities')||'[]').filter(k=>byCode.has(k))}catch{return []}};
 function remember(code){
   try{localStorage.setItem('sp-cities',JSON.stringify([code,...recent().filter(k=>k!==code)].slice(0,6)))}catch{}
 }
 const buttons=items=>items.map(p=>'<button type="button" class="placeBtn'+(p===S.place?' chosen':'')+'" data-place="'+p.code+'">'+esc(nameOf(p))+'</button>').join('');
 const regionLabel=p=>p.city?p.city.name+' · '+p.name:p.name;
 function choose(p){
   remember(p.code);close();
   if(mobile())panel(false);
   if(p===S.place&&!S.demo){MapView.fit();return}
   const r=p.city?4:10;
   const bounds=M.extent([M.offset(p,-r,-r*.69),M.offset(p,r,r*.69)]);
   S.info='仅浏览底图，尚未查询门店。';
   loadData([],'待查门店','WGS84',p.name,bounds,p);mode('fire');
   try{history.replaceState(null,'','#city='+p.code)}catch{}
 }
 function picker(start='',onPick=choose){
   const historyList=recent().map(code=>byCode.get(code));
   show('选择城市或区县','<div id="cityPicker"><div class="findCity">'+svg('search')+'<input id="cityQuery" aria-label="搜索城市或区县" autocomplete="off" placeholder="城市、区县、拼音、首字母或区划码" value="'+esc(start)+'"></div><div id="placeHits" hidden></div><div id="browseCity">'+
     (historyList.length?'<h3>最近访问</h3><div class="placeGrid">'+buttons(historyList)+'</div>':'')+
     '<h3>热门城市</h3><div class="placeGrid">'+buttons(hot.map(c=>byCode.get(c)))+'</div>'+
     '<h3>按省份查找</h3><select aria-label="省级地区" id="province">'+Array.from(provinces.keys()).map(v=>'<option>'+esc(v)+'</option>').join('')+'</select><div class="placeGrid" id="provinceCities"></div>'+
     '<div id="localDistricts"></div></div><small>已收录 '+top.length+' 个城市和地区。点击地点先查看地图，查询门店需另选数据源。</small></div>');
   const q=$('#cityQuery'),province=$('#province'),hits=$('#placeHits'),box=$('#cityPicker');
   province.value=S.place?.province||'四川';
   const filter=()=>{
     const items=provinces.get(province.value);
     $('#provinceCities').innerHTML=buttons(items);
     const c=items.length===1?items[0]:S.place?.city||S.place;
     const subs=c&&c.province===province.value?all.filter(p=>p.city===c):[];
     $('#localDistricts').innerHTML=subs.length?'<h3>'+esc(c.name)+' · 区县</h3><div class="placeGrid">'+buttons(subs)+'</div>':'';
   };
   province.onchange=filter;filter();
   const search=()=>{
     const t=q.value.trim();hits.hidden=!t;$('#browseCity').hidden=!!t;
     if(!t)return;
     const list=Places.search(t);
     hits.innerHTML=list.slice(0,60).map(p=>'<button type="button" data-place="'+p.code+'"><b>'+esc(p.name)+'</b><small>'+esc(path(p))+' '+(/^\d/.test(p.code)?p.code:'')+'</small></button>').join('')||'<p>没有找到匹配的城市或区县，请尝试上级城市名。</p>';
     hits.scrollTop=0;
   };
   box.onclick=e=>{const b=e.target.closest('[data-place]');if(b)onPick(byCode.get(b.dataset.place))};
   q.oninput=search;q.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing&&q.value.trim()){e.preventDefault();e.stopPropagation();hits.querySelector('button')?.click()}};
   search();if(!mobile())q.focus();
 }
 function start(){
   $('#city').onclick=()=>picker();
   $('#city').title='选择城市或区县';
   $('#openAmap').onclick=amapForm;$('#openOsm').onclick=osmForm;$('#openFile').onclick=importForm;
   $('#backDemo').onclick=()=>{demo();mode('fire')};

 }
 return {picker,choose,start,regionLabel};
})();
