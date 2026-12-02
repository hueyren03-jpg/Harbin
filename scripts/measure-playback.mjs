import { chromium } from 'playwright';

// Controlled desktop-Chrome stress run; not a device FPS measurement.
const day=process.argv[2]??'12.09';
const browser=await chromium.launch({channel:'chrome'});
try{
 for(const lite of [false,true]){
  const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});
  try{
   const cdp=await page.context().newCDPSession(page);
   await page.goto('http://127.0.0.1:5173/?atlas=offline');
   if(lite)await page.getByRole('button',{name:'轻量模式',exact:true}).click();
   await page.getByRole('button',{name:'聚焦 哈尔滨太平机场',exact:true}).click();
   await page.locator(lite?'.model-wrap .airport-emblem':'.model-wrap .mini-model').waitFor();
   await page.getByRole('button',{name:'跳至 '+day,exact:true}).click();
   await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});
   const result=await page.evaluate(async()=>{
    const input=document.querySelector('.scrub input');
    const control=document.querySelector('button[aria-label="播放行程"]');
    if(!input||!control)throw new Error('Player missing');
    let commits=0,previous=input.style.getPropertyValue('--progress');
    const watcher=new MutationObserver(()=>{
     const value=input.style.getPropertyValue('--progress');
     if(value!==previous){previous=value;commits++;}
    });
    watcher.observe(input,{attributes:true,attributeFilter:['style']});
    const initial=Number(input.value),start=performance.now();
    control.click();
    const frames=await new Promise(resolve=>{
     const stamps=[];
     const frame=now=>{stamps.push(now);if(now-start<8500)requestAnimationFrame(frame);else resolve(stamps);};
     requestAnimationFrame(frame);
    });
    watcher.disconnect();
    document.querySelector('button[aria-label="暂停播放"]')?.click();
    const intervals=frames.slice(1).map((t,i)=>t-frames[i]).sort((a,b)=>a-b);
    const seconds=(frames.at(-1)-start)/1000;
    return {seconds:+seconds.toFixed(2),timelineUpdatesPerSec:+(commits/seconds).toFixed(1),
     p95BrowserIntervalMs:+intervals[Math.floor(intervals.length*.95)].toFixed(1),
     playbackAdvanceSec:+(Number(input.value)-initial).toFixed(2)};
   });
   console.log(lite?'lightweight':'standard',result);
  }finally{await page.close();}
 }
}finally{await browser.close();}
