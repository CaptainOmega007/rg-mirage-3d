import * as T from "three";
import { bakeDaylight } from "./daylight.js";
import { collectMirrors, selectMirror } from "./reflections.js";
import { salonFloor, lanternWash } from "./details.js";
import { marbleFloor, parquetFloor } from "./floors.js";
import { installRuns, receiveIndirect, indirectMood, dimFixturesField } from "./indirect.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { HDRLoader } from "three/addons/loaders/HDRLoader.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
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
let panorama, livingDeck;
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
  const artwork =
    "a b eagle clock racer moon herons horses cranes lilies wave paris coast peacock ivory racing koi venice tiger".split(
      " ",
    );
  const normalKeys = ["linen", "plank"];
  const total = Object.keys(urls).length + normalKeys.length + artwork.length + 1;
  let count = 0;
  const done = () =>
    progress(
      2 + Math.round((++count / total) * 16),
      "Loading local material library · " + count + " / " + total,
    );
  await Promise.all([
    ...Object.entries(urls).map(async ([name, id]) => {
      const t = await loader.loadAsync(base + id + "-Diffuse.jpg");
      t.colorSpace = T.SRGBColorSpace;
      t.wrapS = t.wrapT = T.RepeatWrapping;
      t.anisotropy = 16;
      photos[name] = t;
      done();
    }),
    ...normalKeys.map(async (name) => {
      const t = await loader.loadAsync(base + urls[name] + "-nor_gl.jpg");
      t.wrapS = t.wrapT = T.RepeatWrapping;
      t.anisotropy = 16;
      normals[name] = t;
      done();
    }),
    ...artwork.map(async (k) => {
      const t = await loader.loadAsync(base + "poster-" + k + ".jpg");
      t.colorSpace = T.SRGBColorSpace;
      t.anisotropy = 16;
      posterPhotos[k] = t;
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
        edge = Math.pow(((x - 47.5) / 47.5) ** 6 + ((y - 47.5) / 47.5) ** 6, 1 / 6);
      image.data[i] = 57;
      image.data[i + 1] = 43;
      image.data[i + 2] = 33;
      image.data[i + 3] = Math.round(89 * (1 - T.MathUtils.smoothstep(edge, 0.42, 1)));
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
  const rnd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  for (let z = 0; z < 256; z++)
    for (let x = 0; x < 256; x++) {
      let v = 245 - rnd() * 6;
      if (["oak", "walnut", "plank"].includes(finish)) {
        const a = x + 2 * Math.sin(z * 0.025 + x * 0.08) + Math.sin(z * 0.063);
        v =
          233 + 8 * Math.sin(a * 1.3) + 6 * Math.sin(a * 0.24) + 5 * Math.sin(a * 2.8) + rnd() * 5;
        if (finish === "plank" && (x % 32 === 0 || (z + (Math.floor(x / 32) % 3) * 37) % 128 === 0))
          v -= 34;
      }
      if (finish === "linen")
        v = 233 + 9 * Math.cos(x * Math.PI) + 7 * Math.cos(z * Math.PI) + rnd() * 6;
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
  tex.anisotropy = 16;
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
  if (["oak", "walnut", "stone", "tile", "deck", "plank", "linen"].includes(finish)) {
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
    m.opacity = 0.115;
    m.depthWrite = false;
    m.roughness = 0.085;
    m.envMapIntensity = 1.7;
    m.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <opaque_fragment>",
        `
        float facing = abs(dot(normal, normalize(vViewPosition)));
        diffuseColor.a += 0.49 * pow(1.0-clamp(facing,0.,1.), 4.);
        #include <opaque_fragment>`,
      );
    };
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
      cached(["r", w, h, d, rad].join(","), () => new RoundedBoxGeometry(w, h, d, 2, rad)),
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
      ? cached("sphereLow", () => new T.SphereGeometry(0.5, 20, 12))
      : cached("sphere", () => new T.SphereGeometry(0.5, 28, 18)),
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
    cached("c" + rt + "," + rb, () => new T.CylinderGeometry(rt, rb, 1, 32)),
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
  const a = cyl((x1 + x2) / 2, (z1 + z2) / 2, (y1 + y2) / 2 - v.length() / 2, r, r, v.length(), m);
  a.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), v.normalize());
  return a;
}
function obstacle(x, z, w, d) {
  obstacles.push([x - (w * S) / 2, z - (d * S) / 2, x + (w * S) / 2, z + (d * S) / 2]);
}
function light(x, z, y, intensity, color, direct = false, switched = false) {
  lamps.push({ pos: new T.Vector3(x / S, y, z / S), intensity, color, direct, switched });
}
const posterPhotos = {};
const landing = new T.Group();
function api() {
  return {
    THREE: T,
    landing,
    group,
    box,
    ell,
    cyl,
    beam,
    mat,
    light,
    rooms,
    obstacle,
    posters: posterPhotos,
  };
}
function polygon(poly, y, m, flip = false) {
  const sh = new T.Shape();
  poly.forEach(([x, z], i) => (i ? sh.lineTo(x / S, -z / S) : sh.moveTo(x / S, -z / S)));
  sh.closePath();
  const geo = new T.ShapeGeometry(sh);
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 5, uv.getY(i) / 5);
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
    bumpScale: wood ? 0.022 : 0.035,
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
  outer.forEach(([x, z], i) => (i ? sh.lineTo(x / S, -z / S) : sh.moveTo(x / S, -z / S)));
  sh.closePath();
  const hole = new T.Path();
  inner.forEach(([x, z], i) => (i ? hole.lineTo(x / S, -z / S) : hole.moveTo(x / S, -z / S)));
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
    const kind =
      r.id === "study"
        ? "crema"
        : r.id === "master" || r.id === "guest"
          ? "walnut"
          : r.id === "sage"
            ? "oak"
            : ["masterBath", "guestBath", "powder", "commonBath"].includes(r.id)
              ? "green"
              : "ivory";
    let finish = r.outdoor ? f : floorMat(kind);
    if (["living", "livingBal", "sageBal", "masterBal", "guestBal"].includes(r.id))
      finish = salonFloor(finish, r.outdoor, mat("#ac815c", "plank"));
    if (r.id === "livingBal") {
      livingDeck = finish;
      lanternWash(livingDeck, r.poly);
    }
    if (r.id === "masterBath") finish = floorMat("crema");
    if (r.id === "living") {
      finish = finish.clone();
      finish.userData.livingStone = true;
    }
    polygon(r.poly, 0.012, finish);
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
      box(
        (p[0] + q[0]) / 2,
        (p[1] + q[1]) / 2,
        SOFFIT,
        l,
        SLAB - SOFFIT,
        0.04,
        fascia,
        -Math.atan2(dz, dx),
      );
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
        box(x + (u - x) * t, z + (v - z) * t, base, 0.095, 8.05 - base, 0.14, bronze, rot);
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
  // The oak entry door is built closed in furniture.js.
  group = shell;
  for (const [x, z, u, v] of shafts)
    box((x + u) / 2, (z + v) / 2, -0.08, (u - x) / S, 0.11, (v - z) / S, mat("#a69883", "stone"));
}
const optionalMeshes = [];
function batch(g) {
  g.updateMatrixWorld(true);
  const table = new Map();
  g.traverse((obj) => {
    if (!obj.isMesh) return;
    const ms = Array.isArray(obj.material) ? obj.material : [obj.material];
    const raw = obj.geometry.index ? obj.geometry.toNonIndexed() : obj.geometry.clone();
    raw.applyMatrix4(obj.matrixWorld);
    for (const key of Object.keys(raw.attributes))
      if (!["position", "normal", "uv"].includes(key)) raw.deleteAttribute(key);
    if (!raw.attributes.normal) raw.computeVertexNormals();
    if (!raw.attributes.uv)
      raw.setAttribute(
        "uv",
        new T.BufferAttribute(new Float32Array(raw.attributes.position.count * 2), 2),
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
    if (m.userData.extraDetail) optionalMeshes.push(a);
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
  overhead.traverse(({ material }) => {
    if (material?.emissive?.getHex() && !fixtureMaterials.has(material))
      fixtureMaterials.set(material, material.emissiveIntensity);
  });
  dimFixtures(fixtureLevel);
  await step(74, "Preparing surfaces");
  group = tall;
  installRuns({ ...api(), lamps, inside });
  bakeDaylight();
  collectMirrors(shell, scene, renderer.extensions.has("EXT_color_buffer_float"));
  batch(shell);
  batch(landing);
  landing.visible = false;
  scene.add(landing);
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
  sun.shadow.radius = 2.4;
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
  for (let i = 0; i < MAX_LIGHTS; i++) {
    const p = new T.PointLight(0xffdfbe, 0, 26, 1.7);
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
  if (livingDeck)
    livingDeck.emissiveIntensity = value === "Night" ? 0.83 : value === "Golden hour" ? 0.32 : 0.06;
  if (!sun) return;
  const settings = {
    Daylight: ["#e8e6df", "#ffedcf", 3.1, 0.82, 0.4, -16, 58, -11],
    "Golden hour": ["#e6c7a9", "#ffb16d", 3.65, 0.76, 0.29, -30, 15, -12],
    Night: ["#30394a", "#a7bded", 0.52, 0.3, 0.13, 12, 38, -12],
  }[phase];
  const [bg, col, power, ambient, refl, x, y, z] = settings;
  scene.background = walking ? panorama : new T.Color(bg);
  scene.backgroundBlurriness = walking ? 0.035 : 0;
  scene.backgroundIntensity = phase === "Night" ? 0.032 : phase === "Golden hour" ? 0.37 : 0.78;
  scene.backgroundRotation.y = 1.35;
  ground.visible = !walking;
  renderer.toneMappingExposure = phase === "Night" ? 0.82 : phase === "Golden hour" ? 0.9 : 0.94;
  sky.color.set(phase === "Night" ? "#b8c5de" : phase === "Golden hour" ? "#ffcdac" : "#f1f5ff");
  sky.groundColor.set(
    phase === "Night" ? "#775d49" : phase === "Golden hour" ? "#b6825e" : "#c6b197",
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
// Room lighting. A small, fixed set of real point lights is placed once at start-up: each belongs
// to one room and sits on one of that room's lamps for good. Nothing is ever reassigned or moved
// while you walk. A room's light switches on at full brightness the moment you step in (or reach
// its doorway) and stays exactly constant for as long as you are there. It only starts to dim
// once you are well clear of the room, and then fades out gently, so doorways never flicker.
const NEAR_IN = 1 * S,
  NEAR_OUT = 7 * S,
  FADE_OUT = 0.25,
  MAX_LIGHTS = 8;
const AMBER = new T.Color(0xff8a2e);
const roomState = new Map(),
  fixedLights = [];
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
const fixtureMaterials = new Map();
let fixtureLevel = 1;
export function dimFixtures(amount) {
  fixtureLevel = T.MathUtils.clamp(amount, 0, 1);
  for (const [material, full] of fixtureMaterials) material.emissiveIntensity = full * fixtureLevel;
  dimFixturesField(fixtureLevel);
  if (pool.length) updateLights();
}
// Reserve one slot per principal fixture. Living and dining share a room polygon,
// but each has its own light. Secondary fixtures use the irradiance volume.
function placeLights() {
  const sources = lamps.filter((l) => l.direct);
  if (sources.length > pool.length) throw new Error("Too many principal fixtures");
  sources.forEach((lamp, i) => {
    const room = rooms.find((r) => inside(lamp.pos.x * S, lamp.pos.z * S, r.poly)).id;
    if (lamp.direct === "dining") pool[i].distance = 8;
    pool[i].position.copy(lamp.pos);
    // Every room light is a warm white (about 2700K). It leans further toward amber as it dims.
    const tint = new T.Color(lamp.color || 0xffdfb8).lerp(new T.Color(0xffc890), 0.45);
    pool[i].color.copy(tint);
    fixedLights.push({
      light: pool[i],
      room,
      tint,
      home: lamp.pos.clone(),
      scale: Math.min(1.7, Math.max(0.55, (lamp.intensity || 14) / 14)),
    });
  });
}
export function updateLights(dt = 0) {
  if (!pool.length) return false;
  if (!fixedLights.length) placeLights();
  const px = camera.position.x * S,
    pz = camera.position.z * S;
  // A jump (choosing a room from the directory) settles at once instead of fading across the home.
  const snap =
    !walking || !lastLightPos || Math.hypot(px - lastLightPos[0], pz - lastLightPos[1]) > 8 * S;
  lastLightPos = walking ? [px, pz] : null;
  let busy = false;
  for (const r of rooms) {
    let st = roomState.get(r.id);
    if (!st) roomState.set(r.id, (st = { on: false, level: 0 }));
    const d = walking ? (inside(px, pz, r.poly) ? 0 : edgeDistance(px, pz, r.poly)) : Infinity;
    if (d <= NEAR_IN) st.on = true;
    else if (st.on && d > NEAR_OUT) st.on = false;
    if (snap || st.on) st.level = st.on ? 1 : 0;
    else if (st.level > 0) {
      st.level = Math.max(0, st.level - dt * FADE_OUT);
      busy = true;
    }
  }
  const base = phase === "Night" ? 42 : phase === "Golden hour" ? 36 : 28;
  for (const f of fixedLights) {
    if (f.room === "foyer") {
      if (landing.visible) {
        f.light.position.set(3.1, 7.9, 39.95);
        f.light.intensity = 48;
        f.light.color.copy(f.tint);
        continue;
      }
      f.light.position.copy(f.home);
    }
    const lv = smooth(roomState.get(f.room)?.level || 0);
    f.light.intensity = base * f.scale * lv * fixtureLevel;
    // The dimmer the light, the warmer and deeper its colour: full level is the warm white, the tail
    // of a fade slides to amber instead of going grey.
    f.light.color.copy(f.tint).lerp(AMBER, (1 - lv) * 0.85);
  }
  return busy;
}
// Debug read-out of the real point lights, used by the dev-only test hooks.
export function lightLevels() {
  return pool.map((p) => Math.round(p.intensity * 100) / 100);
}
export function mode(walk, outside = false) {
  landing.visible = outside;
  walking = walk;
  shell.visible = !outside;
  tall.visible = overhead.visible = walk && !outside;
  lighting(phase);
}
const coarsePointer = globalThis.matchMedia?.("(pointer: coarse)");
let qualityName = "Balanced",
  dynamic = 1;
function pixelRatio() {
  const touch = coarsePointer?.matches;
  const cap = { Performance: 1, Balanced: touch ? 1.75 : 2, Ultra: 3 }[qualityName];
  return Math.max(0.6, Math.min(devicePixelRatio, cap) * dynamic);
}
export function quality(name) {
  if (!renderer) return;
  qualityName = name;
  for (const mesh of optionalMeshes) mesh.visible = name !== "Performance";
  renderer.setPixelRatio(pixelRatio());
  let n = { Performance: 1024, Balanced: 2048, Ultra: 4096 }[name];
  sun.shadow.mapSize.set(n, n);
  if (sun.shadow.map) {
    sun.shadow.map.dispose();
    sun.shadow.map = null;
  }
  renderer.shadowMap.needsUpdate = true;
}
// Adaptive resolution: if frames run slow the pixel ratio steps down, and it only recovers when
// frames are comfortably fast, so it never hunts back and forth. Returns true when it changed.
export function adapt(ms) {
  const before = dynamic;
  if (ms > 30) dynamic = Math.max(0.62, dynamic - 0.08);
  else if (ms < 12 && dynamic < 1) dynamic = Math.min(1, dynamic + 0.04);
  if (dynamic === before) return false;
  renderer.setPixelRatio(pixelRatio());
  return true;
}
// One render path for every frame, moving or still, so brightness and glow never change when you
// stop or start walking.
export function draw(w, h, exporting = false) {
  if (
    renderer.domElement.width !== Math.floor(w * renderer.getPixelRatio()) ||
    renderer.domElement.height !== Math.floor(h * renderer.getPixelRatio())
  )
    renderer.setSize(w, h, false);
  const mobile = coarsePointer?.matches;
  selectMirror(
    camera,
    walking && !landing.visible && qualityName !== "Performance",
    exporting ? 2048 : qualityName === "Ultra" ? 1536 : mobile ? 896 : 1024,
  );
  renderer.render(scene, camera);
}
// Render a fresh full-resolution PNG without changing the interactive quality tier.
export function capture4K() {
  const size = renderer.getSize(new T.Vector2()),
    ratio = renderer.getPixelRatio();
  const scale = 3840 / Math.max(size.x, size.y);
  const w = Math.round(size.x * scale),
    h = Math.round(size.y * scale);
  const gl = renderer.getContext();
  if (gl.getParameter(gl.MAX_RENDERBUFFER_SIZE) < 3840) return null;
  try {
    renderer.setDrawingBufferSize(w, h, 1);
    if (gl.drawingBufferWidth !== w || gl.drawingBufferHeight !== h) return null;
    draw(w, h, true);
    const data = renderer.domElement.toDataURL("image/png");
    return data === "data:," ? null : data;
  } finally {
    renderer.setDrawingBufferSize(size.x, size.y, ratio);
  }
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
  if (obstacles.some(([a, b, c, d]) => x > a - rad && x < c + rad && z > b - rad && z < d + rad))
    return false;
  for (let [a, b, c, d, type] of walls) {
    if (type === "door") continue;
    if (type === "slider") {
      c = a + (c - a) * 0.48;
      d = b + (d - b) * 0.48;
    }
    let dx = c - a,
      dz = d - b,
      t = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz || 1)));
    if (Math.hypot(x - a - t * dx, z - b - t * dz) < rad + 2) return false;
  }
  return true;
}
