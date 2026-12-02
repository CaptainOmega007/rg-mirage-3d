// Procedural floor finishes: book-matched marble with dark cabochon inserts, brass-grouted
// green marble, and a basket-weave parquet. Everything is painted at start-up, so nothing is
// downloaded. Each texture is a seamless period whose size in feet is returned for UV scaling.
const lerp = (a, b, t) => a + (b - a) * t;
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));

function makeRandom(seed) {
  let s = seed >>> 0;
  return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;
}
// Small value-noise toolkit (periodic lattice, smooth interpolation).
function noiseField(seed) {
  const rnd = makeRandom(seed),
    N = 64,
    g = new Float32Array(N * N);
  for (let i = 0; i < g.length; i++) g[i] = rnd();
  const at = (x, y) => g[(y & (N - 1)) * N + (x & (N - 1))];
  const smooth = (t) => t * t * (3 - 2 * t);
  const n = (x, y) => {
    const xi = Math.floor(x),
      yi = Math.floor(y),
      u = smooth(x - xi),
      v = smooth(y - yi);
    return lerp(lerp(at(xi, yi), at(xi + 1, yi), u), lerp(at(xi, yi + 1), at(xi + 1, yi + 1), u), v);
  };
  return (x, y, oct = 4) => {
    let a = 0,
      amp = 0.5,
      f = 1;
    for (let i = 0; i < oct; i++) {
      a += amp * n(x * f, y * f);
      amp *= 0.5;
      f *= 2.03;
    }
    return a;
  };
}

// One marble slab: pale body, soft clouding and two sets of warped veins.
function slab(size, seed, pal) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const ctx = c.getContext("2d"),
    img = ctx.createImageData(size, size),
    fbm = noiseField(seed),
    base = hex(pal.base),
    v1 = hex(pal.vein),
    v2 = hex(pal.fine),
    tint = hex(pal.cloud);
  const rnd = makeRandom(seed * 7 + 3);
  const ang = rnd() * Math.PI,
    ca = Math.cos(ang),
    sa = Math.sin(ang),
    f1 = 2.2 + rnd() * 1.2,
    f2 = 5 + rnd() * 2;
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const nx = x / size,
        ny = y / size,
        warp = fbm(nx * 2.2 + 5, ny * 2.2 + 9, 5),
        w2 = fbm(nx * 5 + 31, ny * 5 + 2, 4);
      const d = (nx * ca + ny * sa) * f1 + warp * 3.1;
      const e = (nx * -sa + ny * ca) * f2 + w2 * 2.4;
      const a = Math.pow(1 - Math.abs(Math.sin(d * Math.PI)), pal.sharp);
      const b = Math.pow(1 - Math.abs(Math.sin(e * Math.PI)), 26) * 0.55;
      const cloud = fbm(nx * 3 + 70, ny * 3 + 12, 4);
      const k = (y * size + x) * 4;
      for (let ch = 0; ch < 3; ch++) {
        let v = lerp(base[ch], tint[ch], Math.min(1, Math.max(0, (cloud - 0.35) * 1.8)) * 0.55);
        v = lerp(v, v2[ch], b * 0.8);
        v = lerp(v, v1[ch], Math.min(1, a * pal.strength * (0.55 + warp)));
        img.data[k + ch] = v;
      }
      img.data[k + 3] = 255;
    }
  ctx.putImageData(img, 0, 0);
  return c;
}

const PAL = {
  ivory: { base: "#ede3d0", vein: "#9c8a6c", fine: "#cdbb98", cloud: "#d9c8a6", sharp: 14, strength: 0.95 },
  crema: { base: "#e4d3b3", vein: "#a8855a", fine: "#c9ae85", cloud: "#cfb48a", sharp: 12, strength: 0.9 },
  green: { base: "#2e4d42", vein: "#d3bc82", fine: "#7ea08f", cloud: "#1f382f", sharp: 16, strength: 0.9 },
};

// Four slabs mirrored around the grout lines, so veins run on across every joint.
function bookMatched(tileFt, pal, seed, px) {
  const t = Math.round(tileFt * px),
    S = t * 2,
    c = document.createElement("canvas");
  c.width = c.height = S;
  const ctx = c.getContext("2d"),
    a = slab(t, seed, pal),
    b = slab(t, seed + 17, pal);
  const put = (img, x, y, fx, fy) => {
    ctx.save();
    ctx.translate(x + (fx < 0 ? t : 0), y + (fy < 0 ? t : 0));
    ctx.scale(fx, fy);
    ctx.drawImage(img, 0, 0);
    ctx.restore();
  };
  put(a, 0, 0, 1, 1);
  put(a, t, 0, -1, 1);
  put(a, 0, t, 1, -1);
  put(a, t, t, -1, -1);
  // Alternate tiles pick up the second slab at lower weight for natural variation.
  ctx.globalAlpha = 0.5;
  put(b, t, 0, 1, 1);
  put(b, 0, t, 1, 1);
  ctx.globalAlpha = 1;
  return { c, ctx, S, t };
}
const wrap = (ctx, S, fn) => {
  for (const ox of [0, S]) for (const oy of [0, S]) fn(ox, oy);
};

