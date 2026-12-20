import assert from "node:assert/strict";
import test from "node:test";
import * as T from "three";
import { collectMirrors, selectMirror } from "./reflections.js";

test("bedroom glass reflects less than mirrors and shares their one-pass budget", () => {
  const group = new T.Group(),
    scene = new T.Scene();
  const camera = new T.PerspectiveCamera(64, 1, 0.01, 40);
  camera.position.set(510 / 24, 4, 430 / 24);
  for (const [type, z] of [
    ["tvScreen", 370],
    ["mirrorFace", 315],
  ]) {
    const face = new T.Mesh(new T.PlaneGeometry(3, 2), new T.MeshStandardMaterial());
    face.position.set(510 / 24, 4, z / 24);
    face.userData[type] = true;
    group.add(face);
  }
  collectMirrors(group, scene);
  const [screen, mirror] = scene.children;
  assert.notEqual(screen.material.fragmentShader, mirror.material.fragmentShader);
  selectMirror(camera, true);
  assert.equal(screen.visible, true);
  assert.equal(mirror.visible, false);
  camera.position.z = 355 / 24;
  selectMirror(camera, true);
  assert.equal(screen.visible, false);
  assert.equal(mirror.visible, true);
  selectMirror(camera, false);
  assert.ok(scene.children.every((item) => !item.visible));
});
