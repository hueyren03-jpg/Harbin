import { useEffect,useRef,useState } from 'react';
import { AmbientLight,DirectionalLight,Mesh,OrthographicCamera,Scene,SRGBColorSpace,WebGLRenderer } from 'three';
import {makeMiniature} from './miniature';
import type { Kind } from '../data/trip';
type Props={kind:Kind;reveal:number;bearing:number;onStatus:(ok:boolean)=>void;displayScale?:number};
export default function MiniModel({kind,reveal,bearing,onStatus,displayScale=1}:Props){
 const host=useRef<HTMLSpanElement>(null);
 const draw=useRef<(r:number,a:number)=>void>(()=>{});
 const [ready,setReady]=useState(false);
 useEffect(()=>{
  const node=host.current;if(!node)return;
  const canvas=document.createElement('canvas'), context=canvas.getContext('webgl2',{alpha:true,antialias:true});
  if(!context){setReady(false);onStatus(false);return;}
  let renderer:WebGLRenderer;
  try{renderer=new WebGLRenderer({canvas,context,alpha:true,antialias:true});}
  catch{setReady(false);onStatus(false);return;}
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));
  renderer.setSize(130*displayScale,112*displayScale);
  renderer.outputColorSpace=SRGBColorSpace;
  const scene=new Scene(),camera=new OrthographicCamera(-2.3,2.3,1.98,-1.98,0.1,30);
  camera.position.set(5.4,5.3,7.5);
  camera.lookAt(0,0.45,0);
  const {model,body}=makeMiniature(kind);scene.add(model);
  const sun=new DirectionalLight('#fff2d8',2.55);sun.position.set(-4,8,6);
  scene.add(new AmbientLight('#d5e6fa',1.75),sun);
  node.append(canvas);
  setReady(true);onStatus(true);
  draw.current=(r,a)=>{
    model.rotation.y=a*Math.PI/180;
    body.scale.y=Math.max(0.001,r);
    renderer.render(scene,camera);
  };
  draw.current(1,0);
  const lost=()=>{setReady(false);onStatus(false);draw.current=()=>{};};
  canvas.addEventListener('webglcontextlost',lost);
  return ()=>{
   canvas.removeEventListener('webglcontextlost',lost);
   draw.current=()=>{};
   const materials=new Set<import('three').Material>();
   scene.traverse(o=>{if(o instanceof Mesh){o.geometry.dispose();for(const material of Array.isArray(o.material)?o.material:[o.material])materials.add(material);}});
   materials.forEach(m=>m.dispose());
   renderer.dispose();renderer.forceContextLoss();canvas.remove();
  };
 },[kind,onStatus,displayScale]);
 useEffect(()=>{draw.current(reveal,bearing);},[reveal,bearing,kind]);
 return <span ref={host} className="mini-model" data-shape={kind} data-ready={ready} aria-hidden="true"/>;
}
