import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import { inside } from "./engine.js";
import { rooms } from "./plan.js";
import { fixtures } from "./lighting.js";
import {
  installRuns,
  receiveIndirect,
  indirectMood,
  dimFixturesField,
  dimIndirect,
} from "./indirect.js";

test("dining has its own source and every space has working main lights", () => {
  const lamps = [];
  const skip = () => {};
  const mat = () => new THREE.MeshStandardMaterial();
  const api = {
    THREE,
    group: new THREE.Group(),
    rooms,
    inside,
    mat,
    box: skip,
    beam: skip,
    cyl: skip,
    ell: () => new THREE.Object3D(),
    light(x, z, y, intensity, color, direct, switched) {
      const room = rooms.find((r) => inside(x, z, r.poly));
      assert(room && switched && intensity > 0, "Invalid fixture at " + [x, z]);
      lamps.push({ pos: new THREE.Vector3(x / 24, y, z / 24), room, intensity, direct, switched });
    },
  };
  fixtures(api);
  for (const room of rooms)
    assert(
      lamps.some((l) => l.room === room),
      room.id,
    );
  const direct = lamps.filter((l) => l.direct);
  assert(direct.length <= 8);
  assert.deepEqual(
    direct
      .filter((l) => l.room.id === "living")
      .map((l) => l.direct)
      .sort(),
    ["dining", "salon"],
  );

  installRuns({ ...api, lamps });
  // Check the actual texture and uniforms passed to surface shaders.
  const surface = mat(),
    shader = { uniforms: {}, vertexShader: "", fragmentShader: "" };
  receiveIndirect(surface);
  surface.onBeforeCompile(shader);
  const { ledField, fixturePower, ledPower } = shader.uniforms;
  const { data, width, height, depth } = ledField.value.image;
  for (const { pos, room, direct } of lamps) {
    if (direct) continue;
    const x = Math.floor((pos.x * width) / 49),
      y = Math.floor(((pos.y - 1) * height) / 11.5),
      z = Math.floor((pos.z * depth) / 46.5);
    assert(data[4 * (x + width * (y + height * z)) + 2] > 0, room.id);
    if (pos.y > 8.5) assert(data[4 * (x + width * height * z) + 2] > 0, room.id + " floor");
  }
  for (const phase of ["Night", "Golden hour", "Daylight"]) {
    indirectMood(phase);
    dimIndirect(0);
    dimFixturesField(1);
    assert(fixturePower.value.x > 0 && ledPower.value === 0);
    dimIndirect(1);
    dimFixturesField(0);
    assert(fixturePower.value.x === 0 && fixturePower.value.y > 0 && ledPower.value > 0);
  }
});
