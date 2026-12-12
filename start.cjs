// Windows / macOS / Linux terminal launcher. No key files.
const readline=require('node:readline/promises');
const {Writable}=require('node:stream');
async function start(){
 const terminal=readline.createInterface({input:process.stdin,output:new Writable({write(_,enc,next){next()}}),terminal:true});
 try{
   console.log('烟火地图 · 只在本次进程使用密钥，输入时不显示。回车可跳过。');
   for(const [name,label] of [['AMAP_WEB_SERVICE_KEY','Web 服务 Key'],['AMAP_JS_KEY','Web 端 Key'],['AMAP_JS_SECURITY_CODE','Web 端安全密钥']]){
     if(process.env[name])continue;
     process.stdout.write(label+' > ');
     const v=(await terminal.question('')).trim();console.log('');
     if(v)process.env[name]=v;
   }
 }finally{terminal.close()}
 const port=Number(process.env.PORT||4178);
 const server=require('./server.cjs')();
 server.on('error',e=>console.error(e.code==='EADDRINUSE'?'端口被占用，请关闭上次启动的服务或设置 PORT。':e.code));
 server.listen(port,'127.0.0.1',()=>{
   const url='http://127.0.0.1:'+port+'/';
   console.log('请在浏览器打开 '+url+' 。按 Ctrl+C 结束服务。');
 });
}
start().catch(()=>console.error('启动已取消。'));
