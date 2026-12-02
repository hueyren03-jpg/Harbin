import test from 'node:test';
import assert from 'node:assert/strict';
import { privateIPv4,lanAddresses,mayStartPhonePreview,phonePreviewOptions } from '../scripts/phone-preview-options';
test('allows only local-network IPv4 ranges for a phone preview',()=>{
 for(const ip of ['192.168.1.16','10.52.15.1','172.16.9.3','172.31.255.254'])assert.equal(privateIPv4(ip),true,ip);
 for(const ip of ['0.0.0.0','127.0.0.1','169.254.32.4','172.32.0.1','192.169.0.1','8.8.8.8','172.16.300.2','::1','192.168.01.1'])assert.equal(privateIPv4(ip),false,ip);
 const list=lanAddresses({
  loop:[{address:'127.0.0.1',family:'IPv4',internal:true}],
  public:[{address:'8.8.8.8',family:'IPv4',internal:false}],
  vEthernet:[{address:'172.28.7.1',family:'IPv4',internal:false}],
  'Wi-Fi':[{address:'192.168.1.16',family:'IPv4',internal:false}],
 });
 assert.deepEqual(list,[{name:'Wi-Fi',address:'192.168.1.16'},{name:'vEthernet',address:'172.28.7.1'}]);
});
test('opts in explicitly and preserves exact interface, build directory and port',()=>{
 for(const answer of ['', 'n','no','maybe','Y later'])assert.equal(mayStartPhonePreview(answer),false);
 assert.equal(mayStartPhonePreview(' Y '),true);
 assert.throws(()=>phonePreviewOptions('0.0.0.0'),/private IPv4/);
 const options=phonePreviewOptions('192.168.1.16');
 assert.equal(options.configFile,false);
 assert.equal(options.build?.outDir,'dist');
 assert.equal(options.preview?.host,'192.168.1.16');
 assert.equal(options.preview?.port,4177);
 assert.equal(options.preview?.strictPort,true);
});
