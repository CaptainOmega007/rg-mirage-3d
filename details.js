import * as T from "three";

// Use the existing five-foot floor UVs. Keep shared marble and deck finishes
// untouched in the other rooms.
export function salonFloor(base, outdoor, plank) {
  const m = base.clone();
  if (outdoor) {
    m.color.set("#ac815c");
    m.map = plank.map;
    m.normalMap = plank.normalMap;
    m.normalScale.setScalar(0.48);
    m.bumpMap = null;
    m.roughness = 0.56;
  } else {
    const image = base.map?.image;
    const bump = base.bumpMap?.image;
    const source = bump?.getContext?.("2d");
    if (
      !source ||
      !image?.width ||
      !image.height ||
      bump.width !== image.width ||
      bump.height !== image.height
    )
      return base;
    const c = document.createElement("canvas");
    c.width = image.width;
    c.height = image.height;
    const ctx = c.getContext("2d");
    ctx.drawImage(base.map.image, 0, 0);
    const pixels = ctx.getImageData(0, 0, c.width, c.height);
    const joints = source.getImageData(0, 0, c.width, c.height);
    for (let i = 1; i < pixels.data.length; i += 4) {
      pixels.data[i] = joints.data[i] < 200 ? 235 : 65 + (255 - pixels.data[i]) * 0.85;
    }
    ctx.putImageData(pixels, 0, 0);
    m.roughnessMap = new T.CanvasTexture(c);
    m.roughnessMap.wrapS = m.roughnessMap.wrapT = T.RepeatWrapping;
    m.roughnessMap.repeat.copy(base.map.repeat);
    m.roughnessMap.anisotropy = base.map.anisotropy;
    m.roughness = 0.56;
    m.bumpScale = 0.018;
  }
  return m;
}

// Shared feathered contact texture, including on top of rugs.
export function contactPainter() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext("2d");
  const fade = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [r, alpha] of [
    [0, 0.39],
    [0.45, 0.26],
    [0.78, 0.11],
    [1, 0],
  ])
    fade.addColorStop(r, "rgba(255,255,255," + alpha + ")");
  ctx.fillStyle = fade;
  ctx.fillRect(0, 0, 128, 128);
  const shade = new T.MeshBasicMaterial({
    color: 0x28190f,
    transparent: true,
    depthWrite: false,
    map: new T.CanvasTexture(canvas),
  });
  return (frame, x, z, y, w, d) =>
    frame.mesh(new T.PlaneGeometry(w, d).rotateX(-Math.PI / 2), shade, x, z, y);
}

// Folded lanceolate leaves. Each blade arches out from a crown, with a
// raised midrib and a small twist toward the tip. Batched by finish.
export function borderPlanting(f, length, random) {
  const greens = [0x253e23, 0x506530, 0x768643, 0x344f2a].map(
    (color) => new T.MeshStandardMaterial({ color, side: T.DoubleSide, roughness: 0.49 }),
  );
  for (const m of greens) m.userData.extraDetail = true;
  for (let i = 0; i < 15; i++) {
    const x = (i / 14 - 0.5) * (length - 0.48);
    const height = 0.66 + random() * 0.88;
    for (let j = 0; j < 8; j++) {
      const a = j * 2.4 + random() * 0.5;
      const reach = 0.16 + (0.39 * j) / 7;
      const h = height * (1.08 - 0.048 * j) * (0.86 + random() * 0.28);
      const blade = new T.PlaneGeometry(1, 1, 2, 5);
      const pos = blade.attributes.position;
      for (let k = 0; k < pos.count; k++) {
        const t = 0.5 - pos.getY(k),
          s = pos.getX(k) * 2;
        const width = 0.108 * Math.sin(Math.PI * t) ** 0.7;
        const bend = reach * t ** 1.4;
        const turn = a + 0.24 * t;
        pos.setXYZ(
          k,
          bend * Math.cos(a) - s * width * Math.sin(turn),
          h * (1.5 * t - 0.5 * t * t) - reach * 0.68 * t ** 5 - Math.abs(s) * width * 0.38,
          bend * Math.sin(a) + s * width * Math.cos(turn),
        );
      }
      blade.computeVertexNormals();
      f.mesh(blade, greens[Math.floor(random() * greens.length)], x, 0, 0.8);
    }
  }
}

export function placeSettings(f, brass, linen, china) {
  const crystal = new T.MeshStandardMaterial({
    color: 0xe6f1ec,
    roughness: 0.08,
    transparent: true,
    opacity: 0.23,
    envMapIntensity: 2,
    depthWrite: false,
    side: T.DoubleSide,
  });
  brass = brass.clone();
  linen = linen.clone();
  china = china.clone();
  for (const m of [brass, linen, china, crystal]) m.userData.extraDetail = true;
  const bowl = new T.LatheGeometry(
    [
      [0, 0],
      [0.065, 0.016],
      [0.109, 0.08],
      [0.123, 0.16],
      [0.101, 0.31],
    ].map(([x, y]) => new T.Vector2(x, y)),
    24,
  );
  for (const u of [-1.82, 0, 1.82])
    for (const side of [-1, 1]) {
      const v = side * 0.88;
      f.mesh(new T.TorusGeometry(0.324, 0.007, 6, 40).rotateX(Math.PI / 2), brass, u, v, 2.72);
      f.b(u, v, 2.721, 0.205, 0.026, 0.47, linen, 0, 0.012);
      f.b(u, v, 2.747, 0.208, 0.006, 0.048, brass);
      const x = u - side * 0.39,
        z = side * 0.5;
      f.c(x, z, 2.676, 0.108, 0.108, 0.009, crystal);
      f.c(x, z, 2.685, 0.014, 0.012, 0.24, crystal);
      f.mesh(bowl, crystal, x, z, 2.925);
      f.mesh(new T.TorusGeometry(0.101, 0.004, 5, 24).rotateX(Math.PI / 2), china, x, z, 3.235);
    }
}

// Outdoor fixtures are excluded from the real-time light pool. Paint their
// falloff onto the deck in plan coordinates, modulated by its timber grain.
export const deckLanterns = [
  [250, 224],
  [250, 332],
];
export function lanternWash(deck, poly) {
  const [[left, top], , [right, bottom]] = poly;
  const width = right - left,
    depth = bottom - top;
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 384;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "black";
  ctx.fillRect(0, 0, 512, 384);
  ctx.scale(512 / width, 384 / depth);
  ctx.translate(-left, -top);
  for (const [x, z] of deckLanterns) {
    const wash = ctx.createRadialGradient(x, z, 0, x, z, 46);
    wash.addColorStop(0, "white");
    wash.addColorStop(0.35, "#888");
    wash.addColorStop(1, "black");
    ctx.fillStyle = wash;
    ctx.fillRect(x - 46, z - 46, 92, 92);
  }
  ctx.globalCompositeOperation = "multiply";
  for (let x = Math.floor(left / 120) * 120; x < right; x += 120)
    for (let z = Math.floor(top / 120) * 120; z < bottom; z += 120)
      ctx.drawImage(deck.map.image, x, z, 120, 120);
  const map = new T.CanvasTexture(canvas);
  map.repeat.set(120 / width, 120 / depth);
  map.offset.set(-left / width, bottom / depth);
  deck.emissiveMap = map;
  deck.emissive.set(0xffa348);
}
