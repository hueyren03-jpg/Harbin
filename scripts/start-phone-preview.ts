import { access } from 'node:fs/promises';
import { networkInterfaces } from 'node:os';
import { createInterface } from 'node:readline/promises';
import { stdin,stdout } from 'node:process';
import { fileURLToPath } from 'node:url';
import { preview } from 'vite';
import { lanAddresses,mayStartPhonePreview,phonePreviewOptions,phonePreviewPort,previewDurationMs } from './phone-preview-options';

const root=fileURLToPath(new URL('../',import.meta.url));
const addresses=lanAddresses(networkInterfaces());
const phoneURL=(ip:string)=>'http://'+ip+':'+phonePreviewPort+'/';
async function main(){
 if(process.argv.includes('--check')){
  await access(new URL('../dist/index.html',import.meta.url));
  for(const {name,address} of addresses)console.log(name+': '+phoneURL(address));
  console.log('Checked only. No network listener started.');
  return;
 }
 if(!addresses.length)throw new Error('No private IPv4 address. See README.md for the USB option.');
 if(!stdin.isTTY||!stdout.isTTY)throw new Error('Start from the interactive Windows launcher.');
 await access(new URL('../dist/index.html',import.meta.url));
 const terminal=createInterface({input:stdin,output:stdout});
 let address:string|undefined;
 try{
  console.log('Keep your PC and Android phone on the same trusted home Wi-Fi.');
  console.log('Anyone on that network may be able to open this itinerary until the preview stops.');
  console.log('Do not continue on public or guest Wi-Fi. Windows firewall settings will not change.');
  let index=0;
  if(addresses.length>1){
   for(const [i,a] of addresses.entries())console.log('  '+(i+1)+'. '+a.name+' — '+phoneURL(a.address));
   const selected=(await terminal.question('Choose your Wi-Fi interface number (Enter to cancel): ')).trim();
   if(!/^\d+$/.test(selected)||!addresses[Number(selected)-1])return;
   index=Number(selected)-1;
  }
  address=addresses[index].address;
  if(!mayStartPhonePreview(await terminal.question('Start a 20-minute preview on '+phoneURL(address)+' ? [y/N] ')))return;
 }finally{terminal.close();}
 if(!address||!lanAddresses(networkInterfaces()).some(a=>a.address===address))throw new Error('Wi-Fi address changed. Restart the launcher.');
 const server=await preview({...phonePreviewOptions(address),root});
 console.log('\nOpen this exact HTTP address in Android Chrome:');
 console.log(phoneURL(address)+'\n');
 console.log('Keep this window open. Ctrl+C stops the preview early.');
 console.log('If the phone cannot connect, see the USB option in README.md. Do not disable the firewall.');
 let stopped=false;
 const stop=()=>{
  if(stopped)return;
  stopped=true;
  clearTimeout(timeout);
  void server.close().catch(()=>{console.error('The preview could not shut down normally.');process.exitCode=1;});
 };
 const timeout=setTimeout(stop,previewDurationMs);
 process.once('SIGINT',stop);
 process.once('SIGTERM',stop);
 server.httpServer.once('close',()=>{
  clearTimeout(timeout);process.off('SIGINT',stop);process.off('SIGTERM',stop);
 });
}
try{await main();}catch(error){
 console.error(error instanceof Error?error.message:'Phone preview could not start.');
 process.exitCode=1;
}
