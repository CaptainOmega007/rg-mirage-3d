import { Reflector } from "three/addons/objects/Reflector.js";
import { Box3, Frustum, Matrix4, Vector3, UnsignedByteType, ShapeGeometry } from "three";
import { walls } from "./plan.js";

// Keep the ordinary material as a fallback. Mirrors share a single active
// reflection pass and never render one another.
const mirrors = [];
const frustum = new Frustum(),
  view = new Matrix4();
const offset = new Vector3(),
  normal = new Vector3(),
  center = new Vector3();

export function collectMirrors(group, scene, hdr = true) {
  group.traverse((obj) => {
    if (!obj.userData.mirrorFace && !obj.userData.tvScreen) return;
    // Reflect only the polished face. Extrusion sidewalls are part of the frame.
    const face =
      obj.geometry.type === "ExtrudeGeometry"
        ? new ShapeGeometry(obj.geometry.parameters.shapes, 24)
        : obj.geometry.clone();
    const mirror = new Reflector(face, {
      textureWidth: 512,
      textureHeight: 512,
      multisample: 0,
      clipBias: 0.002,
      color: 0x808080,
    });
    // Smoked, powered-off displays reflect a small fraction of room light.
    // Reuse the single visible planar pass, including its performance fallback.
    if (obj.userData.tvScreen) {
      mirror.material.fragmentShader = mirror.material.fragmentShader.replace(
        "blendOverlay( base.rgb, color )",
        "vec3(.006,.008,.012) + min(base.rgb,vec3(1.8)) * vec3(.046,.053,.063)",
      );
    }
    obj.getWorldPosition(mirror.position);
    obj.getWorldQuaternion(mirror.quaternion);
    obj.getWorldScale(mirror.scale);
    if (!hdr) mirror.getRenderTarget().texture.type = UnsignedByteType;
    obj.geometry.computeBoundingBox();
    mirror.translateZ(obj.geometry.boundingBox.max.z * mirror.scale.z + 0.006);
    mirror.visible = false;
    mirror.geometry.computeBoundingSphere();
    mirror.updateMatrixWorld();
    mirror.userData.bounds = new Box3().setFromObject(mirror);
    mirrors.push(mirror);
    scene.add(mirror);
  });
}

// Check the sightline against the same plan that drives walking. Ignore
// transparent openings and the wall on which the mirror itself is mounted.
function blocked(from, to) {
  const x = from.x * 24,
    z = from.z * 24;
  const dx = to.x * 24 - x,
    dz = to.z * 24 - z;
  for (const [a, b, c, d, type] of walls) {
    if (type !== "wall" && type !== "shaft") continue;
    const vertical = a === c;
    const delta = vertical ? dx : dz;
    if (Math.abs(delta) < 0.001) continue;
    const t = (vertical ? a - x : b - z) / delta;
    if (t <= 0 || t >= 0.995) continue;
    const crossing = vertical ? z + t * dz : x + t * dx;
    if (vertical ? crossing >= b && crossing <= d : crossing >= a && crossing <= c) return true;
  }
  return false;
}

export function selectMirror(camera, enabled, resolution = 1024) {
  let closest = 14,
    selected;
  if (enabled) {
    camera.updateMatrixWorld();
    frustum.setFromProjectionMatrix(
      view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
    );
  }
  for (const mirror of mirrors) {
    mirror.visible = false;
    if (!enabled || !frustum.intersectsBox(mirror.userData.bounds)) continue;
    center.copy(mirror.geometry.boundingSphere.center).applyMatrix4(mirror.matrixWorld);
    offset.subVectors(center, camera.position);
    const distance = offset.length();
    normal.set(0, 0, 1).applyQuaternion(mirror.quaternion);
    if (distance < closest && offset.dot(normal) < 0 && !blocked(camera.position, center)) {
      closest = distance;
      selected = mirror;
    }
  }
  for (const mirror of mirrors) {
    const size = mirror === selected ? resolution : 512;
    const target = mirror.getRenderTarget();
    // Reflection UVs are projected from the camera. Match its aspect ratio
    // so a portrait screen gets more samples along the vertical axis.
    const aspect = mirror === selected ? camera.aspect : 1;
    const width = Math.max(1, Math.round(size * Math.min(1, aspect)));
    const height = Math.max(1, Math.round(size / Math.max(1, aspect)));
    if (target.width !== width || target.height !== height) target.setSize(width, height);
    mirror.visible = mirror === selected;
  }
}
