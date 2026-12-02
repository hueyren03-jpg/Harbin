import {execFile} from 'node:child_process';
import {readdir,readFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {extname,join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const host='127.0.0.1';
const types={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8',
 '.json':'application/json; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.ico':'image/x-icon',
 '.jpg':'image/jpeg','.jpeg':'image/jpeg','.woff2':'font/woff2','.glb':'model/gltf-binary','.webm':'video/webm'};

async function loadSite(root){
 const files=new Map();
 for(const prefix of ['', 'assets/']){
  for(const entry of await readdir(join(root,prefix),{withFileTypes:true})){
   const type=types[extname(entry.name)];
   if(!entry.isFile()||!type||!(/^[A-Za-z0-9_.-]+$/.test(entry.name)))continue;
   const path=prefix+entry.name;
   files.set('/'+path,{type,body:await readFile(join(root,path))});
  }
 }
 if(!files.has('/index.html'))throw Error('Site files are missing. Extract the whole ZIP before opening.');
 return files;
}

export async function startPreview(root,port=5173){
 const files=await loadSite(root);
 const server=createServer({requestTimeout:10000,headersTimeout:5000},(req,res)=>{
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Cache-Control','no-store');
  res.setHeader('X-Robots-Tag','noindex, nofollow');
  if(req.headers.host!==`${host}:${server.address()?.port}`){res.writeHead(403).end();return;}
  if(req.method!=='GET'&&req.method!=='HEAD'){res.writeHead(405,{Allow:'GET, HEAD'}).end();return;}
  const path=req.url?.split('?')[0];
  const entry=files.get(path)||(/^(?:\/|\/map\/?|\/place\/[a-z0-9-]+\/?)$/.test(path)?files.get('/index.html'):null);
  if(!entry){res.writeHead(404).end();return;}
  res.writeHead(200,{'Content-Type':entry.type,'Content-Length':entry.body.length});
  res.end(req.method==='HEAD'?undefined:entry.body);
 });
 const listen=chosen=>new Promise((ok,fail)=>{
  server.once('error',fail);
  server.listen(chosen,host,()=>{server.off('error',fail);ok();});
 });
 try{await listen(port);}
 catch(err){if(err.code!=='EADDRINUSE')throw err;await listen(0);}
 return server;
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{
  const server=await startPreview(fileURLToPath(new URL('./site/',import.meta.url)));
  const url=`http://${host}:${server.address().port}/`;
  console.log(`White Atlas: ${url}\nKeep this window open while viewing the map. Close it to stop.`);
  if(process.platform==='win32'&&process.env.WHITE_ATLAS_NO_OPEN!=='1'){
   const opener=join(process.env.SystemRoot||'C:\\Windows','System32','rundll32.exe');
   execFile(opener,['url.dll,FileProtocolHandler',url],{windowsHide:true},err=>{
    if(err)console.error(`Could not open a browser automatically. Open ${url} manually.`);
   }).unref();
  }
 }catch(err){console.error(`White Atlas could not start: ${err.message}`);process.exitCode=1;}
}
