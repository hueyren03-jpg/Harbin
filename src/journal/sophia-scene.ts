import * as T from 'three';

export type SceneDriver={play:(done:()=>void)=>void;turn:(direction:-1|1)=>void;dispose:()=>void};
const TAU=Math.PI*2;
const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
const ease=(t:number)=>t*t*(3-2*t);
function seeded(seed:number){
 return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/0x100000000;};
}
function texture(size:number,paint:(context:CanvasRenderingContext2D)=>void){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=size;
 const ctx=canvas.getContext('2d');if(!ctx)throw new Error('Canvas is unavailable');
 paint(ctx);const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;return map;
}
function halo(color:string){
 return texture(64,ctx=>{
  const gradient=ctx.createRadialGradient(32,32,0,32,32,31.5);
  gradient.addColorStop(0,color);gradient.addColorStop(.2,color);gradient.addColorStop(1,'transparent');
  ctx.fillStyle=gradient;ctx.fillRect(0,0,64,64);
 });
}
function brickTexture(){
 const rng=seeded(22);
 return texture(192,ctx=>{
  ctx.fillStyle='#6b4e4e';ctx.fillRect(0,0,192,192);
  for(let row=0;row<18;row++)for(let i=-1;i<8;i++){
   const x=i*24+(row%2)*12,y=row*(192/18),n=rng();
   ctx.fillStyle=['#af6959','#b87864','#ad735d','#9d574e','#b47463'][Math.floor(n*5)];
   ctx.fillRect(x,y,23.2,9.7);
   ctx.fillStyle='#e2a18755';ctx.fillRect(x,y,23,.8);
  }
 });
}
const paint=(color:string,extra:T.MeshStandardMaterialParameters={})=>new T.MeshStandardMaterial({color,roughness:.89,...extra});
function mesh(parent:T.Object3D,g:T.BufferGeometry,m:T.Material,x=0,y=0,z=0){
 const item=new T.Mesh(g,m);item.position.set(x,y,z);parent.add(item);return item;
}
export function buildSnowMiniature(scene:T.Scene){
 const root=new T.Group();scene.add(root);
 const bricks=brickTexture(),amber=halo('#ffcb7b'),flake=halo('#ffffff');
 const brick=paint('#fff5ec',{map:bricks}),brickTrim=paint('#ca8876'),stone=paint('#bec7cd'),snow=paint('#e5f0fb');
 const snowBlue=paint('#adc4df'),slate=paint('#243d55'),edge=paint('#516e8c'),roof=paint('#1a585b',{roughness:.53,metalness:.1});
 const seam=paint('#4a8588',{roughness:.55}),brass=paint('#d3af71',{roughness:.43,metalness:.24}),dark=paint('#182b37');
 const pine=paint('#294d55'),fir=paint('#203942');
 const glass=new T.MeshBasicMaterial({color:'#ffcd84'});
 const glassDark=new T.MeshBasicMaterial({color:'#d98d54'});
 const boxes=new Map<string,T.BoxGeometry>();
 const box=(p:T.Object3D,x:number,y:number,z:number,w:number,h:number,d:number,m:T.Material)=>{
  const key=[w,h,d].join(':');let g=boxes.get(key);
  if(!g){g=new T.BoxGeometry(w,h,d);boxes.set(key,g);}
  return mesh(p,g,m,x,y,z);
 };
 const round=(p:T.Object3D,x:number,y:number,z:number,top:number,bottom:number,h:number,n:number,m:T.Material)=>{
  const part=mesh(p,new T.CylinderGeometry(top,bottom,h,n),m,x,y,z);
  if(n===8)part.rotation.y=Math.PI/8;
  return part;
 };
 const arch=(w:number,h:number)=>{
  const s=new T.Shape(),r=w/2;
  s.moveTo(-r,0);s.lineTo(r,0);s.lineTo(r,h-r);s.absarc(0,h-r,r,0,Math.PI,false);s.closePath();
  return new T.ShapeGeometry(s,16);
 };
 const apertures=new Map<string,T.ShapeGeometry>();
 const archGeo=(w:number,h:number)=>{
  const key=[w,h].join(':');let g=apertures.get(key);
  if(!g){g=arch(w,h);apertures.set(key,g);}return g;
 };
 const window=(p:T.Object3D,x:number,y:number,z:number,w:number,h:number)=>{
  mesh(p,archGeo(w+.12,h+.07),brickTrim,x,y-.015,z+.01);
  mesh(p,archGeo(w+.052,h+.018),dark,x,y,z+.019);
  mesh(p,archGeo(w,h),glass,x,y+.004,z+.027);
  mesh(p,archGeo(w-.038,h*.67),glassDark,x,y+.007,z+.031);
  box(p,x,y+h*.42,z+.035,.025,h*.81,.023,dark);
  box(p,x,y+h*.44,z+.035,w,.026,.023,dark);
  box(p,x,y-.035,z+.04,w+.14,.045,.11,stone);
 };
 const facade=(p:T.Object3D,x:number,z:number,yaw:number,width:number,height:number,large=false)=>{
  const f=new T.Group();f.position.set(x,0,z);f.rotation.y=yaw;p.add(f);
  for(const s of [-1,1]){
   box(f,s*(width/2-.09),height*.52,.036,.11,height*.86,.096,brickTrim);
   box(f,s*(width/2-.09),height*.92,.06,.2,.055,.14,stone);
  }
  box(f,0,height-.03,.05,width+.1,.094,.14,stone);
  box(f,0,.13,.02,width+.05,.17,.13,stone);
  if(large){
   window(f,0,.188,.052,.45,1.02);
   window(f,-width*.31,.83,.04,.22,.61);
   window(f,width*.31,.83,.04,.22,.61);
  }else for(const n of [-1,0,1])window(f,n*width*.255,height*.33,.027,width*.16,height*.44);
  return f;
 };
 const gable=(p:T.Object3D,x:number,y:number,z:number,width:number,rise:number,depth:number,yaw=0)=>{
  const triangle=new T.Shape();triangle.moveTo(-width/2,0);triangle.lineTo(width/2,0);triangle.lineTo(0,rise);triangle.closePath();
  const body=mesh(p,new T.ExtrudeGeometry(triangle,{depth,bevelEnabled:false}),brick,x,y,z);body.rotation.y=yaw;
  const cap=new T.Group();cap.position.set(x,y,z);cap.rotation.y=yaw;p.add(cap);
  const length=Math.hypot(width/2+.08,rise+.065);
  for(const s of [-1,1]){
   const pitch=-s*Math.atan2(rise,width/2);
   const plank=box(cap,s*(width/4+.04),rise*.52+.02,depth/2,length,.078,depth+.18,roof);plank.rotation.z=pitch;
   const powder=box(cap,s*(width/4+.04),rise*.52+.07,depth/2,length*.98,.037,depth*.92,snow);powder.rotation.z=pitch;
  }
 };
 const onion=(p:T.Object3D,x:number,y:number,z:number,r:number,h:number)=>{
  const profile=[[.82,0],[.97,.1],[1,.24],[.93,.42],[.72,.61],[.47,.79],[.23,.9],[.078,1]].map(([a,b])=>new T.Vector2(a*r,b*h));
  mesh(p,new T.LatheGeometry(profile,32),roof,x,y,z);
  for(let i=0;i<12;i++){
   const angle=i*TAU/12;
   const points=profile.map(q=>new T.Vector3(x+Math.sin(angle)*(q.x+.006),y+q.y,z+Math.cos(angle)*(q.x+.006)));
   mesh(p,new T.TubeGeometry(new T.CatmullRomCurve3(points),16,r*.009,3,false),seam);
  }
  round(p,x,y+h+.045,z,.05,.065,.12,12,brass);
  const cross=Math.max(.23,r*.52);
  box(p,x,y+h+.13+cross*.4,z,.03,cross,.034,brass);
  box(p,x,y+h+.13+cross*.5,z,cross*.64,.027,.035,brass);
  const bar=box(p,x,y+h+.13+cross*.16,z,cross*.41,.021,.03,brass);bar.rotation.z=.33;
 };
 const drum=(p:T.Object3D,x:number,y:number,z:number,r:number,h:number)=>{
  round(p,x,y,z,r,r,h,16,brick);round(p,x,y+h/2,z,r*1.075,r*1.075,h*.12,16,brickTrim);
  round(p,x,y-h/2,z,r*1.025,r*1.025,h*.095,16,stone);
  for(let i=0;i<8;i++){
   const a=i*TAU/8;
   const frame=new T.Group();frame.rotation.y=a;
   frame.position.set(x+Math.sin(a)*r*.983,y-h*.32,z+Math.cos(a)*r*.983);p.add(frame);
   window(frame,0,0,0,r*.24,h*.62);
  }
 };
 // Eight-sided layered base and scored snowy flagstones.
 round(root,0,-.53,0,4.73,4.61,.28,8,slate);
 round(root,0,-.345,0,4.79,4.76,.091,8,edge);
 round(root,0,-.21,0,4.82,4.79,.17,8,snowBlue);
 round(root,0,-.071,0,4.72,4.82,.136,8,snow);
 const paving=paint('#93a6ba'),paver=paint('#c7d5e2');
 box(root,0,.003,2.56,1.65,.038,3.27,paving);
 for(let i=0;i<11;i++)for(let j=0;j<4;j++)box(root,(j-1.5)*.385,.027,1.09+i*.279,.352,.023,.25,paver);
 const church=new T.Group();church.position.set(0,.02,-.3);root.add(church);
 box(church,0,.12,0,2.9,.24,2.68,stone);
 box(church,0,1.46,-.08,2.28,2.70,2.42,brick);
 facade(church,0,-1.31,Math.PI,2.28,2.77);
 for(const s of [-1,1]){
  box(church,s*1.49,.95,.08,1.04,1.84,1.58,brick);
  facade(church,s*2.013,.08,s*Math.PI/2,1.58,1.86);
  facade(church,s*1.49,.88,0,1,1.86);
  gable(church,s*1.49,1.88,-.76,1.13,.53,1.67);
  round(church,s*1.46,2.6,.018,.31,.34,.2,12,stone);
  drum(church,s*1.46,2.83,.018,.32,.46);
  onion(church,s*1.46,3.08,.018,.36,.64);
 }
 box(church,0,.86,1.39,1.52,1.68,1.04,brick);
 facade(church,0,1.92,0,1.52,1.68,true);
 gable(church,0,1.71,.86,1.66,.63,1.08);
 window(church,0,1.82,1.962,.23,.30);
 for(let step=0;step<4;step++)box(church,0,.037+step*.049,2.28-step*.115,1.24-step*.025,.073,.32,stone);
 for(const a of [-1,1])window(church,a*.66,1.93,1.14,.28,.66);
 box(church,0,2.81,-.085,2.35,.14,2.53,stone);
 gable(church,0,2.89,-1.34,2.48,.59,2.49);
 round(church,0,3.24,-.12,.93,1.08,.33,16,stone);
 drum(church,0,3.77,-.12,.90,.88);
 onion(church,0,4.23,-.12,1.17,1.31);
 // Snow on pines and amber lamps in the square.
 const tree=(x:number,z:number,h:number)=>{
  round(root,x,h*.23,z,.075,.12,h*.46,7,dark);
  for(let n=0;n<3;n++){
   const r=h*(.35-n*.065),base=h*(.35+n*.205),rise=h*(.53-n*.034);
   round(root,x,base,z,.012,r,rise,9,n===0?fir:pine);
   round(root,x,base+rise*.11,z,.006,r*.78,rise*.83,9,n===0?snowBlue:snow);
  }
 };
 const trees=[[-3.06,-1.91,1.87],[-3.71,-.48,1.15],[-2.16,-3.29,1.57],[3.39,-.84,1.32],[2.62,-2.42,1.53],[3.30,1.53,.98],[-3.19,2.02,1.21]];
 for(const [x,z,h] of trees)tree(x,z,h);
 const lamp=(x:number,z:number)=>{
  round(root,x,.68,z,.038,.052,1.36,8,dark);
  round(root,x,.05,z,.091,.13,.10,8,edge);
  box(root,x,1.36,z,.155,.18,.155,glass);
  round(root,x,1.49,z,.042,.145,.13,4,dark);
  const sprite=new T.Sprite(new T.SpriteMaterial({map:amber,transparent:true,opacity:.58,depthWrite:false,blending:T.AdditiveBlending}));
  sprite.position.set(x,1.36,z);sprite.scale.setScalar(.67);root.add(sprite);
  const light=new T.PointLight('#ffb467',4.8,4,2);light.position.set(x,1.32,z);root.add(light);
 };
 for(const x of [-1.5,1.5])for(const z of [1.89,3.32])lamp(x,z);
 const glow=new T.PointLight('#ff9d5b',7.6,6.5,2);glow.position.set(0,1.02,2.58);root.add(glow);
 return {textures:[bricks,amber,flake],flake};
}

