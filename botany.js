import * as T from "three";

// Leaf coordinates run from the petiole (v=0) to the apex (v=1).
// Use the same venation for pigment and relief, independent of leaf size.
export function foliage({ surface, piping, makeSeeded, mat }) {
  const random = makeSeeded(12871);
  const tex = document.createElement("canvas");
  tex.width = 512;
  tex.height = 768;
  const ctx = tex.getContext("2d");
  const g = ctx.createLinearGradient(0, 0, 512, 0);
  for (const [p, c] of [
    [0, "#b6be73"],
    [0.06, "#749353"],
    [0.47, "#547136"],
    [0.52, "#6a8c47"],
    [0.95, "#8ba451"],
    [1, "#bbbe65"],
  ])
    g.addColorStop(p, c);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 768);
  const vein = (x, y, cx, cy, u, v, w, color) => {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(cx, cy, u, v);
    ctx.strokeStyle = color;
    ctx.lineWidth = w;
    ctx.stroke();
  };
  for (let side of [-1, 1])
    for (let i = 0; i < 17; i++) {
      const y = i * 51 + random() * 22;
      vein(256, y, 256 + side * 166, y - 50, 256 + side * 260, y - 146, 2.4, "#dce8a265");
      for (let k = 1; k < 12; k++) {
        const u = k / 12,
          x = 256 + side * 250 * u,
          h = y - 100 * u - 46 * u * u;
        vein(x, h, x + side * 5, h - 24, x + side * (random() * 32 - 5), h - 49, 1.1, "#dae79d39");
      }
    }
  vein(256, 768, 256, 432, 256, 0, 8, "#455629");
  vein(256, 768, 256, 432, 256, 0, 4, "#e5de98");
  for (let i = 0; i < 22000; i++) {
    ctx.fillStyle = i % 2 ? "#15280619" : "#ddeb9520";
    ctx.fillRect(random() * 512, random() * 768, 1 + random() * 3, random() * 4);
  }
  const map = new T.CanvasTexture(tex);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 16;
  const greens = [0x6a9980, 0x95b487, 0xc9ce91, 0x528877, 0x9eaf64].map(
    (color) =>
      new T.MeshStandardMaterial({
        color,
        map,
        bumpMap: map,
        bumpScale: 0.009,
        roughness: 0.42,
        side: T.DoubleSide,
        emissiveMap: map,
        emissive: 0x253015,
        emissiveIntensity: 0.29,
      }),
  );
  const bark = mat("#5f4831", "walnut"),
    stem = mat("#586336");
  function blade(f, [x, y, z], a, length, width, rise, curl, heart = false) {
    const twist = (random() - 0.5) * 0.85,
      lean = (random() - 0.5) * 0.14;
    surface(
      f,
      length > 0.42 ? 8 : 4,
      length > 0.42 ? 14 : 8,
      (u, t) => {
        const s = 2 * u - 1,
          sw = Math.sin(Math.PI * t);
        const w =
          width *
          s *
          sw ** (heart ? 0.55 : 0.83) *
          (1 + (heart ? 0.57 : 0.16) * (0.5 - t)) *
          (1 + 0.039 * Math.sin(t * 23 + s));
        const reach = length * (t + lean * sw) - (heart ? Math.abs(w) * 0.55 * (1 - t) : 0);
        const angle = a + twist * t;
        return [
          x + reach * Math.cos(a) - w * Math.sin(angle),
          y +
            length * (rise * t + curl * sw) +
            Math.abs(w) * 0.23 +
            w * (twist + 0.16 * Math.sin(7 * t)),
          z + reach * Math.sin(a) + w * Math.cos(angle),
        ];
      },
      greens[Math.floor(random() * greens.length)],
    );
  }
  function crown(f, u, v, y, scale = 1) {
    for (let i = 0; i < 15; i++) {
      const a = i * 2.4,
        radius = (0.026 + 0.093 * random()) * scale;
      const root = [
        u + radius * Math.cos(a),
        y + (0.055 + 0.19 * random()) * scale,
        v + radius * Math.sin(a),
      ];
      f.l(u, v, y, root[0], root[2], root[1], 0.006 * scale, stem);
      blade(
        f,
        root,
        a,
        (0.16 + 0.115 * random()) * scale,
        0.089 * scale,
        0.76 - i * 0.065,
        0.19,
        true,
      );
    }
  }
  function vine(f, u, v, y, x, z, lip, length) {
    const at = (t) => [x + 0.046 * Math.sin(7 * t), lip - t * length, z + 0.05 * Math.sin(4 * t)];
    const nodes = Array.from({ length: 13 }, (_, i) => at(i / 12));
    piping(f, [[u, y, v], [(x + u) / 2, y + 0.047, (z + v) / 2], ...nodes], 0.009, stem);
    const n = Math.ceil(length / 0.15);
    for (let i = 0; i < n; i++)
      blade(f, at(i / n), i % 2 ? 0.39 : 2.75, 0.146 + random() * 0.099, 0.091, -0.57, 0.11, true);
  }
  function sprigs(f, u, v, y, scale = 1) {
    for (let i = 0; i < 5; i++) {
      const a = i * 2.4 + 0.22,
        spread = i === 0 ? 0.11 : 0.38 + 0.21 * random(),
        height = 1.23 - i * 0.139;
      const at = (t) => [
        u + scale * spread * Math.cos(a) * t * t,
        y + scale * t * height,
        v + scale * 0.58 * spread * Math.sin(a) * t * t,
      ];
      piping(f, [at(0), at(0.32), at(0.68), at(1)], 0.009 * scale, bark);
      for (let k = 0; k < 9; k++)
        blade(
          f,
          at(0.25 + 0.092 * k),
          a + k * 2.4,
          (0.16 + random() * 0.134) * scale,
          0.053 * scale,
          0.2 + random() * 0.69,
          0.113,
        );
    }
  }
  function tree(f, u, v, y, scale) {
    const at = (t) => [
      u + 0.052 * scale * Math.sin(t * 7),
      y + t * scale * 2.18,
      v + 0.048 * scale * t,
    ];
    piping(f, [at(0), at(0.3), at(0.66), at(1)], 0.039 * scale, bark);
    for (let i = 0; i < 14; i++) {
      const a = 2.399 * i,
        t = 0.18 + i * 0.061;
      const [x, h, z] = at(t),
        r = (0.22 + random() * 0.21) * scale;
      const end = [x + r * Math.cos(a), h + (0.19 + random() * 0.126) * scale, z + r * Math.sin(a)];
      f.l(x, z, h, end[0], end[2], end[1], 0.014 * scale, stem);
      for (const k of [-1, 1])
        blade(
          f,
          end,
          a + k * 0.63,
          (0.403 + random() * 0.31) * scale,
          0.171 * scale,
          (t - 0.52) * 1.27,
          0.24,
        );
    }
  }
  function blossom(f, x, z, y, r) {
    for (let i = 0; i < 5; i++) {
      const a = (i * 2 * Math.PI) / 5;
      const petal = f.e(
        x + Math.cos(a) * r * 0.51,
        z + Math.sin(a) * r * 0.51,
        y,
        r * 0.95,
        r * 0.38,
        r * 0.78,
        mat("#fff1dc", "ceramic"),
        -a,
      );
      petal.rotateZ(0.39);
    }
    f.e(x, z, y + 0.121 * r, 0.5 * r, 0.55 * r, 0.5 * r, mat("#dfa959"));
  }
  return { greens, tree, vine, crown, sprigs, blossom };
}
