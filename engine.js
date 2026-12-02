import * as T from "three";
import { marbleFloor, parquetFloor } from "./floors.js";
import { installRuns, receiveIndirect, indirectMood } from "./indirect.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { HDRLoader } from "three/addons/loaders/HDRLoader.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { rooms, walls, shafts } from "./plan.js";
import { ceilings, SLAB, SOFFIT, inset } from "./ceilings.js";
import { furnish } from "./furniture.js";
import { fixtures, curtains } from "./lighting.js";

const S = 24,
  height = SLAB;
export const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(68, 1, 0.065, 420);
export const overhead = new T.Group(),
  tall = new T.Group(),
  shell = new T.Group(),
  grounds = new T.Group();
export const obstacles = [],
  lamps = [];
let group = shell,
  renderer,
  env,
  sky,
  sun,
  fill,
  ground,
  phase = "Daylight",
  walking = false;
const photos = {},
  normals = {};
let panorama;
async function loadFinishes(progress) {
  const urls = {
    oak: "rosewood_veneer1",
    linen: "rough_linen",
    stone: "marble_01",
    tile: "marble_tiles",
    plank: "wood_floor",
    plaster: "plastered_wall_02",
  };
  const manager = new T.LoadingManager();
  const embedded = document.getElementById("embedded-materials");
  if (embedded) {
    const assets = JSON.parse(embedded.textContent);
    manager.setURLModifier((url) => assets[url.split("/").at(-1)] ?? url);
    embedded.remove();
  }
  const loader = new T.TextureLoader(manager),
    base = import.meta.env.BASE_URL + "materials/";
  let count = 0;
  const done = () =>
    progress(
      2 + Math.round((++count / 9) * 16),
      "Loading local material library · " + count + " / 9",
    );
  await Promise.all([
    ...Object.entries(urls).map(async ([name, id]) => {
      const t = await loader.loadAsync(base + id + "-Diffuse.jpg");
      t.colorSpace = T.SRGBColorSpace;
      t.wrapS = t.wrapT = T.RepeatWrapping;
      t.anisotropy = 4;
      photos[name] = t;
      done();
    }),
    ...["linen", "plank"].map(async (name) => {
      const t = await loader.loadAsync(base + urls[name] + "-nor_gl.jpg");
      t.wrapS = t.wrapT = T.RepeatWrapping;
      t.anisotropy = 4;
      normals[name] = t;
      done();
    }),
    (async () => {
      panorama = await new HDRLoader(manager).loadAsync(
        base + "kloofendal_48d_partly_cloudy-hdri.hdr",
      );
      panorama.mapping = T.EquirectangularReflectionMapping;
      done();
    })(),
  ]);
  photos.walnut = photos.oak;
}
function contactShadows() {
  const c = document.createElement("canvas");
  c.width = c.height = 96;
  const ctx = c.getContext("2d");
  const image = ctx.createImageData(96, 96);
  for (let y = 0; y < 96; y++)
    for (let x = 0; x < 96; x++) {
      const i = 4 * (y * 96 + x),
        edge = Math.max(Math.abs(x - 47.5), Math.abs(y - 47.5)) / 47.5;
      image.data[i] = 57;
      image.data[i + 1] = 43;
      image.data[i + 2] = 33;
      image.data[i + 3] = Math.round(
        105 * (1 - T.MathUtils.smoothstep(edge, 0.54, 1)),
      );
    }
  ctx.putImageData(image, 0, 0);
  const m = new T.MeshBasicMaterial({
    map: new T.CanvasTexture(c),
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  group = shell;
  for (const [a, b, u, v] of obstacles) {
    const g = new T.PlaneGeometry((u - a) / 24 + 0.95, (v - b) / 24 + 0.95);
    g.rotateX(-Math.PI / 2);
    mesh(g, m, (a + u) / 2, (b + v) / 2, 0.056);
  }
}
const materials = new Map(),
  geometries = new Map(),
  finishes = new Map(),
  pool = [];
const cached = (key, fn) => {
  if (!geometries.has(key)) geometries.set(key, fn());
  return geometries.get(key);
};
function surface(finish) {
  if (finishes.has(finish)) return finishes.get(finish);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext("2d"),
    img = ctx.createImageData(256, 256);
  let seed = 27;
  const rnd = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  for (let z = 0; z < 256; z++)
    for (let x = 0; x < 256; x++) {
      let v = 245 - rnd() * 6;
      if (["oak", "walnut", "plank"].includes(finish)) {
        const a = x + 2 * Math.sin(z * 0.025 + x * 0.08) + Math.sin(z * 0.063);
        v =
          233 +
          8 * Math.sin(a * 1.3) +
          6 * Math.sin(a * 0.24) +
          5 * Math.sin(a * 2.8) +
          rnd() * 5;
        if (
          finish === "plank" &&
          (x % 32 === 0 || (z + (Math.floor(x / 32) % 3) * 37) % 128 === 0)
        )
          v -= 34;
      }
      if (finish === "linen")
        v =
          233 +
          9 * Math.cos(x * Math.PI) +
          7 * Math.cos(z * Math.PI) +
          rnd() * 6;
      if (["stone", "tile", "deck"].includes(finish)) {
        v = 243 + 3 * Math.sin(x * 0.12 + Math.sin(z * 0.067) * 4) + rnd() * 6;
        if (finish === "tile" && (x < 2 || z < 2)) v -= 22;
        if (finish === "deck" && x % 32 < 2) v -= 60;
      }
      let i = (z * 256 + x) * 4;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
      img.data[i + 3] = 255;
    }
  ctx.putImageData(img, 0, 0);
  const tex = new T.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  finishes.set(finish, tex);
  return tex;
}
function mat(color, finish = "paint") {
  const key = String(color) + finish;
  if (materials.has(key)) return materials.get(key);
  const m = new T.MeshStandardMaterial({
    color,
    roughness: finish === "metal" ? 0.32 : finish === "ceramic" ? 0.28 : 0.81,
    metalness: finish === "metal" ? 0.72 : 0,
  });
  if (
    ["oak", "walnut", "stone", "tile", "deck", "plank", "linen"].includes(
      finish,
    )
  ) {
    m.map = surface(finish);
    m.bumpMap = m.map;
    m.bumpScale = finish === "linen" ? 0.012 : 0.019;
  }
  if (photos[finish]) {
    m.map = photos[finish];
    m.bumpMap = null;
    if (normals[finish]) {
      m.normalMap = normals[finish];
      m.normalScale.setScalar(finish === "linen" ? 0.23 : 0.35);
    }
  }
  if (finish === "glass") {
    m.transparent = true;
    m.opacity = 0.17;
    m.depthWrite = false;
    m.roughness = 0.14;
    m.side = T.DoubleSide;
  }
  if (finish === "glow") {
    m.emissive.set(color);
    m.emissiveIntensity = 1.1;
  }
  materials.set(key, m);
  return m;
}
function mesh(geo, m, x, z, y) {
  const a = new T.Mesh(geo, m);
  a.position.set(x / S, y, z / S);
  group.add(a);
  return a;
}
function box(x, z, y, w, h, d, m, r = 0, round = 0) {
  let a;
  if (round) {
    const rad = Math.min(round, w * 0.48, h * 0.48, d * 0.48);
    a = mesh(
      cached(
        ["r", w, h, d, rad].join(","),
        () => new RoundedBoxGeometry(w, h, d, 1, rad),
      ),
      m,
      x,
      z,
      y + h / 2,
    );
  } else {
    a = mesh(
      cached("box", () => new T.BoxGeometry()),
      m,
      x,
      z,
      y + h / 2,
    );
    a.scale.set(w, h, d);
  }
  a.rotation.y = r;
  return a;
}
function ell(x, z, y, w, h, d, m, r = 0) {
  const small = Math.max(w, h, d) < 0.75;
  const a = mesh(
    small
      ? cached("sphereLow", () => new T.SphereGeometry(0.5, 12, 8))
      : cached("sphere", () => new T.SphereGeometry(0.5, 20, 12)),
    m,
    x,
    z,
    y,
  );
  a.scale.set(w, h, d);
  a.rotation.y = r;
  return a;
}
function cyl(x, z, y, rt, rb, h, m) {
  const a = mesh(
    cached("c" + rt + "," + rb, () => new T.CylinderGeometry(rt, rb, 1, 24)),
    m,
    x,
    z,
    y + h / 2,
  );
  a.scale.y = h;
  return a;
}
function beam(x1, z1, y1, x2, z2, y2, r, m) {
  const v = new T.Vector3((x2 - x1) / S, y2 - y1, (z2 - z1) / S);
  const a = cyl(
    (x1 + x2) / 2,
    (z1 + z2) / 2,
    (y1 + y2) / 2 - v.length() / 2,
    r,
    r,
    v.length(),
    m,
  );
  a.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), v.normalize());
  return a;
}
function obstacle(x, z, w, d) {
  obstacles.push([
    x - (w * S) / 2,
    z - (d * S) / 2,
    x + (w * S) / 2,
    z + (d * S) / 2,
  ]);
}
function light(x, z, y, intensity, color) {
  lamps.push({ pos: new T.Vector3(x / S, y, z / S), intensity, color });
}
function api() {
  return { THREE: T, group, box, ell, cyl, beam, mat, light, rooms, obstacle };
}
function polygon(poly, y, m, flip = false) {
  const sh = new T.Shape();
  poly.forEach(([x, z], i) =>
    i ? sh.lineTo(x / S, -z / S) : sh.moveTo(x / S, -z / S),
  );
  sh.closePath();
  const geo = new T.ShapeGeometry(sh);
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++)
    uv.setXY(i, uv.getX(i) / 5, uv.getY(i) / 5);
  geo.rotateX(-Math.PI / 2);
  if (flip) m.side = T.DoubleSide;
  mesh(geo, m, 0, 0, y);
}
const floorCache = new Map();
// Hand-painted floors: tiled marble in the public rooms and study, brass-grouted green marble in the
// bathrooms and basket-weave parquet in the bedrooms. UV space is feet / 5, so repeat = 5 / period.
function floorMat(kind) {
  if (floorCache.has(kind)) return floorCache.get(kind);
  const wood = kind === "walnut" || kind === "oak";
  const { map, bumpMap, period } = wood ? parquetFloor(T, kind) : marbleFloor(T, kind);
  for (const t of [map, bumpMap]) t && t.repeat.set(5 / period, 5 / period);
  const m = new T.MeshStandardMaterial({
    map,
    bumpMap,
    bumpScale: wood ? 0 : 0.6,
    roughness: wood ? 0.42 : kind === "green" ? 0.14 : 0.17,
    metalness: 0,
  });
  m.envMapIntensity = wood ? 1.0 : 1.5;
  floorCache.set(kind, m);
  return m;
}
const polished = new Map();
function polish(m, roughness) {
  if (!polished.has(m)) {
    const c = m.clone();
    c.roughness = roughness;
    c.envMapIntensity = 1.6;
    polished.set(m, c);
  }
  return polished.get(m);
}
// A flat ring between two nested outlines, used for floor inlays.
function ring(outer, inner, y, m) {
  const sh = new T.Shape();
  outer.forEach(([x, z], i) =>
    i ? sh.lineTo(x / S, -z / S) : sh.moveTo(x / S, -z / S),
  );
  sh.closePath();
  const hole = new T.Path();
  inner.forEach(([x, z], i) =>
    i ? hole.lineTo(x / S, -z / S) : hole.moveTo(x / S, -z / S),
  );
  hole.closePath();
  sh.holes.push(hole);
  const geo = new T.ShapeGeometry(sh);
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 3, uv.getY(i) / 3);
  geo.rotateX(-Math.PI / 2);
  mesh(geo, m, 0, 0, y);
}
function structure() {
  const plaster = mat("#ece1cc", "plaster"),
    oak = mat("#a78261", "oak"),
    trim = mat("#eee3cf"),
    bronze = mat("#8a6a34", "metal"),
    glass = mat("#a9d7d4", "glass");
  for (const r of rooms) {
    group = shell;
    const f = r.outdoor
      ? mat("#ad9981", "deck")
      : r.id === "study"
        ? mat("#cdbda1", "stone")
        : ["master", "sage", "guest"].includes(r.id)
        ? mat("#8a6240", "plank")
        : ["masterBath", "guestBath", "powder", "commonBath"].includes(r.id)
          ? mat("#56655e", "stone")
          : mat("#e3d6bf", "stone");
    const kind = r.id === "study" ? "crema"
      : r.id === "master" || r.id === "guest" ? "walnut"
      : r.id === "sage" ? "oak"
      : ["masterBath", "guestBath", "powder", "commonBath"].includes(r.id) ? "green"
      : "ivory";
    polygon(r.poly, 0.012, r.outdoor ? f : floorMat(kind));
    // Inlaid threshold borders: brass line, dark marble band, brass line.
    if (!r.outdoor && !["masterBath", "guestBath", "powder", "commonBath", "foyer", "passage"].includes(r.id)) {
      const c = ceilings.find((c) => c.id === r.id);
      const wood = ["master", "sage", "guest"].includes(r.id);
      const band = polish(mat(wood ? "#2e1c12" : "#4a3f36", wood ? "walnut" : "stone"), wood ? 0.35 : 0.18);
      const gold = polish(mat("#d6b05c", "metal"), 0.25);
      const rim = (a, b, m, y) => ring(inset(c.outline, a), inset(c.outline, b), y, m);
      rim(11, 13, gold, 0.016);
      rim(13, 29, band, 0.015);
      rim(29, 31, gold, 0.016);
    }
    if (!r.outdoor) {
      group = overhead;
      const c = ceilings.find((c) => c.id === r.id);
      if (c.tray) polygon(r.poly, SLAB, mat("#ece2d2"), true);
      polygon(c.panel, SOFFIT, mat("#f6eee2"), true);
    }
  }
  // Fascias close the half-foot step where a 9.5 ft soffit meets the 10 ft slab of a
  // neighbouring open room, so no daylight or sky shows through the opening.
  group = overhead;
  const fascia = mat("#e9dfcc");
  for (const c of ceilings) {
    if (c.tray) continue;
    c.outline.forEach((p, i) => {
      const q = c.outline[(i + 1) % c.outline.length],
        dx = (q[0] - p[0]) / S,
        dz = (q[1] - p[1]) / S,
        l = Math.hypot(dx, dz);
      if (l < 0.5) return;
      box((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, SOFFIT, l, SLAB - SOFFIT, 0.04, fascia, -Math.atan2(dz, dx));
    });
  }
  for (const [x, z, u, v, type] of walls) {
    const dx = (u - x) / S,
      dz = (v - z) / S,
      l = Math.hypot(dx, dz),
      rot = -Math.atan2(dz, dx),
      cx = (x + u) / 2,
      cz = (z + v) / 2;
    const bar = (y, w, h, d, m) => box(cx, cz, y, w, h, d, m, rot);
    group = shell;
    bar(-0.36, l + 0.08, 0.36, 0.28, mat("#8d8376"));
    if (type === "wall" || type === "shaft") {
      bar(0, l + 0.14, 2.05, 0.3, plaster);
      bar(0.035, l + 0.12, 0.27, 0.33, trim);
      group = tall;
      bar(2.05, l + 0.14, height - 2.05, 0.3, plaster);
    }
    if (type === "rail") {
      bar(0, l, 0.34, 0.22, trim);
      bar(0.32, l, 2.95, 0.06, glass);
      bar(3.27, l, 0.1, 0.12, bronze);
      for (let i = 0; i <= Math.ceil(l / 4); i++) {
        const t = i / Math.ceil(l / 4);
        box(x + (u - x) * t, z + (v - z) * t, 0.3, 0.07, 3, 0.07, bronze);
      }
    }
    if (type === "window" || type === "slider") {
      const base = type === "window" ? 2.7 : 0.05;
      if (type === "window") {
        bar(0, l, 1.35, 0.3, plaster);
        group = tall;
        bar(1.35, l, 1.35, 0.3, plaster);
      }
      group = tall;
      bar(base, l, 0.12, 0.22, bronze);
      bar(8.05, l, 0.14, 0.22, bronze);
      bar(8.19, l, height - 8.19, 0.3, plaster);
      const half = type === "slider" ? 0.48 : 1;
      box(
        x + ((u - x) * half) / 2,
        z + ((v - z) * half) / 2,
        base,
        l * half,
        8.05 - base,
        0.035,
        glass,
        rot,
      );
      for (const t of [0, half, 1])
        box(
          x + (u - x) * t,
          z + (v - z) * t,
          base,
          0.095,
          8.05 - base,
          0.14,
          bronze,
          rot,
        );
    }
    if (type === "door") {
      group = tall;
      bar(7.35, l, height - 7.35, 0.3, plaster);
      bar(7.2, l, 0.15, 0.34, oak);
      for (const [px, pz] of [
        [x, z],
        [u, v],
      ])
        box(px, pz, 0, 0.12, 7.3, 0.34, oak, rot);
    }
  }
  group = tall;
  // Oak entry leaf, shown folded inward along its illustrated hinge side.
  box(53, 847, 0, 0.14, 7.18, 3.4, oak);
  obstacle(53, 847, 0.14, 3.4);
  box(55.1, 818, 3.12, 0.08, 0.45, 0.18, bronze);
  box(57.6, 821, 3.31, 0.18, 0.075, 0.34, bronze, 0, 0.028);
  group = shell;
  for (const [x, z, u, v] of shafts)
    box(
      (x + u) / 2,
      (z + v) / 2,
      -0.08,
      (u - x) / S,
      0.11,
      (v - z) / S,
      mat("#a69883", "stone"),
    );
}
function batch(g) {
  g.updateMatrixWorld(true);
  const table = new Map();
  g.traverse((obj) => {
    if (!obj.isMesh) return;
    const ms = Array.isArray(obj.material) ? obj.material : [obj.material];
    const raw = obj.geometry.index
      ? obj.geometry.toNonIndexed()
      : obj.geometry.clone();
    raw.applyMatrix4(obj.matrixWorld);
    for (const key of Object.keys(raw.attributes))
      if (!["position", "normal", "uv"].includes(key)) raw.deleteAttribute(key);
    if (!raw.attributes.normal) raw.computeVertexNormals();
    if (!raw.attributes.uv)
      raw.setAttribute(
        "uv",
        new T.BufferAttribute(
          new Float32Array(raw.attributes.position.count * 2),
          2,
        ),
      );
    if (ms.length > 1) {
      raw.dispose();
      return;
    }
    const material = ms[0];
    if (!table.has(material)) table.set(material, []);
    table.get(material).push(raw);
  });
  g.clear();
  for (const [m, parts] of table) {
    const geo = mergeGeometries(parts);
    parts.forEach((p) => p.dispose());
    if (!geo) continue;
    receiveIndirect(m);
    const a = new T.Mesh(geo, m);
    a.castShadow = !m.transparent;
    a.receiveShadow = true;
    g.add(a);
  }
}
export async function setup(canvas, progress) {
  renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: "high-performance",
    preserveDrawingBuffer: true,
  });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  scene.add(shell, tall, overhead, grounds);
  const bake = new T.PMREMGenerator(renderer),
    studio = new RoomEnvironment();
  env = bake.fromScene(studio, 0.035);
  scene.environment = env.texture;
  studio.dispose();
  bake.dispose();
  async function step(n, s) {
    progress(n, s);
    await new Promise((r) => setTimeout(r, 30));
  }
  await loadFinishes(progress);
  await step(21, "Tracing walls and glazing");
  structure();
  await step(33, "Furnishing the residence");
  group = shell;
  furnish(api());
  contactShadows();
  group = tall;
  curtains(api());
  await step(60, "Installing architectural lighting");
  group = overhead;
  fixtures(api());
  await step(74, "Preparing surfaces");
  group = tall;
  installRuns(api());
  batch(shell);
  await step(84, "Preparing cutaway");
  batch(tall);
  batch(overhead);
  geometries.forEach((g) => g.dispose());
  geometries.clear();
  sky = new T.HemisphereLight(0xfff6e7, 0xc6b197, 1.8);
  scene.add(sky);
  sun = new T.DirectionalLight(0xffedd7, 3);
  sun.castShadow = true;
  sun.target.position.set(24, 0, 22);
  sun.shadow.camera.left = -39;
  sun.shadow.camera.right = 39;
  sun.shadow.camera.top = 37;
  sun.shadow.camera.bottom = -37;
  sun.shadow.camera.far = 160;
  sun.shadow.normalBias = 0.035;
  sun.shadow.bias = -0.00016;
  scene.add(sun, sun.target);
  fill = new T.DirectionalLight(0xdce8ff, 1);
  fill.position.set(28, 25, 55);
  scene.add(fill);
  ground = new T.Mesh(
    new T.PlaneGeometry(700, 700),
    new T.MeshStandardMaterial({ color: 0xe1ded4, roughness: 1 }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.39;
  ground.receiveShadow = true;
  grounds.add(ground);
  for (let i = 0; i < 4; i++) {
    const p = new T.PointLight(0xffdfbe, 0, 19, 2);
    pool.push(p);
    scene.add(p);
  }
  await step(97, "Balancing daylight");
  lighting(phase);
  return renderer;
}
export function lighting(value) {
  phase = value;
  indirectMood(value);
  if (!sun) return;
  const settings = {
    Daylight: ["#e8e6df", "#ffedcf", 3.1, 0.82, 0.4, -16, 58, -11],
    "Golden hour": ["#e6c7a9", "#ffb16d", 3.65, 0.76, 0.29, -30, 15, -12],
    Night: ["#30394a", "#a7bded", 0.52, 0.3, 0.13, 12, 38, -12],
  }[phase];
  const [bg, col, power, ambient, refl, x, y, z] = settings;
  scene.background = walking ? panorama : new T.Color(bg);
  scene.backgroundBlurriness = walking ? 0.035 : 0;
  scene.backgroundIntensity =
    phase === "Night" ? 0.032 : phase === "Golden hour" ? 0.37 : 0.78;
  scene.backgroundRotation.y = 1.35;
  ground.visible = !walking;
  renderer.toneMappingExposure =
    phase === "Night" ? 0.82 : phase === "Golden hour" ? 0.9 : 0.94;
  sky.color.set(
    phase === "Night"
      ? "#b8c5de"
      : phase === "Golden hour"
        ? "#ffcdac"
        : "#f1f5ff",
  );
  sky.groundColor.set(
    phase === "Night"
      ? "#775d49"
      : phase === "Golden hour"
        ? "#b6825e"
        : "#c6b197",
  );
  ground.material.color.set(bg);
  sun.color.set(col);
  sun.intensity = power;
  sun.position.set(x, y, z);
  sky.intensity = ambient;
  fill.intensity = phase === "Night" ? 0.32 : 0.45;
  scene.environmentIntensity = refl;
  renderer.shadowMap.needsUpdate = true;
  updateLights();
}
// Proximity lighting. Each room has a steady on/off state with hysteresis (it turns on within
// 2 ft of the room and only lets go beyond 5 ft) and a smooth level, so doorways never flicker.
// The four real point lights are held by lamps until those lamps leave the nearest set, then they
// fade out before changing owner, so lights never pop between lamps.
const NEAR_IN = 2 * S,
  NEAR_OUT = 5 * S;
const roomState = new Map(),
  slots = [];
let lastLightPos = null;
function edgeDistance(x, z, poly) {
  let best = Infinity;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [ax, az] = poly[j],
      [bx, bz] = poly[i],
      dx = bx - ax,
      dz = bz - az,
      t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    best = Math.min(best, Math.hypot(x - (ax + t * dx), z - (az + t * dz)));
  }
  return best;
}
const smooth = (t) => t * t * (3 - 2 * t);
export function updateLights(dt = 0) {
  if (!pool.length) return false;
  const px = camera.position.x * S,
    pz = camera.position.z * S;
  // A jump (choosing a room from the directory) settles at once instead of fading across the home.
  const snap = !walking || !lastLightPos || Math.hypot(px - lastLightPos[0], pz - lastLightPos[1]) > 8 * S;
  lastLightPos = walking ? [px, pz] : null;
  let busy = false;
  for (const r of rooms) {
    let st = roomState.get(r.id);
    if (!st) roomState.set(r.id, (st = { on: false, level: 0 }));
    const d = walking ? (inside(px, pz, r.poly) ? 0 : edgeDistance(px, pz, r.poly)) : Infinity;
    if (!st.on && d <= NEAR_IN) st.on = true;
    else if (st.on && d > NEAR_OUT) st.on = false;
    const target = st.on ? 1 : 0;
    if (snap || !walking) st.level = target;
    else if (st.level !== target) {
      // Fast to arrive, slow to leave.
      const step = dt * (target ? 4 : 1.1);
      st.level = target ? Math.min(1, st.level + step) : Math.max(0, st.level - step);
      if (st.level !== target) busy = true;
    }
  }
  const roomOf = (l) => {
    if (l.room === undefined) {
      l.room = rooms.find((r) => inside(l.pos.x * S, l.pos.z * S, r.poly))?.id ?? null;
    }
    return l.room;
  };
  const held = new Set(slots.map((s) => s.lamp).filter(Boolean));
  const want = walking
    ? lamps
        .filter((l) => (roomState.get(roomOf(l))?.level || 0) > 0.01)
        .map((l) => ({
          l,
          score: l.pos.distanceTo(camera.position) * (held.has(l) ? 0.5 : 1),
        }))
        .sort((a, b) => a.score - b.score)
        .slice(0, pool.length)
        .map((e) => e.l)
    : [];
  const wanted = new Set(want);
  pool.forEach((p, i) => {
    const s = (slots[i] ||= { lamp: null, level: 0, age: 0 });
    s.age += dt;
    // A lamp keeps its light for at least a moment, so walking never makes lights trade places.
    const roomGone = s.lamp && !((roomState.get(roomOf(s.lamp))?.level || 0) > 0.01);
    if (s.lamp && !wanted.has(s.lamp) && (roomGone || s.age > 2)) {
      // Fade the old lamp out before this light moves on.
      s.level = snap ? 0 : Math.max(0, s.level - dt * 3.5);
      if (s.level > 0) busy = true;
      else s.lamp = null;
    } else if (s.lamp) {
      s.level = snap ? 1 : Math.min(1, s.level + dt * 4);
      if (s.level < 1) busy = true;
    }
    if (!s.lamp) {
      const next = want.find((l) => !slots.some((o) => o.lamp === l));
      if (next) {
        s.lamp = next;
        s.age = 0;
        s.level = snap ? 1 : 0;
        busy = true;
      }
    }
    const l = s.lamp;
    if (!l) {
      p.intensity = 0;
      return;
    }
    const roomLevel = roomState.get(roomOf(l))?.level ?? 1;
    p.color.set(l.color || 0xffdfb8);
    p.position.copy(l.pos);
    p.intensity =
      (phase === "Night" ? 24 : phase === "Golden hour" ? 14 : 5) *
      Math.min(1.7, Math.max(0.38, (l.intensity || 14) / 14)) *
      smooth(s.level) *
      smooth(roomLevel);
  });
  return busy;
}
// Debug read-out of the real point lights, used by the dev-only test hooks.
export function lightLevels() {
  return pool.map((p) => Math.round(p.intensity * 100) / 100);
}
export function mode(walk) {
  walking = walk;
  tall.visible = overhead.visible = walk;
  lighting(phase);
}
let qualityName = "Balanced",
  dynamic = 1,
  composer = null,
  bloom = null;
