import { isIPv4 } from 'node:net';
import type { InlineConfig } from 'vite';

export const phonePreviewPort=4177;
export const previewDurationMs=20*60*1000;
type Entry={address:string;family:string;internal:boolean};
type NetworkList=Record<string,readonly Entry[]|undefined>;
export function privateIPv4(ip:string):boolean{
 if(!isIPv4(ip))return false;
 const [a,b]=ip.split('.').map(Number);
 return a===10||(a===172&&b>=16&&b<=31)||(a===192&&b===168);
}
export function lanAddresses(network:NetworkList){
 const byAddress=new Map<string,{name:string;address:string}>();
 const rank=(name:string)=>/^(wi-?fi|wlan|wireless|ethernet)/i.test(name)?0:1;
 const entries=Object.entries(network).sort(([a],[b])=>rank(a)-rank(b)||a.localeCompare(b));
 for(const [label,addresses] of entries){
  for(const entry of addresses??[]){
   if(entry.family!=='IPv4'||entry.internal||!privateIPv4(entry.address)||byAddress.has(entry.address))continue;
   byAddress.set(entry.address,{name:label.replace(/[\x00-\x1f\x7f]/g,''),address:entry.address});
  }
 }
 return [...byAddress.values()];
}
export const mayStartPhonePreview=(answer:string)=>/^y$/i.test(answer.trim());
export function phonePreviewOptions(host:string):InlineConfig{
 if(!privateIPv4(host))throw new Error('Phone preview requires a private IPv4 interface.');
 return {
  configFile:false,
  build:{outDir:'dist'},
  preview:{
   host,port:phonePreviewPort,strictPort:true,open:false,
   headers:{'X-Robots-Tag':'noindex, nofollow','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'},
  },
 };
}