export function marbleFloor(THREE, kind) {
  const cfg = {
    ivory: { pal: PAL.ivory, tile: 3, seed: 11, grout: "#b9a98c", insert: true },
    crema: { pal: PAL.crema, tile: 3, seed: 23, grout: "#a89272", insert: true },
    green: { pal: PAL.green, tile: 2, seed: 41, grout: "#d4b45e", insert: false },
  }[kind];
  const px = kind === "green" ? 220 : 200;
  const { c, ctx, S, t } = bookMatched(cfg.tile, cfg.pal, cfg.seed, px);
  const bump = document.createElement("canvas");
  bump.width = bump.height = S;
  const bx = bump.getContext("2d");
  bx.fillStyle = "#fff";
  bx.fillRect(0, 0, S, S);
  const gw = kind === "green" ? 5 : 4;
  for (const ctxx of [ctx, bx]) {
    ctxx.fillStyle = ctxx === ctx ? cfg.grout : "#555";
    for (let i = 0; i <= 2; i++) {
      const p = i * t;
      ctxx.fillRect(p - gw / 2, 0, gw, S);
      ctxx.fillRect(0, p - gw / 2, S, gw);
    }
  }
  // Dark cabochon diamonds with a brass outline at every four-corner joint.
  if (cfg.insert) {
    const r = t * 0.115;
    const dia = (x, y, k, fill, stroke) => {
      ctx.beginPath();
      ctx.moveTo(x, y - r * k);
      ctx.lineTo(x + r * k, y);
      ctx.lineTo(x, y + r * k);
      ctx.lineTo(x - r * k, y);
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
      if (stroke) {
        ctx.lineWidth = 2.6;
        ctx.strokeStyle = stroke;
        ctx.stroke();
      }
    };
    wrap(ctx, S, (ox, oy) => {
      for (const [x, y] of [[ox, oy], [ox + t, oy], [ox, oy + t], [ox + t, oy + t]]) {
        dia(x, y, 1.18, "#d6b05c");
        dia(x, y, 1.0, "#241e1b");
        dia(x, y, 0.55, "#3a2f27", "#d6b05c");
      }
    });
  } else {
    // Brass studs where the green tiles meet.
    ctx.fillStyle = "#d4b45e";
    for (const x of [0, t, S]) for (const y of [0, t, S]) ctx.fillRect(x - 4, y - 4, 8, 8);
  }
  const map = new THREE.CanvasTexture(c);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const bumpMap = new THREE.CanvasTexture(bump);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.anisotropy = 4;
  return { map, bumpMap, period: cfg.tile * 2 };
}

// Basket-weave parquet: 1.5 ft squares of three planks, turned a quarter each time.
export function parquetFloor(THREE, kind) {
  const pal = {
    walnut: ["#6d4a32", "#5c3d28", "#7a553a", "#654330"],
    oak: ["#a98458", "#9b7650", "#b48e62", "#a07d55"],
  }[kind];
  const rnd = makeRandom(kind === "oak" ? 5 : 9),
    ft = 220,
    sq = Math.round(1.5 * ft),
    pw = sq / 3,
    S = sq * 4;
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#1c120b";
  ctx.fillRect(0, 0, S, S);
  const plank = (x, y, w, h, horizontal) => {
    const col = pal[Math.floor(rnd() * pal.length)];
    ctx.fillStyle = col;
    ctx.fillRect(x + 1.5, y + 1.5, w - 3, h - 3);
    // Grain runs along the length of each plank.
    const [r, g, b] = hex(col);
    ctx.save();
    ctx.beginPath();
    ctx.rect(x + 1.5, y + 1.5, w - 3, h - 3);
    ctx.clip();
    const off = rnd() * 40;
    for (let i = 0; i < 26; i++) {
      const k = rnd(),
        shade = k > 0.5 ? 255 : 0,
        pos = (horizontal ? h : w) * rnd();
      ctx.strokeStyle = "rgba(" + (k > 0.5 ? "255,236,205" : "30,16,8") + "," + (0.05 + rnd() * 0.12) + ")";
      ctx.lineWidth = 0.6 + rnd() * 1.6;
      ctx.beginPath();
      const len = horizontal ? w : h;
      for (let s = 0; s <= len; s += 12) {
        const wob = Math.sin((s + off) * 0.03 + i) * 2.4;
        if (horizontal) ctx[s ? "lineTo" : "moveTo"](x + s, y + pos + wob);
        else ctx[s ? "lineTo" : "moveTo"](x + pos + wob, y + s);
      }
      ctx.stroke();
      void shade;
    }
    ctx.fillStyle = "rgba(" + r + "," + g + "," + b + ",0.0)";
    ctx.restore();
    // A soft bevel on the lit edge keeps each board distinct.
    ctx.fillStyle = "rgba(255,230,190,0.10)";
    ctx.fillRect(x + 1.5, y + 1.5, horizontal ? w - 3 : 2, horizontal ? 2 : h - 3);
  };
  for (let j = 0; j < 4; j++)
    for (let i = 0; i < 4; i++) {
      const horizontal = (i + j) % 2 === 0;
      for (let k = 0; k < 3; k++) {
        if (horizontal) plank(i * sq, j * sq + k * pw, sq, pw, true);
        else plank(i * sq + k * pw, j * sq, pw, sq, false);
      }
    }
  const map = new THREE.CanvasTexture(c);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  return { map, bumpMap: null, period: 6 };
}
