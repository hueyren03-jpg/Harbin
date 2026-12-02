import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';

export type SophiaRoom='outside'|'inside';
export type SophiaView={walk:(direction:number)=>void;reset:()=>void;dispose:()=>void};
export const sophiaFiles={
 outside:'/models/sophia/harbin-saint-sophia-final.glb',
 inside:'/models/sophia/harbin-sophia-open-roof.glb',
} as const;

function release(root:T.Object3D){
 const geometry=new Set<T.BufferGeometry>(),materials=new Set<T.Material>(),textures=new Set<T.Texture>();
 root.traverse(item=>{
  if(item instanceof T.Light&&'shadow' in item)(item as T.DirectionalLight).shadow?.dispose();
  if(!(item instanceof T.Mesh||item instanceof T.Points))return;
  geometry.add(item.geometry);
  for(const material of Array.isArray(item.material)?item.material:[item.material]){
   materials.add(material);
   for(const value of Object.values(material))if(value instanceof T.Texture)textures.add(value);
  }
 });
 geometry.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());
 const bitmaps=new Set<ImageBitmap>();
 textures.forEach(t=>{
  const data=t.source.data;
  if(typeof ImageBitmap!=='undefined'&&data instanceof ImageBitmap)bitmaps.add(data);
  t.dispose();
 });
 bitmaps.forEach(b=>b.close());
}

function texture(draw:(c:CanvasRenderingContext2D)=>void){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=128;
 const context=canvas.getContext('2d');if(context)draw(context);
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
 return map;
}

function grounds(scene:T.Scene){
 const pavers=texture(c=>{
  c.fillStyle='#939fa9';c.fillRect(0,0,128,128);
  let seed=42;
  for(let i=0;i<5500;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const x=seed&127,y=(seed>>>12)&127;c.fillStyle=i%3?'#d4dae04a':'#4d5e7424';c.fillRect(x,y,1.5,1);}

 });
 pavers.wrapS=pavers.wrapT=T.RepeatWrapping;pavers.repeat.set(24,18);
 const floor=(w:number,h:number,x:number,y:number,z:number,color:number,map?:T.Texture)=>{
  const slab=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({color,map:map??null,roughness:.95}));
  slab.rotation.x=-Math.PI/2;slab.position.set(x,y,z);scene.add(slab);
 };
 floor(500,500,0,-.12,0,0x293547);
 floor(114,78,-14,-.08,0,0x718094,pavers);
 floor(120,6.6,-18,-.043,21,0x46505e);
 floor(120,.5,-18,-.028,17.45,0xabbacc);
 floor(120,.32,-18,-.026,24.45,0xb1bfcf);
 floor(40,4,-38,-.031,-.5,0x98a3b3);
 const shadow=texture(c=>{const g=c.createRadialGradient(64,64,12,64,64,64);g.addColorStop(0,'#080c13ed');g.addColorStop(1,'#080c1300');c.fillStyle=g;c.fillRect(0,0,128,128);});
 const contact=new T.Mesh(new T.PlaneGeometry(61,45),new T.MeshBasicMaterial({map:shadow,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}));
 contact.rotation.x=-Math.PI/2;contact.position.y=-.018;scene.add(contact);
 // Street furniture next to the walking path.
 const stone=new T.MeshStandardMaterial({color:0x7b8793,roughness:1});
 const post=new T.MeshStandardMaterial({color:0x344960,metalness:.28,roughness:.55});
 const glow=new T.MeshBasicMaterial({color:0xffdfae});
 for(const x of [-48,-21,6]){
  const foot=new T.Mesh(new T.CylinderGeometry(.19,.26,.23,8),stone);
  const pole=new T.Mesh(new T.CylinderGeometry(.055,.085,2.75,8),post);
  const bulb=new T.Mesh(new T.CylinderGeometry(.16,.10,.28,8),glow);
  const cap=new T.Mesh(new T.ConeGeometry(.21,.19,8),post);
  foot.position.set(x,.115,16.9);pole.position.set(x,1.48,16.9);
  bulb.position.set(x,2.93,16.9);cap.position.set(x,3.16,16.9);
  scene.add(foot,pole,bulb,cap);
 }
}

