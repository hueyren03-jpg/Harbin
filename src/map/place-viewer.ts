import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import type {Place} from '../data/trip';
import {buildSnowMiniature} from '../journal/sophia-scene';
import {makeMiniature} from './miniature';

export function mountPlaceViewer(host:HTMLElement,place:Place,onLost:()=>void){
 const canvas=document.createElement('canvas');
 const context=canvas.getContext('webgl2',{alpha:true,antialias:true});
 if(!context)throw new Error('WebGL unavailable');
 const big=place.id==='sophia',reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,60);
 const renderer=new T.WebGLRenderer({canvas,context,alpha:true,antialias:true});
 renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.65));
 renderer.outputColorSpace=T.SRGBColorSpace;
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;
 renderer.setClearColor(0x0b1521,0);
 const textures:T.Texture[]=[];
 let snow:T.Points<T.BufferGeometry,T.PointsMaterial>|null=null;
 if(big){
  const model=buildSnowMiniature(scene);
  textures.push(...model.textures);
  const xyz=new Float32Array(140*3);
  let x=7143;
  const next=()=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return x/4294967296;};
  for(let i=0;i<xyz.length;i+=3){xyz[i]=(next()-.5)*13;xyz[i+1]=next()*8;xyz[i+2]=(next()-.5)*10;}
  const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.BufferAttribute(xyz,3));
  snow=new T.Points(geometry,new T.PointsMaterial({map:model.flake,size:2.5,sizeAttenuation:false,color:'#eaf4ff',transparent:true,opacity:.74,depthWrite:false,alphaTest:.03}));
  scene.add(snow);
 }else scene.add(makeMiniature(place.kind).model);
 const moon=new T.DirectionalLight('#bbdfff',2.7);moon.position.set(-5,10,2);
 const rim=new T.DirectionalLight('#79b8fa',1.85);rim.position.set(1,6,-8);
 const warm=new T.DirectionalLight('#ffe3bc',.7);warm.position.set(3,4,10);
 scene.add(new T.HemisphereLight('#cce6ff','#405675',1.65),moon,rim,warm);
 camera.position.set(big?7.7:4.8,big?7.6:3.8,big?11.7:7.3);
 host.append(canvas);canvas.tabIndex=0;
 canvas.setAttribute('aria-label',place.name+'：拖动或按方向键旋转，双指或滚轮缩放');
 const controls=new OrbitControls(camera,canvas);
 controls.enablePan=false;controls.rotateSpeed=.7;
 controls.minPolarAngle=.22;controls.maxPolarAngle=Math.PI*.48;
 controls.minZoom=.7;controls.maxZoom=2.4;
 controls.target.set(0,big?2.23:.74,0);
 controls.update();
 let frame=0,disposed=false;
 const draw=()=>{if(!disposed)renderer.render(scene,camera);};
 const stop=()=>{controls.autoRotate=false;cancelAnimationFrame(frame);};
 const resize=()=>{
  const {width,height}=host.getBoundingClientRect();
  if(width<1||height<1)return;
  const aspect=width/height,viewHeight=Math.max(big?8.65:3.7,(big?10.65:3.8)/aspect);
  camera.left=-viewHeight*aspect/2;camera.right=-camera.left;camera.top=viewHeight/2;camera.bottom=-camera.top;
  camera.updateProjectionMatrix();renderer.setSize(width,height,false);draw();
 };
 const keys=(e:KeyboardEvent)=>{
  const delta=e.key==='ArrowLeft'?.18:e.key==='ArrowRight'?-.18:0;
  if(!delta&&!['+','=','-'].includes(e.key))return;
  e.preventDefault();stop();
  if(delta)camera.position.sub(controls.target).applyAxisAngle(new T.Vector3(0,1,0),delta).add(controls.target);
  else{camera.zoom=T.MathUtils.clamp(camera.zoom*(e.key==='-'?.85:1.18),controls.minZoom,controls.maxZoom);camera.updateProjectionMatrix();}
  controls.update();draw();
 };
 const observer=new ResizeObserver(resize);observer.observe(host);
 controls.addEventListener('start',stop);controls.addEventListener('change',draw);
 canvas.addEventListener('keydown',keys);canvas.addEventListener('webglcontextlost',onLost);
 reduced.addEventListener('change',stop);
 resize();
 if(!reduced.matches){
  controls.autoRotate=true;controls.autoRotateSpeed=.57;
  const start=performance.now();let previous=start;
  const enter=(time:number)=>{
   const seconds=(time-start)/1000;
   if(seconds>3){stop();return;}
   if(snow)snow.position.y=-seconds*.43;
   controls.update(Math.min(.05,(time-previous)/1000));previous=time;draw();
   frame=requestAnimationFrame(enter);
  };
  frame=requestAnimationFrame(enter);
 }
 return ()=>{
  disposed=true;stop();observer.disconnect();reduced.removeEventListener('change',stop);
  canvas.removeEventListener('keydown',keys);canvas.removeEventListener('webglcontextlost',onLost);
  controls.dispose();
  const geometries=new Set<T.BufferGeometry>(),materials=new Set<T.Material>();
  scene.traverse(item=>{
   if(item instanceof T.Mesh||item instanceof T.Points)geometries.add(item.geometry);
   if(item instanceof T.Mesh||item instanceof T.Points||item instanceof T.Sprite)
    for(const material of Array.isArray(item.material)?item.material:[item.material])materials.add(material);
  });
  geometries.forEach(item=>item.dispose());materials.forEach(item=>item.dispose());textures.forEach(item=>item.dispose());
  renderer.dispose();renderer.forceContextLoss();canvas.remove();
 };
}
