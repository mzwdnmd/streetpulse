/* StreetPulse | Web Mercator map, no third-party dependencies */
const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s));
const M=Model,S={mode:'fire',base:'sketch',demo:true,box:null,selecting:false,points:[],shown:[],hubs:[],brand:new Set(),focus:null};
const MapView=(()=>{
 const canvas=$('#map'),ctx=canvas.getContext('2d'),D=Math.PI/180;
 let W,H,center={lng:104.072,lat:30.656},zoom=13,world,unit,pending,drag,targets=[],auto=true;
 const displayCRS=()=>S.base==='amap'?'GCJ-02':S.base==='grid'?S.crs:'WGS84';
 const display=p=>Places.convert(p,S.crs,displayCRS());
 const pixels=(p,z=zoom)=>{p=display(p);const size=256*2**z;return [(p.lng+180)/360*size,(1-Math.asinh(Math.tan(p.lat*D))/Math.PI)/2*size]};
 const geo=(x,y)=>{const size=256*2**zoom;return Places.convert({lng:x/size*360-180,lat:Math.atan(Math.sinh(Math.PI*(1-2*y/size)))/D},displayCRS(),S.crs)};
 const project=p=>{const [x,y]=pixels(p);return [x-world[0]+W/2,y-world[1]+H/2]};
 const unproject=(x,y)=>geo(world[0]+x-W/2,world[1]+y-H/2);
 const left=()=>$('#panel').hidden||W<=800?0:$('#panel').getBoundingClientRect().right;
 function update(){
   center.lng=Math.max(-179.99,Math.min(179.99,center.lng));center.lat=Math.min(85,Math.max(-85,center.lat));
   world=pixels(center);unit=256*2**zoom/(40075.017*Math.cos(center.lat*D));schedule();
 }
 function go(p,z=zoom){
   auto=false;zoom=Math.max(6,Math.min(18,z));
   const [x,y]=pixels(p);center=geo(x-left()/2,y);update();
 }
 function fit(){
   clearTip();const [w,s,e,n]=S.box||S.bounds;
   const c={lng:(w+e)/2,lat:(s+n)/2},width=W-left(),height=H-145;
   const [x,y]=pixels({lng:w,lat:s},0),[x2,y2]=pixels({lng:e,lat:n},0);
   const z=S.demo&&!S.box?Math.log2(Math.max(57,Math.min(width/12.8,H/9.1))*40075*Math.cos(c.lat*D)/256):Math.log2(.9*Math.min(width/(x2-x),Math.max(height,130)/(y-y2)));
   go(c,z);auto=true;
 }
 function resize(){
   W=canvas.clientWidth;H=canvas.clientHeight;const r=Math.min(devicePixelRatio,2);
   canvas.width=Math.round(W*r);canvas.height=Math.round(H*r);ctx.setTransform(r,0,0,r,0,0);
   if(auto)fit();else update();
 }
 function schedule(){if(!pending)pending=requestAnimationFrame(()=>{pending=null;draw()})}
 function scale(delta,x=W/2+left()/2,y=H/2){
   const p=unproject(x,y);zoom=Math.max(6,Math.min(18,zoom+delta));
   const [a,b]=pixels(p);center=geo(a-x+W/2,b-y+H/2);auto=false;clearTip();update();
 }
 const colors=[[72,185,255,0],[55,211,241,95],[33,224,183,146],[114,231,81,169],[224,243,36,185],[255,210,18,204],[255,131,12,220],[255,65,17,235],[243,21,36,241],[212,6,54,244]];
 const priceColors=['#1aa881','#ee952d','#975bd5'];
 const heatmap=document.createElement('canvas');
 function heat(list){
   const step=3,w=Math.ceil(W/step),h=Math.ceil(H/step),r=Math.min(175,.30*unit)/step;
   if(!list.length)return;
   heatmap.width=w;heatmap.height=h;
   const field=new Float32Array(w*h),g=heatmap.getContext('2d'),im=g.createImageData(w,h);
   const sigma=Math.max(r,2),k=1/(2*sigma*sigma),span=Math.ceil(sigma*3);
   // Precompute separable kernel weights.
   const a=Array.from({length:span*2+1},(_,i)=>Math.exp(-((i-span)**2)*k));
   for(const p of list){
     const [x,y]=project(p).map(v=>Math.round(v/step));
     if(x<-span||x>=w+span||y<-span||y>=h+span)continue;
     for(let j=Math.max(0,y-span);j<Math.min(h,y+span+1);j++){
       const v=a[j-y+span];
       for(let i=Math.max(0,x-span);i<Math.min(w,x+span+1);i++)field[j*w+i]+=v*a[i-x+span];
     }
   }
   let max=0;for(const f of field)if(f>max)max=f;
   for(let i=0;i<field.length;i++){
     const f=field[i];if(f<.012)continue;
     const v=Math.min(8.99,9.7*Math.pow(f/Math.max(1,max),.58));
     const l=Math.floor(v);
     for(let j=0;j<4;j++)im.data[i*4+j]=colors[l][j]+(colors[l+1][j]-colors[l][j])*(v-l);
   }
   g.putImageData(im,0,0);ctx.drawImage(heatmap,0,0,W,H);
 }
 function circle(x,y,r,fill,line,lw=1.5){
   ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=fill;ctx.fill();
   if(line){ctx.strokeStyle=line;ctx.lineWidth=lw;ctx.stroke()}
 }
 function grid(){
   ctx.fillStyle='#edf3f0';ctx.fillRect(0,0,W,H);ctx.strokeStyle='#d5e3df';ctx.lineWidth=1;
   ctx.font='12px sans-serif';ctx.fillStyle='#758e86';
   const step=10**Math.floor(Math.log10(220/unit/111));
   const spacing=unit*111*step<65?step*5:step;
   const p=unproject(0,H),q=unproject(W,0);
   for(let a=Math.ceil(p.lng/spacing)*spacing;a<q.lng;a+=spacing){
     const x=project({lng:a,lat:center.lat})[0];ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,H);ctx.stroke();ctx.fillText(a.toFixed(4)+'°',x+4,H-28)
   }
   for(let a=Math.ceil(p.lat/spacing)*spacing;a<q.lat;a+=spacing){
     const y=project({lat:a,lng:center.lng})[1];ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(W,y);ctx.stroke();ctx.fillText(a.toFixed(4)+'°',W-75,y-4)
   }
 }
 function setBase(type){
   if(type==='osm')Base.retry();
   if(type==='vector')Base.resetVector();
   S.base=type;update();
 }
 function anchors(){
   const labels=[],active=S.place;
   const order=active?[active,...Places.top,...Places.all.filter(p=>p.city)]:Places.top;
   for(const p of order){
     if(p.city&&zoom<9&&p!==active)continue;
     const at=Places.convert(p,'WGS84',S.crs),[x,y]=project(at);
     if(x<0||y<0||x>W||y>H||labels.some(q=>Math.abs(x-q[0])<105&&Math.abs(y-q[1])<34))continue;
     labels.push([x,y]);ctx.save();ctx.font=p===active?'bold 17px sans-serif':'14px sans-serif';ctx.textAlign='center';
     ctx.lineWidth=4;ctx.strokeStyle='#fff';ctx.strokeText(p.name,x,y-10);
     ctx.fillStyle=p===active?'#008861':'#4a6d63';ctx.fillText(p.name,x,y-10);
     circle(x,y,p===active?5:3,ctx.fillStyle,'#fff');ctx.restore();
   }
 }
 function status(label,action){
   const el=$('#tileStatus');el.hidden=!label;
   if(el.textContent!==label)el.textContent=label;
   el.onclick=action||(()=>$('#layers').click());
 }
 function draw(){
   targets=[];ctx.save();
   let credit='',busy='',action;
   Base.displayVector(S.base==='vector');
   $('#amap').style.visibility=S.base==='amap'?'visible':'hidden';
   if(S.base==='amap'&&window.amapReady){
     ctx.clearRect(0,0,W,H);credit='GCJ-02 · 高德地图';
     const p=display(center);
     try{window.amapReady.setZoomAndCenter(zoom,[p.lng,p.lat],true)}
     catch{setBase('osm');ctx.restore();return}
   }else if(S.base==='sketch'){
     Base.sketch(ctx,project,unit,W,H);credit='成都示意底图 · 模拟点位';
   }else if(S.base==='vector'){
     const state=Base.vector(display(center),zoom,schedule);
     credit='<a href="https://openfreemap.org/" target="_blank" rel="noopener">OpenFreeMap</a> © <a href="https://openmaptiles.org/" target="_blank" rel="noopener">OpenMapTiles</a>';
     if(state==='loaded')ctx.clearRect(0,0,W,H);
     else{
       grid();anchors();
       busy=state==='failed'?'底图不可用 · 点击重试':'正在加载矢量底图…';
       if(state==='failed')action=()=>setBase('osm');
     }
   }else{
     grid();credit=S.crs+' 坐标网格';
     if(S.base==='osm'){
       const {ok,failed,total}=Base.online(ctx,world,zoom,W,H,schedule);
       if(!ok)anchors();
       credit=ok?'':'地名定位';
       if(total>0&&failed===total){
         setBase('vector');ctx.restore();return;
       }
       if(failed){busy='部分底图未加载 · 重试';action=()=>setBase('osm')}
       else if(ok<total)busy='正在加载街道图…';
     }else anchors();
   }
   status(busy,action);
   const osm=S.base==='osm'||S.base==='vector'||S.osm;
   const attr=credit+(osm?' <a target="_blank" rel="noopener" href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a>':'');
   if($('#credit').innerHTML!==attr)$('#credit').innerHTML=attr;
   if(S.mode==='fire')heat(S.firePoints||[]);
   if(S.mode==='stay')heat(S.stayHeat||[]);
   if(S.mode==='hub')heat(S.hubPoints||[]);
   if(S.mode==='point')for(const p of S.shown){
     const [x,y]=project(p);if(x<0||x>W||y<0||y>H)continue;
     const r=unit>170?7:5;
     circle(x,y,r,M.brands[p.id].color,'white');
     targets.push({x,y,w:r+3,h:r+3,p,shop:true});
   }
   if(S.mode==='price'){
     const cells=new Map(),size=.65*256*2**zoom/(40075.017*Math.cos((S.bounds[1]+S.bounds[3])/2*D));
     for(const p of S.shown)if(M.price(p)!=null){
       const [x,y]=pixels(p),key=Math.floor(x/size)+','+Math.floor(y/size);
       if(!cells.has(key))cells.set(key,{x:Math.floor(x/size)*size-world[0]+W/2,y:Math.floor(y/size)*size-world[1]+H/2,items:[]});
       cells.get(key).items.push(p);
     }
     for(const {x,y,items} of cells.values()){
       const v=M.stats(items).avg;if(x>W||y>H||x+size<0||y+size<0)continue;
       const color=priceColors[v<12?0:v<20?1:2],a=x+size/2,b=y+size/2;
       const r=Math.max(4,Math.min(32,.46*size,11+Math.sqrt(items.length)*3));
       circle(a,b,r,color+'e8','white',2);
       if(r>=14){ctx.fillStyle='white';ctx.textAlign='center';ctx.font='bold 13px sans-serif';ctx.fillText('¥'+Math.round(v),a,b+4)}
       targets.push({x:a,y:b,w:r,h:r,p:unproject(a,b),items});
     }
   }
   if(S.mode==='hub'||S.mode==='fire'||S.mode==='stay'){
     const hubs=S.mode==='stay'?S.tea:S.mode==='hub'?S.hubs:S.hubs.filter(c=>c.near.some(({p})=>S.fireSet.has(p)));
     if(S.mode==='hub')for(const p of hubs){
       const [x,y]=project(p),r=Math.max(6,unit*.5);
       targets.push({x,y,w:r,h:r,r,p});
     }
     const placed=[];let max=Math.max(W<700?5:10,Math.floor((W-left())*H/32000));
     for(const p of hubs){
       const label=p.label;
       const [x,y]=project(p),t=label.length>12?label.slice(0,11)+'…':label,b=y-Math.max(36,Math.min(65,unit*.54));
       ctx.font='600 14px "Microsoft YaHei",sans-serif';const w=ctx.measureText(t).width+42;
       if(x<left()+w/2+5||x>W-w/2-8||b<(S.mode==='stay'?108:84)||b>H-45||placed.some(q=>Math.abs(x-q.x)<(w+q.w)/2+14&&Math.abs(b-q.b)<60))continue;
       placed.push({x,b,w});ctx.save();ctx.translate(x,b);ctx.shadowColor='#10282438';ctx.shadowBlur=9;ctx.shadowOffsetY=3;
       ctx.fillStyle='white';ctx.beginPath();ctx.roundRect(-w/2,-16,w,32,9);ctx.fill();ctx.shadowColor='transparent';
       ctx.beginPath();ctx.moveTo(-6,15);ctx.lineTo(0,21);ctx.lineTo(6,15);ctx.fill();
       ctx.fillStyle='#25312c';ctx.textAlign='center';ctx.fillText(t,9,5);
       if(S.mode==='stay'&&p.expansion){
         const a=p.epoch;
         ctx.fillStyle=a.newArea===true?'#096b54':a.newArea===false?'#466078':'#8a5613';
         ctx.font='600 11px sans-serif';
         const tw=ctx.measureText(a.label).width+14;
         ctx.beginPath();ctx.roundRect(-tw/2,-32,tw,18,5);ctx.fill();
         ctx.fillStyle='white';ctx.fillText(a.label,0,-19);
       }
       ctx.translate(-w/2+8,-10);ctx.scale(.83,.83);
       ctx.fillStyle=S.mode!=='fire'?'#008761':'#ff6526';
       ctx.fill(new Path2D(S.mode!=='fire'?'M12 1C-4 2 3 16 12 23C21 16 28 2 12 1 M12 6a4 4 0 1 0 .01 0':'M12 1C14 8 6 9 8 14Q4 13 5 9C-2 21 12 26 17 21Q25 15 12 1'));
       circle(12,S.mode!=='fire'?10:17,3,'white');ctx.restore();
       targets.push({x,y:b,w:w/2,h:18,p});
       if(placed.length>=max)break;
     }
   }
   if(S.mode==='stay')StayUI.draw(ctx,project,targets,W,H);
   if(S.box||drag?.box){
     const [w,s,e,n]=drag?.box||S.box,[x,y]=project({lng:w,lat:n}),[a,b]=project({lng:e,lat:s});
     ctx.save();ctx.fillStyle='#1c322b33';ctx.beginPath();ctx.rect(0,0,W,H);ctx.rect(x,y,a-x,b-y);ctx.fill('evenodd');
     ctx.strokeStyle='#008861';ctx.setLineDash([7,5]);ctx.lineWidth=2;ctx.strokeRect(x,y,a-x,b-y);ctx.restore();
   }
   if(S.focus&&S.mode!=='stay'){const [x,y]=project(S.focus);circle(x,y,S.focus.cell?7:unit*.5,'#ffffff28','#183d34',2);circle(x,y,5,'#193a34','white')}
   ctx.restore();
   const d=[.01,.02,.05,.1,.2,.5,1,2,5,10,20,50,100].filter(n=>unit*n<95).pop()||.01;
   $('#scale').textContent=d>=1?d+' km':Math.round(d*1000)+' m';$('#scale').style.width=d*unit+'px';
 }
 const pos=e=>[e.clientX,e.clientY-canvas.getBoundingClientRect().top];
 const hit=(x,y)=>targets.findLast(q=>q.r?Math.hypot(x-q.x,y-q.y)<=q.r:Math.abs(x-q.x)<=q.w&&Math.abs(y-q.y)<=q.h);
 const fingers=new Map();let pinch;
 canvas.onpointerdown=e=>{
   if(e.button!==0)return;
   const [x,y]=pos(e);canvas.setPointerCapture(e.pointerId);fingers.set(e.pointerId,[x,y]);clearTip();
   if(fingers.size===2){drag=null;const [a,b]=[...fingers.values()];pinch=Math.hypot(a[0]-b[0],a[1]-b[1]);return}
   drag={x,y,world,start:unproject(x,y)};
 };
 canvas.onpointermove=e=>{
   const [x,y]=pos(e);
   if(fingers.has(e.pointerId))fingers.set(e.pointerId,[x,y]);
   if(fingers.size===2){
     const [a,b]=[...fingers.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);
     if(d&&pinch)scale(Math.log2(d/pinch),(a[0]+b[0])/2,(a[1]+b[1])/2);pinch=d;return;
   }
   if(!drag){canvas.style.cursor=S.selecting?'crosshair':hit(x,y)?'pointer':'grab';return}
   const dx=x-drag.x,dy=y-drag.y;
   if(!drag.moved&&Math.hypot(dx,dy)<4)return;drag.moved=true;
   if(S.selecting){drag.box=M.extent([drag.start,unproject(x,y)]);schedule()}
   else{canvas.style.cursor='grabbing';center=geo(drag.world[0]-dx,drag.world[1]-dy);auto=false;update()}
 };
 canvas.onpointercancel=e=>{fingers.delete(e.pointerId);drag=null;schedule()};
 canvas.onpointerup=e=>{
   fingers.delete(e.pointerId);if(!drag)return;
   const [x,y]=pos(e),q=hit(x,y),d=drag;drag=null;canvas.style.cursor='';
   if(S.selecting){
     if(!d.box||M.area(d.box)<.001){notify('请拖动鼠标，框出一个更大的区域');schedule();return}
     S.box=d.box;toggleBox(false);refresh();if(mobile())panel(true);return;
   }
   if(!d.moved)inspect(q?.p||unproject(x,y),q);
 };
 canvas.onwheel=e=>{e.preventDefault();scale(Math.max(-.6,Math.min(.6,-e.deltaY*.003)),...pos(e))};
 canvas.onkeydown=e=>{const dir={ArrowLeft:[-90,0],ArrowRight:[90,0],ArrowDown:[0,90],ArrowUp:[0,-90]}[e.key];if(dir){clearTip();center=geo(world[0]+dir[0],world[1]+dir[1]);auto=false;update()}if(e.key==='+'||e.key==='-')scale(e.key==='+'?1:-1)};
 $('#fit').onclick=fit;$('#plus').onclick=()=>scale(.5);$('#minus').onclick=()=>scale(-.5);
 return {fit,resize,go,setBase,schedule,project,center:()=>unproject((W+left())/2,H/2),left};
})();