function flurries(scene:T.Scene){
 const total=matchMedia("(pointer:coarse)").matches?1050:2500,points=new Float32Array(total*3),speeds=new Float32Array(total);
 let seed=122812;
 const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 for(let i=0;i<total;i++){
  points[i*3]=random()*130-85;points[i*3+1]=random()*82+.05;points[i*3+2]=random()*108-38;
  speeds[i]=1.4+random()*2.8;
 }
 const geometry=new T.BufferGeometry();
 const position=new T.BufferAttribute(points,3).setUsage(T.DynamicDrawUsage);
 geometry.setAttribute('position',position);
 const flake=texture(c=>{
  const gradient=c.createRadialGradient(64,64,0,64,64,58);
  gradient.addColorStop(0,'#fff');gradient.addColorStop(.27,'#fff');gradient.addColorStop(1,'#ffffff00');
  c.fillStyle=gradient;c.fillRect(0,0,128,128);
 });
 const snow=new T.Points(geometry,new T.PointsMaterial({
  color:0xf2f8ff,size:.44,map:flake,transparent:true,opacity:.81,depthWrite:false,alphaTest:.08,
 }));
 snow.frustumCulled=false;scene.add(snow);
 return (dt:number,t:number)=>{
  for(let i=0;i<total;i++){
   const offset=i*3;
   points[offset]+=Math.cos(t*.001+i)*dt*.49;
   points[offset+1]-=dt*speeds[i];
   points[offset+2]+=Math.sin(t*.0012+i)*dt*.29;
   if(points[offset+1]<.05)points[offset+1]+=82;
  }
  position.needsUpdate=true;
 };
}

