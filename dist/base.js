/* Original illustrative basemap for the simulation only. Local coordinates in km. */
const Base=(()=>{
 const anchor={lng:104.061,lat:30.657};
 const roads=[
 'M-13 -1L-4 -.62 -2 -.4 0 0 1.8 .32 4 1.6 8 2.4 15 4',
 'M-1 -13L-.32 -4.5 -.24 -2 0 0 .38 2.4 .7 5 1 12',
 'M-13 -9L-5 -4.6 -3.1 -3.5 -1 -1.6 -.7 -.7 -.42 1.4 -1.8 2.7 -5 5 -11 10',
 'M-12 5L-5 2.5 -3.1 1.55 0 .7 2 .14 5 -2.6 12 -8',
 'M-8 12L-4 5 -2 2.9 -1.2 1 -.55 -1.4 .3 -3.3 2 -10',
 'M-5 -11L-2 -4 -.8 -2.9 1.5 -2.45 3.5 -1 6 -.9 12 -1',
 'M-2 -12L-1.8 -5 -1.8 -2 -1.5 .6 -1 4 -.7 10',
 'M-12 -3L-4 -2 -2 -1.6 2 -1.2 7 -3 13 -4.8',
 'M-9 1.5L-5 .57 -2.4 .45 -.7 .32 1.1 .8 2.1 1.5 7.3 5.8 12 9',
 'M1 -10L1.1 -3.6 1.35 -.3 1.6 .9 2.4 3 3.7 10',
 'M-9 8L-5 6.3 -2.2 5.6 3 4.6 8 3.3 13 3',
 'M-3 10L-2.8 5 -2.1 3 -3 .4 -5.6 -1 -11 -1.8',
 'M-12 -6L-6.8 -5.3 -4.7 -5.6 -1.2 -5.5 1 -5 5 -5.8 13 -6',
 'M-7 -9L-6 -3 -5 1.7 -5.5 4.1 -6 9',
 'M-5 11L-3.2 6 -2 3.8 1 2.7 4 2.4 8 1.2 14 1',
 'M-3 9L-.4 4.2 2.3 1.6 3.8 .1 6 -.5 13 -.3',
 'M3 11L2 4 .7 1.4 .6 .2 1.25 -1.9 4 -7 5 -13',
 'M-8 10L-7 4 -7.6 -1 -8 -8',
 'M4 -11L3 -5 3 -2.1 4.3 1 5.3 3 7 8',
 'M7 -11L5.7 -6 5 0 6.7 1.1 9 4 15 7'
 ];
 const rings=[
 'M-3 -.3Q-3 -1 -2.7 -1.8L-2 -2.65 Q-1.7 -2.95 -1.3 -3L.5 -3 Q1.7 -2.9 2.15 -2.4L3.1 -1.28Q3.35 -.9 3.3 -.35L3.27 1.46Q3.2 2 2.85 2.24L1.64 2.74Q1.25 2.9 .7 2.93L-1 3.04Q-1.6 3 -1.9 2.5L-2.83 1.15Q-3.1 .8 -3 -.3Z',
 'M-4.65 -.5L-4.48 -2.3Q-4.35 -2.85 -4 -3.1L-2.25 -4.22Q-1.7 -4.5 -.9 -4.44L1.65 -4.23Q2.2 -4.23 2.75 -3.8L4.37 -2.45Q4.93 -1.95 4.95 -1.35L4.95 1Q4.96 1.86 4.32 2.33L2.31 4.14Q1.7 4.62 1.22 4.59L-1.19 4.6Q-1.92 4.6 -2.35 4.05L-4.37 1.45Q-4.83 .85 -4.65 -.5Z',
 'M-7 -.2Q-7.6 -3.3 -5.6 -5.4Q-2.7 -8 .6 -7.8Q4 -7.8 6 -5.2Q8 -2.8 8 .65L7.9 2Q7.8 3 6.8 4.3L4.7 6.45Q3.4 7.6 .8 7.6Q-2.2 7.85 -3.5 6.75L-6 3.5Q-7.25 1.7 -7 -.2Z'
 ];
 const rivers=[
 'M-14 -5Q-9 -4 -8 -2.5T-6 -.8 C-5 .13 -4.4 -.73 -3.8 .03S-2.7 .19 -2.37 .66S-1.8 1.3 -.7 1.16S.3 1.56 1 1.36Q1.62 1.19 2 1.63T3.08 1.92 C3.38 2.1 2.71 2.8 3.41 3.1S3.34 4.1 2.36 4.48S2.7 5.6 1.5 6.05S2 7.7 .6 8S-1 11 -2 14',
 'M-12 -9C-10 -8 -8 -5 -6 -5.04S-3.7 -3.25 -2.65 -2.8Q-2 -2.52 -1.15 -2.51T.42 -2.75Q1 -2.75 1.33 -2.21T2.4 -1.74Q2.94 -1.6 2.53 -.66T2.36 .66Q2.48 1.67 2 1.63',
 'M-11 -2Q-6 -3.6 -4.7 -1.8T-2.37 .66',
 'M8 -12C9 -6 6 -7 7 -4S5 -.45 6.9 .86S6.8 5 8 5S9 9 7 12'
 ];
 const parks=[[-4,.8,.95,.55],[-1,.24,.36,.24],[-1.75,1.55,.55,.28],[2.6,3.35,.66,.75],[3.45,-.55,.43,.57],[-5.5,-1.7,.45,.65],[-5,3.22,.58,.7],[.27,-3.5,.46,.25],[-2.22,-4.9,.58,.43],[1.9,-3.67,.75,.36],[5.7,-1.5,.68,.35],[4.5,4.6,.8,.8],[-6.8,1.5,.56,.7],[.9,5.8,.7,.44],[-.7,-1.2,.23,.31]];
 const labels=[[-2.05,-.2,'青羊区'],[3.45,-3.55,'成华区'],[-2.35,-3.67,'金牛区'],[-2.77,3.24,'武侯区'],[3.73,.84,'锦江区'],[-4.08,.81,'浣花溪公园'],[.02,-.22,'天府广场'],[-.89,.4,'人民公园'],[2.18,3.45,'四川大学'],[-2.08,1.83,'锦里'],[.26,-4.4,'火车北站'],[3.53,-.57,'新华公园'],[-5.48,-1.8,'金沙遗址'],[-1.95,-2,'西南交大附院'],[.18,-1.01,'骡马市'],[4.3,2.16,'牛市口'],[5.9,-1.65,'东郊记忆'],[.5,5.27,'火车南站'],[-3.72,4.32,'红牌楼'],[1.32,-1.56,'太升南路'],[-.83,-3.5,'人民北路'],[.64,2.5,'省体育馆'],[-3.56,-2.22,'抚琴'],[3.13,-1.93,'电子科技大学'],[.34,1.37,'锦 江'],[5.89,.48,'万象城'],[-5.24,2.3,'龙爪堰'],[-1.55,4.25,'永丰'],[-4.7,-3.66,'茶店子'],[3.9,3.61,'东湖公园'],[-.4,-5.76,'五块石'],[.21,-2.25,'文殊院'],[2.92,1.92,'九眼桥'],[-4.4,-.23,'光华村'],[1.73,4.33,'桂溪'],[-6.4,-3.32,'一品天下'],[-.47,1.9,'华西坝'],[-2.2,.69,'青羊宫'],[2.49,-.18,'东门大桥'],[3.45,5.1,'琉璃场'],[5.7,-4.67,'八里庄']];
 function sketch(ctx,project,unit,W,H){
   const [cx,cy]=project(anchor);
   ctx.fillStyle='#e9edeb';ctx.fillRect(0,0,W,H);
   ctx.save();ctx.translate(cx,cy);ctx.scale(unit,unit);
   const u=Math.max(60,Math.min(unit,150)),rnd=Model.random(93);
   const path=(d,color,width)=>{ctx.strokeStyle=color;ctx.lineWidth=width/u;ctx.stroke(new Path2D(d))};
   ctx.lineJoin='round';ctx.lineCap='round';
   // Variable, rotated blocks clipped to each neighbourhood.
   for(let i=-9;i<9;i++)for(let j=-7;j<7;j++){
     const a=i*1.55,b=j*1.55;
     if(a*unit+cx>W||(a+1.55)*unit+cx<0||b*unit+cy>H||(b+1.55)*unit+cy<0)continue;
     const r=Model.random(1571+(i+9)*6731+j*213);
     ctx.save();ctx.beginPath();ctx.rect(a,b,1.55,1.55);ctx.clip();
     ctx.translate(a+.775,b+.775);ctx.rotate((r()-.43)*.9);
     for(let x=-1.3;x<1.3;){
       let dx=.085+r()*.14;
       for(let y=-1.3;y<1.3;){
         const dy=.08+r()*.17;
         ctx.fillStyle=r()<.045?'#d7e9d4':r()<.42?'#e3e8e7':'#e8ecea';
         ctx.fillRect(x,y,dx-.015,dy-.018);
         if(r()<.84){ctx.fillStyle='#dce2e180';ctx.fillRect(x+.012,y+.012,dx*.52,dy*.33)}
         ctx.fillStyle='#fffffff2';ctx.fillRect(x,y,dx,r()*.015+.008);y+=dy;
       }
       ctx.fillStyle='white';ctx.fillRect(x,-1.3,r()*.02+.01,2.6);x+=dx;
     }
     ctx.restore();
   }
   const blob=(x,y,w,h)=>{
     ctx.beginPath();
     for(let i=0;i<16;i++){let a=i*Math.PI/8,f=.68+rnd()*.5;ctx.lineTo(x+Math.cos(a)*w*f,y+Math.sin(a)*h*f)}
     ctx.closePath();ctx.fill();
   };
   ctx.fillStyle='#c7e5c4';parks.forEach(v=>blob(...v));
   for(let i=0;i<210;i++)blob(rnd()*22-11,rnd()*18-9,.07+rnd()*.21,.06+rnd()*.21);
   rivers.forEach((d,i)=>{path(d,'#c2e4d6',i>1?7:12);path(d,'#97d2f2',i>1?4:8.5)});
   const minor=roads.concat(rings);
   for(let n=0;n<2;n++){
     for(let i=0;i<minor.length;i++){
       const d=minor[i],ring=i>=roads.length;
       path(d,n===0?'#d4dbda':ring?'#fffdf7':'#ffffff',(ring?6.6:3.9)+(n===0?2:0));
       if(n&&ring)path(d,'#e4e5dd',1);
     }
   }
   ctx.restore();
   const caption=(x,y,t,size,color,angle=0)=>{
     ctx.save();ctx.translate(cx+x*unit,cy+y*unit);ctx.rotate(angle);ctx.textAlign='center';ctx.font=(size>=19?'600 ':'500 ')+size+'px "Microsoft YaHei",sans-serif';
     ctx.strokeStyle='#ffffffdc';ctx.lineWidth=3;ctx.strokeText(t,0,0);ctx.fillStyle=color;ctx.fillText(t,0,0);ctx.restore();
   };
   labels.forEach(([x,y,t],i)=>{if(unit>(i<5?30:i<18?56:75))caption(x,y,t,i<5?19:12,i<5?'#859391':t.includes('公园')?'#458c5f':'#768580')});
   if(unit>67)for(const [x,y,t,a] of [[.14,.8,'人民南路',1.41],[1.1,-2.82,'一环路北段',.23],[-3.56,-3.36,'二环路北段',-.55],[-2.8,1.16,'大 石 东 路',-.27],[3.27,-.34,'一环路东段',1.56],[4.95,-.64,'二环路东段',1.56],[-4.53,-1.18,'二环路西段',-1.45],[-.71,3.08,'一环路南段',-.06],[2.05,2.13,'科华北路',1.14],[1.07,4.65,'二环路南段',-.09],[-1.23,-1.41,'八宝街',.12],[-2.6,-.23,'蜀都大道',.1],[4,-1.89,'建设南路',-.34],[2.9,1.02,'东大街',.57]])caption(x,y,t,12,'#99a4a0',a);
 }
 const tiles=new Map();
 function online(ctx,world,zoom,W,H,redraw){
   const z=Math.floor(zoom),size=256*2**(zoom-z),x0=(world[0]-W/2)/size,y0=(world[1]-H/2)/size;
   let ok=0,failed=0,total=0;
   for(let x=Math.floor(x0);x<x0+W/size;x++)for(let y=Math.floor(y0);y<y0+H/size;y++){
     if(x<0||y<0||x>=2**z||y>=2**z)continue;
     const key=z+'/'+x+'/'+y;
     let item=tiles.get(key);
     if(!item){
       const img=new Image();item={img,failed:false};tiles.set(key,item);
       const timer=setTimeout(()=>{item.failed=true;redraw()},7000);
       img.onload=()=>{clearTimeout(timer);item.failed=false;redraw()};
       img.onerror=()=>{clearTimeout(timer);item.failed=true;redraw()};
       img.src='https://tile.openstreetmap.org/'+key+'.png';
       if(tiles.size>280)tiles.delete(tiles.keys().next().value);
     }
     total++;
     if(item.img.naturalWidth){ctx.drawImage(item.img,(x-x0)*size,(y-y0)*size,size+.45,size+.45);ok++}
     else if(item.failed)failed++;
   }
   return {ok,failed,total};
 }
 function retry(){for(const [k,t] of tiles)if(t.failed)tiles.delete(k)}
 // Isolate the optional WebGL renderer from all POIs, forms and keys.
 let frame,state,timeout,lastView;
 function resetVector(){
   clearTimeout(timeout);frame?.remove();frame=null;state=null;lastView=null;
 }
 function vector(center,zoom,redraw){
   if(!frame){
     frame=document.createElement('iframe');
     frame.id='vectorBase';frame.title='OpenFreeMap';frame.setAttribute('sandbox','allow-scripts');frame.tabIndex=-1;
     state='loading';
     const finish=v=>{clearTimeout(timeout);state=v;redraw()};
     timeout=setTimeout(()=>finish('failed'),16000);
     const handler=e=>{
       if(e.source!==frame?.contentWindow)return;
       if(e.data==='init'){lastView=null;redraw()}
       if(e.data==='loaded'||e.data==='failed'){finish(e.data);window.removeEventListener('message',handler)}
     };
     window.addEventListener('message',handler);
     frame.srcdoc=`<!doctype html><html><head><meta charset="utf-8"><style>html,body,#m{width:100%;height:100%;margin:0;overflow:hidden}canvas{position:absolute;top:0;left:0}</style></head><body><div id="m"></div>
       <script src="https://cdn.jsdelivr.net/npm/maplibre-gl@5.6.2/dist/maplibre-gl.js"><\/script>
       <script>
       let map;
       window.onmessage=e=>{
         if(e.source!==parent||!Array.isArray(e.data))return;
         const [lng,lat,zoom]=e.data;
         try{
           if(map){map.resize();map.jumpTo({center:[lng,lat],zoom});return}
           map=new maplibregl.Map({container:'m',style:'https://tiles.openfreemap.org/styles/liberty',center:[lng,lat],zoom,interactive:false,attributionControl:false,fadeDuration:0});
           map.once('load',()=>parent.postMessage('loaded','*'));
         }catch{parent.postMessage('failed','*')}
       };
       parent.postMessage('init','*');
       <\/script></body></html>`;
     document.querySelector('main').prepend(frame);
   }
   const view=[center.lng,center.lat,zoom-1];
   if(String(view)!==lastView){frame.contentWindow.postMessage(view,'*');lastView=String(view)}
   return state;
 }
 function displayVector(show){if(frame)frame.style.visibility=show?'visible':'hidden'}
 return {sketch,online,retry,vector,displayVector,resetVector};
})();