function pixelRatio() {
  const cap = { Performance: 0.9, Balanced: 1.35, Ultra: 2 }[qualityName];
  return Math.max(0.6, Math.min(devicePixelRatio, cap) * dynamic);
}
export function quality(name) {
  if (!renderer) return;
  qualityName = name;
  renderer.setPixelRatio(pixelRatio());
  let n = { Performance: 1024, Balanced: 2048, Ultra: 4096 }[name];
  sun.shadow.mapSize.set(n, n);
  if (sun.shadow.map) {
    sun.shadow.map.dispose();
    sun.shadow.map = null;
  }
  renderer.shadowMap.needsUpdate = true;
  if (composer) {
    composer.dispose();
    composer = null;
  }
}
// Adaptive resolution: if moving frames run slow the pixel ratio steps down, and it recovers
// when frames are comfortably fast again. Returns true when the ratio changed.
export function adapt(ms) {
  const before = dynamic;
  if (ms > 30) dynamic = Math.max(0.62, dynamic - 0.08);
  else if (ms < 17 && dynamic < 1) dynamic = Math.min(1, dynamic + 0.04);
  if (dynamic === before) return false;
  renderer.setPixelRatio(pixelRatio());
  composer?.setPixelRatio(pixelRatio());
  return true;
}
// A finishing pass for stills: soft bloom on LEDs, neon, glass pendants and the sky, with
// multisampling and the same tone mapping. Moving frames skip it to stay light.
function finishing(w, h) {
  if (!composer) {
    const target = new T.WebGLRenderTarget(w, h, { type: T.HalfFloatType, samples: 4 });
    composer = new EffectComposer(renderer, target);
    composer.addPass(new RenderPass(scene, camera));
    bloom = new UnrealBloomPass(new T.Vector2(w, h), 0.3, 0.55, 1.2);
    composer.addPass(bloom);
    composer.addPass(new OutputPass());
  }
  composer.setPixelRatio(renderer.getPixelRatio());
  composer.setSize(w, h);
  bloom.strength = phase === "Night" ? 0.4 : phase === "Golden hour" ? 0.3 : 0.2;
  composer.render();
}
export function draw(w, h, still = false) {
  if (
    renderer.domElement.width !== Math.floor(w * renderer.getPixelRatio()) ||
    renderer.domElement.height !== Math.floor(h * renderer.getPixelRatio())
  )
    renderer.setSize(w, h, false);
  if (still && qualityName !== "Performance" && walking) finishing(w, h);
  else renderer.render(scene, camera);
}
export function inside(x, z, poly) {
  let b = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    let [u, v] = poly[i],
      [a, c] = poly[j];
    if (v > z !== c > z && x < ((a - u) * (z - v)) / (c - v) + u) b = !b;
  }
  return b;
}
export function canStand(x, z) {
  if (!rooms.some((r) => inside(x, z, r.poly))) return false;
  const rad = 13;
  if (
    obstacles.some(
      ([a, b, c, d]) =>
        x > a - rad && x < c + rad && z > b - rad && z < d + rad,
    )
  )
    return false;
  for (let [a, b, c, d, type] of walls) {
    if (type === "door") continue;
    if (type === "slider") {
      c = a + (c - a) * 0.48;
      d = b + (d - b) * 0.48;
    }
    let dx = c - a,
      dz = d - b,
      t = Math.max(
        0,
        Math.min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz || 1)),
      );
    if (Math.hypot(x - a - t * dx, z - b - t * dz) < rad + 2) return false;
  }
  return true;
}