export function mountSophiaView(
 host:HTMLElement,room:SophiaRoom,labels:{
  photo:HTMLButtonElement;door:HTMLButtonElement|null;
  arrows:readonly [HTMLButtonElement,HTMLButtonElement];alternate:HTMLDivElement;
 },
 onState:(state:'ready'|'fallback')=>void,
):SophiaView{
 const outside=room==='outside',reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const renderer=new T.WebGLRenderer({alpha:false,antialias:true,powerPreference:'low-power'});
 renderer.transmissionResolutionScale=.60;
 renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));
 renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;
 renderer.toneMappingExposure=outside?1:.97;
 const scene=new T.Scene();
 scene.background=new T.Color(outside?'#070c14':'#243143');
 if(outside)scene.fog=new T.Fog('#070c14',100,208);
 const camera=new T.PerspectiveCamera(67,1,.15,330),canvas=renderer.domElement;
 const cancel=new AbortController();
 // The cross on the exterior reaches 53.3 m. Hang the action above it,
 // and above the open walls of the companion interior.
 const photoPoint=outside?new T.Vector3(3,55,0):new T.Vector3(0,25,0);
 const doorPoint=new T.Vector3(-19.6,3,0);
 const hemisphere=new T.HemisphereLight(outside?'#cbe8ff':'#fff0d9',outside?'#59809d':'#83715e',outside?.32:1.28);
 scene.add(hemisphere);
 if(outside){
  const moon=new T.DirectionalLight('#a6c8ff',1.8);
  const street=new T.DirectionalLight('#ffbd87',2.5);
  const rim=new T.DirectionalLight('#91b6ef',1.35);
  moon.position.set(10,55,8);street.position.set(-28,14,18);rim.position.set(15,17,-25);
  scene.add(moon,street,rim);grounds(scene);
 }else{
  const fill=new T.DirectionalLight('#fbd8ac',.92);fill.position.set(-9,14,4);scene.add(fill);
 }
 const drift=outside?flurries(scene):null;
 const restYaw=outside?-.98:-.94,restElevation=outside?.64:.88,restDistance=outside?87:60;
 const pivot=new T.Vector3(),offset=new T.Vector3(),spherical=new T.Spherical(),projected=new T.Vector3();
 const routePoint=new T.Vector3(),forward=new T.Vector3(),toLabel=new T.Vector3();
 type Screen={left:number;top:number;inFront:boolean};
 const screen=():Screen=>({left:0,top:0,inFront:false});
 const back=screen(),ahead=screen(),pin=screen(),door=screen();
 const pointers=new Map<number,{x:number;y:number}>();
 let progress=0,goal=0,yaw=restYaw,elevation=restElevation,distance=restDistance;
 let frame=0,moveFrame=0,dead=false,ready=false,visible=true,previous=0,width=0,height=0;
 canvas.tabIndex=0;
 canvas.setAttribute('aria-label','拖动旋转，滚轮或双指缩放；方向键旋转或沿路移动');
 canvas.dataset.camera='aerial';canvas.dataset.snow=String(outside&&!reduced.matches);
 host.append(canvas);
 const setVisible=(button:HTMLButtonElement|null,yes:boolean)=>{if(button&&button.hidden===yes)button.hidden=!yes;};
 const place=(label:HTMLButtonElement|null,left:number,top:number)=>{
  if(!label)return;
  const transform='translate3d('+left.toFixed(1)+'px,'+top.toFixed(1)+'px,0) translate(-50%,-50%)';
  if(label.style.transform!==transform)label.style.transform=transform;
 };
 const hideLabels=()=>{
  setVisible(labels.photo,false);setVisible(labels.door,false);
  for(const arrow of labels.arrows)setVisible(arrow,false);
  labels.alternate.hidden=false;
 };
 hideLabels();
 const project=(point:T.Vector3,result:Screen)=>{
  projected.copy(point).project(camera);
  result.inFront=forward.dot(toLabel.copy(point).sub(camera.position))>.5;
  result.left=(projected.x+1)*width/2;result.top=(1-projected.y)*height/2;
 };
 const fits=(pos:Screen,pad:number)=>pos.inFront&&pos.left>pad&&pos.left<width-pad&&pos.top>80&&pos.top<height-86;
 const draw=()=>{
  if(dead||document.hidden||!visible||width<=0||height<=0)return;
  pivot.set((outside?-1:0)+progress*(outside?.66:.82),outside?23:7,0);
  // Give a narrow phone viewport enough width to fit the whole church.
  const aspectFactor=T.MathUtils.clamp(.59/camera.aspect,1,1.62);
  spherical.set(distance*aspectFactor,Math.PI/2-elevation,yaw);
  camera.position.copy(pivot).add(offset.setFromSpherical(spherical));camera.lookAt(pivot);
  renderer.render(scene,camera);camera.getWorldDirection(forward);
  if(ready){
   project(photoPoint,pin);
   const topMargin=height<470?73:100;
   place(labels.photo,pin.inFront?T.MathUtils.clamp(pin.left,69,width-69):width/2,
    pin.inFront?T.MathUtils.clamp(pin.top-21,topMargin,height*.57):topMargin);
   setVisible(labels.photo,true);
   project(doorPoint,door);
   const showDoor=outside&&camera.position.x<-19.6&&fits(door,45);
   setVisible(labels.door,showDoor);
   if(showDoor)place(labels.door,door.left,door.top);
   const mid=(outside?0:-7)+progress,spread=outside?8.1:5.8,roadZ=outside?21:0;
   project(routePoint.set(mid-spread,.09,roadZ),back);
   project(routePoint.set(mid+spread,.09,roadZ),ahead);
   const separation=Math.hypot(ahead.left-back.left,ahead.top-back.top);
   const doorClear=(p:Screen)=>!showDoor||Math.abs(p.left-door.left)>57||Math.abs(p.top-door.top)>48;
   const showRoute=separation>52&&fits(back,27)&&fits(ahead,27)&&doorClear(back)&&doorClear(ahead);
   const wasWorld=!labels.arrows[0].hidden;
   const active=document.activeElement;
   const activeWorld=wasWorld&&!showRoute?labels.arrows.findIndex(arrow=>arrow===active):-1;
   const fallbackButtons=!wasWorld&&showRoute?labels.alternate.querySelectorAll('button'):null;
   const activeBackup=fallbackButtons?Array.from(fallbackButtons).findIndex(button=>button===active):-1;
   if(showRoute){
    const rotation=Math.atan2(ahead.top-back.top,ahead.left-back.left)*180/Math.PI+90;
    for(const [i,arrow] of labels.arrows.entries()){
     const p=i===0?back:ahead;place(arrow,p.left,p.top);
     const value=(rotation+(i===0?180:0)).toFixed(1)+'deg';
     if(arrow.style.getPropertyValue('--road-turn')!==value)arrow.style.setProperty('--road-turn',value);
    }
   }
   for(const arrow of labels.arrows)setVisible(arrow,showRoute);
   labels.alternate.hidden=showRoute;
   if(activeWorld>=0)labels.alternate.querySelectorAll('button')[activeWorld]?.focus({preventScroll:true});
   if(activeBackup>=0)labels.arrows[activeBackup]?.focus({preventScroll:true});
  }
  canvas.dataset.heading=yaw.toFixed(4);
  canvas.dataset.position=progress.toFixed(2);
  canvas.dataset.distance=distance.toFixed(2);
  canvas.dataset.altitude=camera.position.y.toFixed(2);
 };
 const resize=()=>{
  ({width,height}=host.getBoundingClientRect());
  if(!width||!height)return;
  camera.aspect=width/height;camera.fov=camera.aspect<.72?68:58;
  camera.updateProjectionMatrix();renderer.setSize(width,height,false);draw();
 };
 const reset=()=>{
  cancelAnimationFrame(moveFrame);progress=goal=0;yaw=restYaw;elevation=restElevation;distance=restDistance;draw();
 };
 const walk=(direction:number)=>{
  if(!ready)return;
  goal=T.MathUtils.clamp(goal+direction*(outside?6.2:3.4),outside?-19:-12,outside?26:15);
  cancelAnimationFrame(moveFrame);
  if(reduced.matches){progress=goal;draw();return;}
  const from=progress,start=performance.now();
  const advance=(now:number)=>{
   const t=T.MathUtils.clamp((now-start)/315,0,1);
   progress=T.MathUtils.lerp(from,goal,t*t*(3-2*t));
   draw();if(t<1)moveFrame=requestAnimationFrame(advance);
  };
  moveFrame=requestAnimationFrame(advance);
 };
 const turn=(dx:number,dy:number)=>{
  yaw=T.MathUtils.euclideanModulo(yaw-dx*.006+Math.PI,Math.PI*2)-Math.PI;
  elevation=T.MathUtils.clamp(elevation+dy*.005,.28,1.46);draw();
 };
 const zoom=(factor:number)=>{
  distance=T.MathUtils.clamp(distance*factor,outside?44:22,outside?140:92);draw();
 };
 const wheel=(e:WheelEvent)=>{
  e.preventDefault();
  const delta=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?height:1);
  zoom(Math.exp(T.MathUtils.clamp(delta,-160,160)*.002));
 };
 const start=(e:PointerEvent)=>{
  if((e.pointerType!=='touch'&&e.button!==0)||pointers.size>=2)return;
  pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});canvas.setPointerCapture(e.pointerId);
 };
 const gap=()=>{
  const [a,b]=pointers.values();
  return a&&b?Math.hypot(a.x-b.x,a.y-b.y):0;
 };
 const move=(e:PointerEvent)=>{
  const point=pointers.get(e.pointerId);if(!point)return;
  const dx=e.clientX-point.x,dy=e.clientY-point.y,prev=gap();
  point.x=e.clientX;point.y=e.clientY;
  if(pointers.size===2){
   const next=gap();if(prev>=7&&next>=7)zoom(prev/next);
  }else turn(dx,dy);
 };
 const stop=(e:PointerEvent)=>{pointers.delete(e.pointerId);};
 const keys=(e:KeyboardEvent)=>{
  if(e.key==='ArrowLeft')turn(-32,0);else if(e.key==='ArrowRight')turn(32,0);
  else if(e.key==='ArrowUp')walk(1);else if(e.key==='ArrowDown')walk(-1);
  else if(e.key==='+'||e.key==='=')zoom(.82);else if(e.key==='-')zoom(1.22);
  else return;
  e.preventDefault();
 };
 const step=(time:number)=>{
  frame=0;
  if(dead||!ready||!drift||document.hidden||!visible||reduced.matches)return;
  drift(previous?Math.min((time-previous)/1000,.06):0,time);
  previous=time;draw();frame=requestAnimationFrame(step);
 };
 const motion=()=>{
  cancelAnimationFrame(frame);frame=0;previous=0;
  canvas.dataset.snow=String(outside&&!reduced.matches);
  if(ready&&drift&&visible&&!document.hidden&&!reduced.matches&&!dead)frame=requestAnimationFrame(step);
  else draw();
 };
 const lost=(e:Event)=>{e.preventDefault();ready=false;cancelAnimationFrame(frame);cancelAnimationFrame(moveFrame);hideLabels();onState('fallback');};
 canvas.addEventListener('pointerdown',start);canvas.addEventListener('pointermove',move);
 canvas.addEventListener('pointerup',stop);canvas.addEventListener('pointercancel',stop);
 canvas.addEventListener('lostpointercapture',stop);canvas.addEventListener('keydown',keys);canvas.addEventListener('wheel',wheel,{passive:false});
 canvas.addEventListener('webglcontextlost',lost);
 const sizes=new ResizeObserver(resize);sizes.observe(host);
 const viewport=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;motion();});viewport.observe(host);
 reduced.addEventListener('change',motion);
 document.addEventListener('visibilitychange',motion);
 reset();resize();
 void (async()=>{
  const url=sophiaFiles[room],response=await fetch(url,{signal:cancel.signal});
  if(!response.ok)throw new Error('Site model unavailable');
  const data=await response.arrayBuffer();
  if(dead)return;
  const result=await new GLTFLoader().parseAsync(data,new URL('.',new URL(url,location.href)).href);
  if(dead){result.scenes.forEach(release);return;}
  if(outside)result.scene.traverse(item=>{
   if(!(item instanceof T.Mesh))return;
   for(const m of Array.isArray(item.material)?item.material:[item.material]){
    if(m instanceof T.MeshStandardMaterial&&m.name.includes('窗玻璃')){m.emissive.setHex(0xffac55);m.emissiveIntensity=.95;m.emissiveMap=m.map;m.needsUpdate=true;}
   }
  });
  if(!outside)result.scene.traverse(item=>{
   // Preserve the appearance of the Blender fixtures at live preview exposure.
   if(item instanceof T.PointLight)item.intensity*=.009;
   else if(item instanceof T.SpotLight)item.intensity*=.00135;
  });
  scene.add(result.scene);ready=true;onState('ready');draw();motion();
 })().catch(()=>{if(!dead){ready=false;hideLabels();onState('fallback');}});
 return {walk,reset,dispose:()=>{
  dead=true;cancel.abort();cancelAnimationFrame(frame);cancelAnimationFrame(moveFrame);sizes.disconnect();viewport.disconnect();
  reduced.removeEventListener('change',motion);document.removeEventListener('visibilitychange',motion);
  canvas.removeEventListener('webglcontextlost',lost);hideLabels();release(scene);
  renderer.dispose();renderer.forceContextLoss();canvas.remove();
 }};
}