export function mountScene(host:HTMLElement,onLost:()=>void):SceneDriver{
 const canvas=document.createElement('canvas');
 const context=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'default'});
 if(!context)throw new Error('WebGL 2 is unavailable');
 const renderer=new T.WebGLRenderer({canvas,context,alpha:true,antialias:true});
 renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.65));
 renderer.outputColorSpace=T.SRGBColorSpace;
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;
 renderer.setClearColor(0x142338,0);
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,65);
 const {textures,flake}=buildSnowMiniature(scene);
 scene.add(new T.HemisphereLight('#cce6ff','#344260',1.68));
 const moon=new T.DirectionalLight('#bbdfff',2.7);moon.position.set(-5,10,2);scene.add(moon);
 const rim=new T.DirectionalLight('#7fbefe',2.15);rim.position.set(1,6,-8);scene.add(rim);
 const near=new T.DirectionalLight('#ffe3bc',.64);near.position.set(3,4,10);scene.add(near);

 const rand=seeded(44),count=198,initials=Array.from({length:count},()=>[(rand()-.5)*14,rand()*8,(rand()-.5)*11,rand()]);
 const coordinates=new Float32Array(count*3),geometry=new T.BufferGeometry();
 const attr=new T.BufferAttribute(coordinates,3).setUsage(T.DynamicDrawUsage);
 geometry.setAttribute('position',attr);
 const flakes=new T.Points(geometry,new T.PointsMaterial({map:flake,size:2.5,sizeAttenuation:false,color:'#e0f0ff',transparent:true,opacity:.74,depthWrite:false,alphaTest:.03}));
 flakes.frustumCulled=false;scene.add(flakes);
 host.appendChild(canvas);canvas.addEventListener('webglcontextlost',onLost);

 let id=0,angle=.58,zoom=1,height=7.75,target=2.38,snowTime=0;
 const draw=()=>{
  camera.position.set(Math.sin(angle)*14,height,Math.cos(angle)*14);
  camera.zoom=zoom;camera.lookAt(0,target,0);camera.updateProjectionMatrix();
  for(let i=0;i<count;i++){
   const [x,y,z,n]=initials[i];
   coordinates[i*3]=x+Math.sin(snowTime*.7+n*TAU)*.15+snowTime*.1;
   coordinates[i*3+1]=(y+16-snowTime*(.36+n*.55))%8;
   coordinates[i*3+2]=z;
  }
  attr.needsUpdate=true;renderer.render(scene,camera);
 };
 const resize=()=>{
  const {width,height:boundsHeight}=host.getBoundingClientRect();
  if(width<1||boundsHeight<1)return;
  const aspect=width/boundsHeight,viewHeight=Math.max(8.6,11.6/aspect);
  camera.left=-viewHeight*aspect/2;camera.right=-camera.left;
  camera.top=viewHeight/2;camera.bottom=-camera.top;
  renderer.setSize(width,boundsHeight,false);draw();
 };
 const observer=new ResizeObserver(resize);observer.observe(host);resize();
 const animate=(duration:number,step:(t:number)=>void,finish?:()=>void)=>{
  cancelAnimationFrame(id);const start=performance.now();
  const tick=(now:number)=>{
   const t=Math.min(1,(now-start)/duration);
   step(t);draw();
   if(t<1)id=requestAnimationFrame(tick);else finish?.();
  };
  id=requestAnimationFrame(tick);
 };
 return {
  play(done){
   animate(2180,t=>{
    const k=ease(t),flutter=ease(Math.min(1,t*1.5));
    angle=mix(-.32,.62,k);zoom=mix(.87,1.07,flutter);height=mix(10.1,6.72,k);target=mix(2.2,2.53,k);snowTime=t*3.2;
   },done);
  },
  turn(direction){
   const from=angle;animate(420,t=>{angle=from+direction*.55*ease(t);});
  },
  dispose(){
   cancelAnimationFrame(id);observer.disconnect();canvas.removeEventListener('webglcontextlost',onLost);
   const geometries=new Set<T.BufferGeometry>(),materials=new Set<T.Material>();
   scene.traverse(item=>{
    if(item instanceof T.Mesh||item instanceof T.Points||item instanceof T.Sprite){
     if(item.geometry)geometries.add(item.geometry);
     for(const material of Array.isArray(item.material)?item.material:[item.material])materials.add(material);
    }
   });
   geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());
   renderer.dispose();renderer.forceContextLoss();canvas.remove();
  },
 };
}
