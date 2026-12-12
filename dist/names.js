/* StreetPulse • local place inference, independent of scores and map provider. */
const HubNames=(()=>{
 const M=typeof module==='undefined'?Model:require('./model.js');
 const P=typeof module==='undefined'?Places:require('./places.js');
 const brand=new RegExp('^(?:'+M.brands.map(b=>b.name+'|'+b.pattern).join('|')+'|coffee|臻选|精选茶饮|茶坊|[·-])+','i');
 const generic=/^(?:店|门店|分店|总店|旗舰|臻选|外送|外卖|精选茶饮|茶饮|咖啡|奶茶|饮品|鸡排|冰淇淋与茶|购物中心|商业中心|商业街|步行街|美食城|美食街|广场|地铁站|火车站|公交站|大学|商城|商场|商圈|中心|市区|市中心|东区|西区|南区|北区|本店|示例|新店|测试|东门|西门|南门|北门|一楼|二楼|[一二三四五六七八九十\d]+号?)$/;
 const reject=/营业|装修|闭店|停业|已关闭|开业|外送专|外卖专|暂停|迁址|即将|筹备|自提|专送|主题|形象店|联名|快闪|店铺|测试店|示例店|取餐|限时/;
 const tidy=s=>String(s||'').normalize('NFKC').replace(/\s+/g,'').replace(/mall/ig,'MALL').replace(/soho/ig,'SOHO');
 function clean(s,city){
   s=tidy(s).replace(brand,'').replace(/店[·-].*$/,'店');
   if(!s||reject.test(s)||/[<>="]/.test(s))return '';
   s=s.replace(/(?:臻选旗舰|旗舰|黑金|概念|外带|快取|标准|体验|分)?店$/,'')
     .replace(/(?:[A-Z]馆|[A-Z]座|\d+[A-Z]?号(?:门|楼|口)|[BF]?\d+F|[一二三四五六七八九十\d]+层|大堂|[东南西北中]区(?:[东南西北]段)?|[东南西北]门[东南西北]?|[·-])+$/i,'')
     .replace(/(中心|广场|商城|大厦|SOHO|MALL|商场|国贸)(?:门|金街|[一二三四五六七八九\d]+号?)$/,'$1')
     .replace(/(地铁站)(?:[A-Z]\d?口?)?$/,'$1').replace(/商圈$/,'');
   if(city&&s.startsWith(city)){
     const part=s.slice(city.length).replace(/^市/,'');
     if(!s.includes("市百货")&&part.length>=2&&!/^(?:大学|师范大学|理工大学|交通大学|科技大学|工业大学|航空航天大学|邮电大学|站|[东西南北]站|路|大街|大厦|饭店|广场|中心|坊|银行|体育馆|博物馆|市百货)/.test(part)&&!generic.test(part))s=part;
   }
   if(!/^[\p{Script=Han}A-Za-z0-9·&-]{2,18}$/u.test(s)||!/[一-龥A-Za-z]{2}/.test(s)||generic.test(s)||s===city||s===city+'市'||M.brands.some(b=>b.re.test(s)))return '';
   return s;
 }
 function branch(p,city){
   const name=tidy(p.name),parts=[...name.matchAll(/\(([^()]+)\)/g)];
   for(const [,part] of parts){
     const s=clean(part,city);
     if(s)return s;
   }
   return clean(name.split('(')[0],city);
 }
 function road(p,city){
   const addr=tidy(p.address).replace(/^.*?(?:省|自治区)/,'').replace(/^.{1,8}?市/,'').replace(/^.{1,8}?[区县]/,'').replace(/^.{1,8}?(?:街道|镇)/,'');
   const m=addr.match(/^([一-龥]{1,9}?(?:大道|大街|路|街(?!道)|巷|胡同))/);
   return m?clean(m[1],city):'';
 }
 // Each shop votes once per candidate. Reward independent brands and proximity.
 function choose(near,city,district){
   const rows=near.map(({p,d})=>({p,d,name:branch(p,city),street:road(p,city)}));
   const names=new Set(rows.map(r=>r.name).filter(Boolean));
   const roots=new Set();
   for(const s of names){
     const root=s.match(/^(.{2,}?)(?:地铁站|太古里|SOHO|万达广场|步行街|购物中心|大融城|万象城|商业街|商场|银座|来福士|枢纽|商城)/)?.[1];
     if(root&&root.length>=3&&clean(root,city))roots.add(root);
     const area=s.match(/^(.{2,6}?(?:村|屯|街|巷|桥|里|湾|井|寺|口|湖|滩|园|路|胡同|广场))/)?.[1];
     if(area&&clean(area,city))roots.add(area);
   }
   const votes=new Map();
   function vote(key,r,factor,source){
     const k=source+key;
     if(!votes.has(k))votes.set(k,{key,source,brands:new Set(),count:0,score:0,exact:0,variants:new Set()});
     const v=votes.get(k);
     v.variants.add(r.name);v.count++;v.brands.add(r.p.id);v.score+=factor*(1.55-2*r.d);
     if(r.name===key||source==='地址')v.exact++;
   }
   const candidates=new Set([...names,...roots]);
   for(const r of rows){
     if(r.name){
       vote(r.name,r,1,'分店名');
       // Enumerate bounded substrings instead of comparing every pair of shops.
       const found=new Set();
       for(let i=0;i<r.name.length;i++)for(let j=i+(i?3:2);j<=r.name.length;j++){
         const root=r.name.slice(i,j);
         if(root!==r.name&&candidates.has(root)&&!found.has(root)){
           found.add(root);vote(root,r,i===0 ? .88 : .72,'分店名');
         }
       }
     }
     if(r.street)vote(r.street,r,.45,'地址');
   }
   const options=[...votes.values()].filter(v=>v.exact||v.variants.size>=2);
   for(const v of options){
     v.score+=Math.min(5,v.brands.size-1)*(v.source==='地址' ? .29 : .84);
     if(!v.exact)v.score*=v.key.length<3 ? .48 : .94;
     if(v.key===district||v.key===district.replace(/[区县市]$/,''))v.score*=.18;
     if(v.key.length===2&&v.exact===1&&v.count>=4)v.score*=.78;
     if(/(?:广场|购物中心|步行街|商城|大街|太古里|万象城)$/.test(v.key))v.score*=1.14;
     if(/^(万达广场|万达|银座|新世界|太古里|万象城)$/.test(v.key))v.score*=.76;
     if(v.key.length>10)v.score*=.83;
   }
   return options.sort((a,b)=>b.score-a.score||b.exact-a.exact||a.key.localeCompare(b.key,'zh'))[0];
 }
 function nearest(p,items){
   let anchor,d=Infinity;
   for(const q of items){
     const dist=M.distance(p,q);
     if(dist<d){d=dist;anchor=q}
   }
   return {anchor,d};
 }
 const direction=(p,a)=>['北','东北','东','东南','南','西南','西','西北'][(Math.round(Math.atan2((p.lng-a.lng)*Math.cos(p.lat*Math.PI/180),p.lat-a.lat)*4/Math.PI)+8)%8];
 function assign(hubs,{demo=false,crs='WGS84',place=null}={}){
   const grouped=new Map();
   for(const h of hubs){
     const pos=P.convert(h,crs,'WGS84');
     const {anchor,d}=nearest(pos,demo?M.centers:P.all);
     const local=place||(d<45?anchor:null);
     const city=(local?.city||local)?.name.replace(/市$/,'')||'';
     const v=demo?null:choose(h.near,city,anchor.name);
     if(demo){
       h.anchor=anchor.name;
       h.shortName=anchor.name+(d>.8?direction(pos,anchor)+'侧':'');
       h.naming='成都模拟数据 · 最近的示例地标';
     }else if(v){
       h.shortName=v.key;
       h.naming=(v.count===1?'单店线索':'自动推测')+' · 500 米内 '+v.count+' 家门店、'+v.brands.size+' 个品牌的'+v.source+'含“'+v.key+'”';
     }else if(d<45){
       h.shortName=anchor.name+(d<.4?'附近':direction(pos,anchor)+d.toFixed(1)+'公里');
       h.naming='缺少分店地名，按最近的区县或城市参考点估算方位';
     }else{
       h.shortName=h.lng.toFixed(3)+'° / '+h.lat.toFixed(3)+'°';
       h.naming='缺少地名线索，显示中心经纬度';
     }
     if(!grouped.has(h.shortName))grouped.set(h.shortName,[]);
     grouped.get(h.shortName).push(h);
   }
   for(const [name,group] of grouped){
     const center={lng:0,lat:0},used=new Set();
     for(const h of group){center.lng+=h.lng/group.length;center.lat+=h.lat/group.length}
     for(const h of group){
       let suffix=group.length===1?'':direction(h,center)+'侧';
       if(used.has(suffix))suffix+=' · '+h.lng.toFixed(3)+','+h.lat.toFixed(3);
       used.add(suffix);
       h.autoLabel=name+'商圈'+(suffix?'（'+suffix+'）':'');
       h.label=h.autoLabel;h.evidence=h.naming;
     }
   }
   return hubs;
 }
 return {assign};
})();
if(typeof module!=='undefined')module.exports=HubNames;
