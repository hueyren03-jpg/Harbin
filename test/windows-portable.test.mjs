import assert from 'node:assert/strict';
import test from 'node:test';
import {mkdtemp, mkdir, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {request} from 'node:http';
import {startPreview} from '../scripts/windows-portable-server.mjs';

const ask=(port,path,options={})=>new Promise((resolve,reject)=>{
 const req=request({host:'127.0.0.1',port,path,...options},res=>{
  let data='';res.setEncoding('utf8');res.on('data',part=>data+=part);
  res.on('end',()=>resolve({status:res.statusCode,headers:res.headers,data}));
 });req.on('error',reject);req.end();
});

test('portable preview can open the map, assets and existing place links, but only from its loopback URL',async()=>{
 const folder=await mkdtemp(join(tmpdir(),'white-atlas-portable-unit-'));
 let first,second;
 try{
  const site=join(folder,'site');await mkdir(join(site,'assets'),{recursive:true});
  await writeFile(join(site,'index.html'),'<h1>Welcome</h1>');
  await writeFile(join(site,'assets','map.js'),'console.log("map");');
  await writeFile(join(folder,'private.txt'),'not for the website');
  first=await startPreview(site,0);
  const {port,address}=first.address();assert.equal(address,'127.0.0.1');
  second=await startPreview(site,port);assert.notEqual(second.address().port,port);
  assert.equal((await ask(port,'/?atlas=offline')).data,'<h1>Welcome</h1>');
  assert.equal((await ask(port,'/place/sophia?day=12.04')).status,200);
  const asset=await ask(port,'/assets/map.js');
  assert.equal(asset.data,'console.log("map");');assert.match(asset.headers['content-type'],/text\/javascript/);
  assert.equal((await ask(port,'/assets/map.js',{method:'HEAD'})).data,'');
  for(const path of ['/private.txt','/../private.txt','/%2e%2e/private.txt','/assets/../map.js','/assets/missing.js'])assert.equal((await ask(port,path)).status,404);
  assert.equal((await ask(port,'/',{headers:{Host:'example.test'}})).status,403);
  assert.equal((await ask(port,'/',{method:'POST'})).status,405);
 }finally{
  await Promise.all([first,second].filter(Boolean).map(server=>new Promise(resolve=>server.close(resolve))));
  await rm(folder,{recursive:true,force:true});
 }
});
