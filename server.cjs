// Loopback-only developer server. Node 20+; credentials are never written to disk.
const http=require('node:http'), fs=require('node:fs'),path=require('node:path');
const {brands}=require('./dist/model.js');
const hotelBrands=require('./dist/stays.js').brands;
const port=Number(process.env.PORT||4178);
const rest=process.env.AMAP_WEB_SERVICE_KEY,jsKey=process.env.AMAP_JS_KEY,code=process.env.AMAP_JS_SECURITY_CODE;
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.zip':'application/zip'};
function createServer(fetcher=fetch){
 return http.createServer(async (req,res)=>{
   res.setHeader('Cache-Control','no-store');
   res.setHeader('X-Content-Type-Options','nosniff');
   res.setHeader('Referrer-Policy','strict-origin-when-cross-origin');
   const reply=(status,value)=>{res.writeHead(status,{'Content-Type':'application/json'});res.end(JSON.stringify(value))};
   const host=req.headers.host;
   if(!/^(localhost|127\.0\.0\.1):\d+$/.test(host)||req.headers.origin&&req.headers.origin!=='http://'+host||req.headers['sec-fetch-site']==='cross-site')return reply(403,{});
   if(req.method!=='GET'&&req.method!=='HEAD')return reply(405,{});
   try{
     const u=new URL(req.url,'http://'+host),q=u.searchParams;
     if(u.pathname==='/api/config')return reply(200,{rest:!!rest,jsKey:jsKey&&code?jsKey:''});
     if(u.pathname==='/api/poi'){
       if(!rest)return reply(503,{});
       const region=q.get('region'),keywords=q.get('keywords'),page=q.get('page_num');
       if(!/^([\u3400-\u9fff]{2,24}|\d{6})$/.test(region)||![...brands,...hotelBrands].some(b=>b.name===keywords)||!/^[1-8]$/.test(page))return reply(400,{});
       const p=new URLSearchParams({region,keywords,key:rest,page_num:page,page_size:25,city_limit:'true'});
       const r=await fetcher('https://restapi.amap.com/v5/place/text?'+p,{redirect:'error',signal:AbortSignal.timeout(12000)});
       const json=await r.json();
       return reply(r.status,{status:json.status,infocode:json.infocode,info:json.info,pois:json.pois?.map(({id,name,location,adcode,address,adname})=>({id,name,location,adcode,address,adname}))});
     }
     if(u.pathname.startsWith('/_AMapService/')){
       if(!code||!jsKey)return reply(503,{});
       const route=u.pathname.slice('/_AMapService'.length);
       if(!/^\/v[345]\/[-a-zA-Z0-9_/]+$/.test(route))return reply(400,{});
       const target=route==='/v4/map/styles'?'https://webapi.amap.com':'https://restapi.amap.com';
       q.set('jscode',code);q.set('key',jsKey);
       const r=await fetcher(target+route+'?'+q,{redirect:'error',signal:AbortSignal.timeout(12000)});
       res.writeHead(r.status,{'Content-Type':r.headers.get('content-type')||'application/json'});
       return res.end(Buffer.from(await r.arrayBuffer()));
     }
     const name=u.pathname==='/'?'index.html':u.pathname.slice(1);
     if(!/^[a-zA-Z0-9.-]+\.(css|js|html|zip)$/.test(name))return reply(404,{});
     const file=path.join(__dirname,'dist',name);
     if(!fs.existsSync(file))return reply(404,{});
     res.writeHead(200,{'Content-Type':types[path.extname(file)]});
     fs.createReadStream(file).pipe(res);
   }catch{reply(502,{info:'Upstream unavailable'})}
 });
}
if(require.main===module)createServer().listen(port,'127.0.0.1',()=>console.log('Local: http://127.0.0.1:'+port+'/'));
module.exports=createServer;
