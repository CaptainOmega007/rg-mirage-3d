import { Reflector } from "three/addons/objects/Reflector.js";
import {Vector3} from "three";

// Retain the standard material behind the optical plane as a low-cost
// fallback. Only one plane can render, preventing recursive reflections.
const mirrors=[];
export function collectMirrors(group,scene) {
  group.traverse(obj=>{
    if(!obj.userData.mirrorFace) return;
    const r=new Reflector(obj.geometry.clone(),{
      textureWidth:512,textureHeight:512,multisample:0,clipBias:.002,color:0x888480
    });
    r.position.copy(obj.position);
    r.quaternion.copy(obj.quaternion);
    r.translateZ(.006);
    r.visible=false;
    mirrors.push(r);
    scene.add(r);
  });
}
const offset=new Vector3(), normal=new Vector3(), forward=new Vector3();
export function selectMirror(camera,enabled) {
  let closest=8, selected;
  camera.getWorldDirection(forward);
  for(const r of mirrors){
    r.visible=false;
    if(!enabled) continue;
    offset.subVectors(r.position,camera.position);
    const distance=offset.length();
    normal.set(0,0,1).applyQuaternion(r.quaternion);
    if(distance<closest && offset.dot(normal)<0 && offset.dot(forward)>0){
      closest=distance; selected=r;
    }
  }
  if(selected) selected.visible=true;
}
