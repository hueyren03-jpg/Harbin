import {BoxGeometry,ConeGeometry,CylinderGeometry,Group,Mesh,MeshStandardMaterial} from 'three';
import {kinds} from '../config';
import type {Kind} from '../data/trip';

export function makeMiniature(kind:Kind){
  const model=new Group(),body=new Group();
  model.add(body);
  const paint=(c:string)=>{
    const material=new MeshStandardMaterial({color:c,roughness:0.89});
    return material;
  };
  const snow=paint('#e8edee'),edge=paint('#a4b9bb'),accent=paint(kinds[kind].color),shadow=paint('#314943');
  const place=(g:Group,geo:BoxGeometry|CylinderGeometry|ConeGeometry,material:MeshStandardMaterial,x:number,y:number,z:number)=>{
    const piece=new Mesh(geo,material);piece.position.set(x,y,z);g.add(piece);return piece;
  };
  place(model,new CylinderGeometry(1.45,1.55,0.18,6),edge,0,0.01,0);
  place(model,new CylinderGeometry(1.43,1.43,0.12,6),snow,0,0.15,0);
  if(kind==='airport'){
    const tarmac=paint('#263e55'),glass=paint('#71c4ce'),beacon=paint('#e4ac60');
    // The runway reads across the base; the terminal and tower are behind it.
    place(body,new BoxGeometry(2.13,0.03,0.45),tarmac,0,0.224,0.38);
    for(const x of [-0.73,-0.365,0,0.365,0.73]){
      place(body,new BoxGeometry(0.18,0.010,0.025),snow,x,0.243,0.38);
    }
    for(const x of [-0.93,0.93]){
      place(body,new BoxGeometry(0.025,0.01,0.26),snow,x,0.243,0.38);
    }
    place(body,new BoxGeometry(1.15,0.33,0.56),accent,-0.39,0.375,-0.44);
    place(body,new BoxGeometry(1.23,0.09,0.66),snow,-0.39,0.585,-0.44);
    place(body,new BoxGeometry(0.97,0.115,0.014),glass,-0.39,0.449,-0.154);
    place(body,new CylinderGeometry(0.115,0.146,0.72,6),edge,0.63,0.57,-0.46);
    place(body,new CylinderGeometry(0.22,0.185,0.19,6),glass,0.63,1.008,-0.46);
    place(body,new CylinderGeometry(0.23,0.23,0.05,6),snow,0.63,1.126,-0.46);
    place(body,new CylinderGeometry(0.027,0.027,0.14,6),tarmac,0.63,1.208,-0.46);
    place(body,new BoxGeometry(0.06,0.052,0.06),beacon,0.63,1.296,-0.46);
  }else if(kind==='nature'){
    place(body,new ConeGeometry(0.9,1.5,6),accent,0.27,0.96,0);
    place(body,new ConeGeometry(0.39,0.63,6),snow,0.27,1.46,0);
    place(body,new ConeGeometry(0.51,0.89,5),shadow,-0.59,0.65,0.19);
  }else if(kind==='landmark'){
    place(body,new BoxGeometry(1.12,0.82,0.94),accent,0,0.63,0);
    place(body,new CylinderGeometry(0.31,0.4,0.43,6),edge,0,1.23,0);
    place(body,new ConeGeometry(0.41,0.64,6),shadow,0,1.75,0);
    place(body,new BoxGeometry(0.19,0.37,0.07),snow,0,0.52,0.49);
  }else{
    place(body,new BoxGeometry(1.28,0.75,0.92),accent,0,0.57,0);
    const roof=place(body,new ConeGeometry(0.98,0.52,4),snow,0,1.16,0);roof.rotation.y=Math.PI/4;
    place(body,new BoxGeometry(0.22,0.37,0.08),shadow,0.11,0.44,0.46);
  }
  return {model,body};
}
