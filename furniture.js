import { deckLanterns, borderPlanting, contactPainter, placeSettings } from "./details.js";
import {
  wingEmblemTexture,
  moonTexture,
  glowTexture,
  motivationPoster,
  globeTexture,
} from "./comics.js";
// Interior furnishings. Plan positions follow the source drawing, at 24 px/foot.
// Local furniture frames use feet and a front-facing +z axis.
export function furnish({
  THREE,
  group,
  box,
  ell,
  cyl,
  beam,
  mat,
  obstacle,
  light,
  posters,
  landing,
}) {
  const ft = 24,
    pi = Math.PI;
  const makeSeeded = (seed) => {
    let t = seed >>> 0;
    return () => (t = (Math.imul(t, 1664525) + 1013904223) >>> 0) / 4294967296;
  };
  const oak = mat("#a47a4f", "oak"),
    walnut = mat("#4a2e20", "walnut"),
    ash = mat("#c29d6e", "oak");
  const ivory = mat("#e9dfcd", "linen"),
    cream = mat("#f4eddf", "linen"),
    taupe = mat("#8d7562", "linen");
  const sage = mat("#2f6652", "linen"),
    clay = mat("#a1503a", "ceramic"),
    slate = mat("#2b302d");
  const brass = mat("#d6b05c", "metal"),
    steel = mat("#959b96", "metal"),
    iron = mat("#393831", "metal");
  const lampBlack = mat("#121317", "metal");
  const tubeGlow = new THREE.MeshStandardMaterial({
    color: 0xfff2dc,
    emissive: 0xffc98a,
    emissiveIntensity: 1.9,
    roughness: 0.55,
  });
  const haloMat = new THREE.SpriteMaterial({
    map: glowTexture(THREE, "255,190,110"),
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const halo = (f, u, v, y, size) => {
    const sp = new THREE.Sprite(haloMat);
    const [px, pz] = f.p(u, v);
    sp.position.set(px / ft, y, pz / ft);
    sp.scale.set(size, size, 1);
    group.add(sp);
  };
  const china = mat("#f7f3e9", "ceramic"),
    stone = mat("#ded0b8", "stone"),
    darkStone = mat("#8c8173", "stone");
  const leaf = mat("#64794c"),
    leafLight = mat("#859063"),
    soil = mat("#584836");
  const glass = mat("#c6d5cd", "glass"),
    mirror = mat("#c5d1cd", "metal"),
    black = mat("#202424");
  const books = ["#c6ae8e", "#b2ad96", "#978778", "#d7cfbc", "#958f83"].map((c) => mat(c, "linen"));
  function frame(x, z, angle = 0) {
    const c = Math.cos(angle),
      s = Math.sin(angle);
    const pos = (u, v) => [x + ft * (u * c + v * s), z + ft * (-u * s + v * c)];
    return {
      p: pos,
      mesh(geometry, material, u = 0, v = 0, y = 0) {
        const obj = new THREE.Mesh(geometry, material),
          [px, pz] = pos(u, v);
        obj.position.set(px / ft, y, pz / ft);
        obj.rotation.y = angle;
        group.add(obj);
        return obj;
      },
      b(u, v, y, w, h, d, m, a = 0, r = 0) {
        return box(...pos(u, v), y, w, h, d, m, angle + a, r);
      },
      e(u, v, y, w, h, d, m, a = 0) {
        return ell(...pos(u, v), y, w, h, d, m, angle + a);
      },
      c(u, v, y, rt, rb, h, m) {
        return cyl(...pos(u, v), y, rt, rb, h, m);
      },
      l(u, v, y, U, V, Y, r, m) {
        return beam(...pos(u, v), y, ...pos(U, V), Y, r, m);
      },
      block(u, v, w, d) {
        const [px, pz] = pos(u, v);
        obstacle(px, pz, Math.abs(c) * w + Math.abs(s) * d, Math.abs(s) * w + Math.abs(c) * d);
      },
    };
  }
  const rounded = (f, u, v, y, w, h, d, m, r = 0.12) => f.b(u, v, y, w, h, d, m, 0, r);
  // Sampling in local feet keeps custom upholstery, bindings and cloth on the same scale.
  function surface(f, cols, rows, sample, material, reverse = false) {
    const pos = [],
      uv = [],
      indices = [];
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i <= cols; i++) {
        const u = i / cols,
          v = j / rows;
        pos.push(...sample(u, v));
        uv.push(u, v);
        if (i < cols && j < rows) {
          const a = j * (cols + 1) + i,
            b = a + 1,
            c = a + cols + 1,
            d = c + 1;
          indices.push(...(reverse ? [a, c, b, b, c, d] : [a, b, c, b, d, c]));
        }
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(indices);
    g.computeVertexNormals();
    return f.mesh(g, material);
  }
  function piping(f, points, radius, finish) {
    const path = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
    return f.mesh(
      new THREE.TubeGeometry(path, Math.max(12, points.length * 3), radius, 6, false),
      finish,
    );
  }
  function turned(f, u, v, y, profile, material, segments = 36) {
    return f.mesh(
      new THREE.LatheGeometry(
        profile.map(([r, h]) => new THREE.Vector2(r, h)),
        segments,
      ),
      material,
      u,
      v,
      y,
    );
  }
  const accentSeam = mat("#bcaa94", "linen");
  const shapeSign = (n, p) => Math.sign(n) * Math.pow(Math.abs(n), p);
  function wovenCover(f, width, depth, accent, variation) {
    const start = -depth / 2 + 1.24,
      end = depth / 2 + 0.12;
    function point(u, v) {
      const a = u * 2 - 1,
        across = Math.abs(a),
        drop = Math.max(0, (across - 0.84) / 0.16);
      const toe = Math.max(0, (v - 0.915) / 0.085);
      const z = start + (end - start) * v + 0.035 * Math.sin(3.8 * a + v * 7 + variation) * v;
      const x = a * (width / 2 + 0.1) + 0.025 * Math.sin(15 * v + variation) * drop;
      const fold = 0.026 * Math.sin(12 * a + v * 8 + variation) + 0.027 * Math.cos(17 * v - 6 * a);
      const quilt = 0.031 * Math.pow(Math.sin(u * pi * 7) * Math.sin(v * pi * 6), 2);
      return [
        x,
        1.76 + 0.048 * (1 - a * a) + fold + quilt - 0.6 * drop * drop - 0.47 * toe * toe,
        z,
      ];
    }
    surface(f, 36, 35, point, ivory, true);
    // A folded runner has a raised selvage and an irregular fall at either side.
    const runner = (u, v) => {
      const depthT = 0.57 + 0.29 * v + 0.026 * Math.sin(u * pi * 2 + variation);
      const p = point(u, depthT);
      p[1] +=
        0.08 + 0.035 * Math.sin(u * 29 + v * 1.5) + 0.048 * Math.exp(-Math.pow((v - 0.13) * 9, 2));
      return p;
    };
    surface(f, 40, 10, runner, accent, true);
    for (const t of [0.035, 0.965]) {
      const edge = [];
      for (let i = 0; i <= 24; i++) edge.push(runner(i / 24, t));
      piping(f, edge, 0.011, cream);
    }
    const folded = (u, v) => {
      const p = point(u, 0.13 * v);
      p[1] += 0.039 + 0.071 * Math.sin(v * pi);
      return p;
    };
    surface(f, 32, 6, folded, cream, true);
  }
  function pot(f, u, v, y, r, h, m) {
    f.c(u, v, y, r, r * 0.7, h, m);
    f.c(u, v, y + h - 0.025, r * 0.84, r * 0.84, 0.03, soil);
  }
  function plant(f, u, v, scale = 1, y = 0) {
    if (y === 0) f.block(u, v, 0.88 * scale, 0.88 * scale);
    pot(f, u, v, y, 0.47 * scale, 0.8 * scale, stone);
    const base = y + 0.73 * scale;
    for (let i = 0; i < 8; i++) {
      const a = i * 2.4,
        range = (0.32 + 0.055 * (i % 4)) * scale;
      const U = u + Math.cos(a) * range,
        V = v + Math.sin(a) * range,
        H = base + (1 + 0.13 * (i % 5)) * scale;
      f.l(u, v, base, U, V, H, 0.023 * scale, leaf);
      f.e(U, V, H, 0.36 * scale, 0.53 * scale, 0.17 * scale, i % 2 ? leaf : leafLight, a);
    }
  }
  function vase(f, u, v, y, rad = 0.23, h = 0.56, m = china) {
    const clayProfile = [
      [0.03, 0],
      [0.52, 0.015],
      [0.59, 0.08],
      [0.84, 0.15],
      [1, 0.37],
      [0.98, 0.52],
      [0.84, 0.65],
      [0.54, 0.78],
      [0.4, 0.88],
      [0.41, 0.97],
      [0.45, 0.99],
      [0.46, 1],
      [0.35, 1],
      [0.34, 0.95],
      [0.34, 0.85],
    ];
    turned(
      f,
      u,
      v,
      y,
      clayProfile.map(([r, z]) => [rad * r, h * z]),
      m,
    );
    f.c(u, v, y + h * 0.82, rad * 0.34, rad * 0.33, h * 0.015, slate);
  }
  function sprigs(f, u, v, y, scale = 1) {
    for (let stem = 0; stem < 3; stem++) {
      const reach = (stem - 1) * 0.58,
        dir = ((stem % 2) - 0.5) * 0.35;
      const base = [u, y, v],
        mid = [u + reach * 0.28 * scale, y + 0.44 * scale, v + dir * 0.4 * scale];
      const tip = [u + reach * scale, y + (1.0 + 0.11 * (stem % 2)) * scale, v + dir * scale];
      piping(f, [base, mid, tip], 0.014 * scale, walnut);
      for (let i = 2; i < 8; i++) {
        const t = i / 8,
          side = i % 2 ? 1 : -1;
        const x = u + reach * scale * t * t,
          z = v + dir * t * scale,
          h = y + (tip[1] - y) * t;
        const leafMesh = f.e(
          x + 0.08 * scale * side,
          z,
          h + 0.035 * scale,
          0.245 * scale,
          0.034 * scale,
          0.092 * scale,
          i % 3 ? leaf : leafLight,
          side * 0.36,
        );
        leafMesh.rotateZ(side * 0.49);
      }
    }
  }
  function bookStack(f, u, v, y) {
    f.b(u, v, y, 0.91, 0.075, 0.64, books[1], 0.07, 0.012);
    f.b(u + 0.03, v - 0.02, y + 0.08, 0.84, 0.07, 0.57, books[3], -0.09, 0.012);
  }
  const rugBand = mat("#27483d", "linen"),
    rugInk = mat("#6e5a3d", "linen");
  function rug(f, w, d, m) {
    rounded(f, 0, 0, 0.013, w, 0.035, d, m, 0.02);
    // Bordered field with a quiet central cartouche, finished with a brass hairline.
    f.b(0, 0, 0.047, w - 0.28, 0.014, d - 0.28, rugBand);
    f.b(0, 0, 0.061, w - 0.8, 0.012, d - 0.8, m);
    f.e(0, 0, 0.073, w * 0.5, 0.024, d * 0.46, rugInk);
    f.e(0, 0, 0.085, w * 0.42, 0.024, d * 0.38, m);
  }
  function art(f, u, v, y, w, h, style = 0) {
    f.b(u, v, y, w, 0.999 * h, 0.085, oak);
    f.b(u, v + 0.055, y + 0.055, w - 0.11, h - 0.11, 0.035, cream);
    f.e(u - w * 0.13, v + 0.085, y + h * 0.6, w * 0.48, h * 0.44, 0.022, style ? sage : taupe);
    f.e(u + w * 0.12, v + 0.105, y + h * 0.42, w * 0.36, h * 0.48, 0.02, style ? taupe : clay);
    f.b(u + w * 0.21, v + 0.12, y + h * 0.22, w * 0.04, h * 0.5, 0.012, iron, -0.05);
  }
  // Original pigment landscapes, drawn at runtime so the gallery has no external assets.
  function landscape(f, u, y, width, height, variant) {
    const canvas = document.createElement("canvas");
    canvas.width = 1536;
    canvas.height = 1024;
    const ctx = canvas.getContext("2d"),
      W = 768,
      H = 512;
    ctx.scale(2, 2);
    let seed = 2411 + variant * 257;
    const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    const tones = variant
      ? ["#e5d7bf", "#dbb890", "#b5977e", "#a98d76", "#767d69", "#596553"]
      : ["#dfd8c7", "#d9c2a2", "#bec0ab", "#9ca695", "#838b76", "#535e50"];
    ctx.fillStyle = tones[0];
    ctx.fillRect(0, 0, W, H);
    const sunX = W * (variant ? 0.32 : 0.71),
      sunY = H * 0.29;
    ctx.fillStyle = variant ? "#d1a382" : "#e6c895";
    ctx.beginPath();
    ctx.arc(sunX, sunY, variant ? 53 : 43, 0, 2 * pi);
    ctx.fill();
    for (let band = 1; band < tones.length; band++) {
      ctx.beginPath();
      ctx.moveTo(-5, H);
      for (let x = -5; x <= W + 5; x += 3) {
        const wave =
          Math.sin(x / (100 + band * 20) + band * 1.55 + variant) * (0.047 + band * 0.009);
        const ridge =
          H * (0.3 + band * 0.091 + wave + 0.028 * Math.cos(x / 54 + band)) + random() * 1.8;
        ctx.lineTo(x, ridge);
      }
      ctx.lineTo(W + 5, H);
      ctx.fillStyle = tones[band];
      ctx.fill();
    }
    for (let i = 0; i < 25000; i++) {
      const shade = random() > 0.45 ? "255,249,229" : "56,59,47";
      ctx.fillStyle = "rgba(" + shade + "," + (0.025 + random() * 0.09) + ")";
      ctx.fillRect(random() * W, random() * H, 1 + random() * 7, 0.5 + random() * 1.4);
    }
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 16;
    const pigment = new THREE.MeshStandardMaterial({
      map: texture,
      roughness: 0.98,
    });
    f.b(u, 0, y, width, height, 0.12, walnut);
    f.b(u, 0.075, y + 0.055, width - 0.11, height - 0.11, 0.042, ivory);
    // A box front has conventional upright UVs; its thin edges are concealed by the linen mat.
    f.b(u, 0.101, y + 0.17, width - 0.34, height - 0.34, 0.018, pigment);
  }
  function cushion(f, u, v, y, w, h, d, material, turn, lean) {
    const mesh = f.e(u, v, y, w, h, d, material, turn);
    const g = mesh.geometry.clone(),
      p = g.attributes.position;
    // Rounded rectangular pillow with fuller corners, tapered edge and shallow gathered ends.
    const signed = (n, e) => Math.sign(n) * Math.pow(Math.abs(n), e);
    for (let i = 0; i < p.count; i++) {
      let x = 2 * p.getX(i),
        up = 2 * p.getY(i),
        z = 2 * p.getZ(i);
      const gather = 1 - 0.12 * Math.pow(Math.abs(x), 3) * Math.pow(1 - Math.abs(z), 2);
      p.setXYZ(i, 0.5 * signed(x, 0.68), 0.5 * signed(up, 0.79) * gather, 0.5 * signed(z, 0.68));
    }
    g.computeVertexNormals();
    mesh.geometry = g;
    mesh.rotateX(lean);
    mesh.rotateZ(turn * 0.27);
  }
  function chair(f, u, v, angle = 0, fabric = ivory) {
    const q = frame(
      ...f.p(u, v),
      angle + Math.atan2(f.p(0, 1)[0] - f.p(0, 0)[0], f.p(0, 1)[1] - f.p(0, 0)[1]),
    );
    for (const i of [-1, 1])
      for (const j of [-1, 1])
        q.l(i * 0.71, j * 0.68, 0.04, i * 0.55, j * 0.49, 1.45, 0.062, walnut);
    rounded(q, 0, 0, 1.38, 1.58, 0.28, 1.48, fabric, 0.12);
    for (const i of [-1, 1]) q.l(i * 0.56, -0.54, 1.52, i * 0.61, -0.64, 2.58, 0.065, walnut);
    const back = (t, v) => {
      const a = (t - 0.5) * 2.97,
        profile = v * pi * 2;
      const end = Math.pow(Math.abs(t * 2 - 1), 4),
        thick = 0.122 * (1 - 0.58 * end);
      const rad = 0.79 + thick * Math.cos(profile);
      return [
        Math.sin(a) * rad,
        2.3 - 0.17 * end + 0.43 * (1 - 0.54 * end) * Math.sin(profile),
        -0.01 - Math.cos(a) * (rad * 0.91),
      ];
    };
    surface(q, 26, 14, back, fabric, true);
    for (const t of [0, 1]) {
      const [x, , z] = back(t, 0.25);
      const cap = q.e(x, z, 2.13, 0.13, 0.395, 0.16, fabric);
      cap.rotateY(0.14);
    }
    const rail = [];
    for (let j = 0; j <= 16; j++) rail.push(back(j / 16, 0.24));
    piping(q, rail, 0.012, accentSeam);
    q.block(0, 0, 1.54, 1.43);
  }
  const contact = contactPainter();
  const velvet = new THREE.MeshPhysicalMaterial({
    color: 0xeee3ce,
    map: ivory.map,
    normalMap: ivory.normalMap,
    normalScale: new THREE.Vector2(0.32, 0.32),
    roughness: 0.83,
    sheen: 0.52,
    sheenColor: new THREE.Color(0xffedcf),
    sheenRoughness: 0.76,
  });
  const saddle = mat("#935236", "linen");
  const moss = mat("#48523e", "linen");
  const cord = mat("#a18a69", "linen");

  // A crowned cushion with a pinched perimeter. Sample the welt on the
  // same surface so it follows the depression and the rounded corners.
  function upholstered(f, x, z, y, w, h, d, fabric, lean = 0, seed = 0) {
    const panel = (u, v) => {
      const a = u * pi * 2,
        b = (v - 0.5) * pi;
      const r = Math.pow(Math.max(0, Math.cos(b)), 0.32);
      const X = shapeSign(Math.cos(a), 0.27) * r;
      const Z = shapeSign(Math.sin(a), 0.27) * r;
      const Y = shapeSign(Math.sin(b), 0.43);
      const fold = Math.sin(19 * a + seed + Y * 2) * Math.cos(7 * a + seed);
      const depth = (Z * d) / 2 + 0.014 * fold * r;
      const lift = (Y * h) / 2 - 0.045 * (1 - X * X) * (1 - Z * Z) + 0.012 * fold * r;
      return [
        x + (X * w) / 2,
        y + lift * Math.cos(lean) - depth * Math.sin(lean),
        z + depth * Math.cos(lean) + lift * Math.sin(lean),
      ];
    };
    surface(f, 48, 18, panel, fabric, true);
    const lip = Array.from({ length: 49 }, (_, k) => panel(k / 48, 0.7));
    piping(f, lip, 0.011, accentSeam);
  }

  // Two fabric panels gathered into a corded edge, with corner creases.
  function scatter(f, x, z, y, w, h, d, finish, turn, lean) {
    const q = frame(
      ...f.p(x, z),
      Math.atan2(f.p(0, 1)[0] - f.p(0, 0)[0], f.p(0, 1)[1] - f.p(0, 0)[1]) + turn,
    );
    const panel = (u, v, side = 1) => {
      const a = 2 * u - 1,
        b = 2 * v - 1;
      const arch = Math.pow(Math.max(0, (1 - a * a) * (1 - b * b)), 0.44);
      const fold =
        Math.sin(19 * a + 3 * b) * Math.abs(b) ** 5 + Math.cos(20 * b - 4 * a) * Math.abs(a) ** 5;
      const depth = side * d * 0.5 * arch * (1 + 0.17 * fold);
      const lift = b * h * 0.5 * (0.9 + 0.1 * a * a) + 0.032 * a;
      return [
        a * w * 0.5 * (0.91 + 0.09 * b * b),
        lift * Math.cos(lean) - depth * Math.sin(lean),
        lift * Math.sin(lean) + depth * Math.cos(lean),
      ];
    };
    for (const side of [1, -1])
      surface(q, 20, 18, (u, v) => panel(u, v, side), finish, side < 0).position.y = y;
    const edge = [];
    for (let i = 0; i < 12; i++) edge.push(panel(i / 12, 0));
    for (let i = 0; i < 12; i++) edge.push(panel(1, i / 12));
    for (let i = 0; i < 12; i++) edge.push(panel(1 - i / 12, 1));
    for (let i = 0; i <= 12; i++) edge.push(panel(0, 1 - i / 12));
    piping(q, edge, 0.012, finish).position.y = y;
  }
  // A continuous curved shell with a lowered arm at each end. Trace the
  // cross-section from the outside to the inside to keep normals outward.
  function sofa(f, seats, w) {
    const fabric = seats === 3 ? velvet : moss;
    const half = w / 2 - 0.235;
    contact(f, 0, 0, 0.071, w + 1.18, 3.64);
    for (const side of [-1, 1])
      for (const end of [-1, 1]) {
        const x = side * (half - 0.38),
          z = end * 0.98;
        f.c(x, z, 0.018, 0.09, 0.069, 0.072, brass);
        f.c(x, z, 0.09, 0.124, 0.085, 0.32, walnut);
      }
    rounded(f, 0, 0, 0.35, w - 0.19, 0.12, 2.54, walnut, 0.055);
    rounded(f, 0, 0, 0.47, w - 0.08, 0.34, 2.62, fabric, 0.165);
    const rail = new THREE.CatmullRomCurve3(
      [
        [-half, 0.99],
        [-half, 0.12],
        [-half + 0.066, -0.68],
        [-half + 0.41, -1.038],
        [0, -1.08],
        [half - 0.41, -1.038],
        [half - 0.066, -0.68],
        [half, 0.12],
        [half, 0.99],
      ].map(([x, z]) => new THREE.Vector3(x, 0, z)),
    );
    const sample = (u, v) => {
      const p = rail.getPointAt(u),
        dir = rail.getTangentAt(u);
      const height = 1.92 + 0.78 * THREE.MathUtils.smoothstep(-p.z, -0.92, 1.08);
      const t = v * 2 * pi,
        cap = Math.min(1, Math.min(u, 1 - u) * 52);
      const radius = Math.sin((cap * pi) / 2);
      const channel = Math.cos(u * 2 * pi * (seats === 3 ? 42 : 32));
      const width =
        (0.22 - 0.018 * Math.pow((1 + channel) * 0.5, 4)) * shapeSign(Math.cos(t), 0.55) * radius;
      return [
        p.x + width * dir.z,
        (height + 0.68) / 2 + ((height - 0.68) / 2) * shapeSign(Math.sin(t), 0.48) * radius,
        p.z - width * dir.x,
      ];
    };
    surface(f, seats === 3 ? 336 : 256, 20, sample, fabric, true);
    const seam = Array.from({ length: 97 }, (_, k) => sample(0.014 + (0.972 * k) / 96, 0.24));
    piping(f, seam, 0.013, seats === 3 ? accentSeam : moss);
    upholstered(f, 0, 0.186, 1.104, w - 0.83, 0.675, 2.33, fabric);
    const width = (w - 1.12) / seats;
    for (let i = 0; i < seats; i++) {
      const x = (i - (seats - 1) * 0.5) * width;
      scatter(
        f,
        x,
        -0.534,
        2.013,
        width + 0.046,
        1.44,
        0.742,
        fabric,
        0.025 * Math.sin(i * 5),
        -0.224,
      );
    }
    const side = seats === 3 ? 1 : -1;
    scatter(
      f,
      side * (half - 0.67),
      0.105,
      1.952,
      1.14,
      1.18,
      0.53,
      seats === 3 ? moss : cream,
      -0.36 * side,
      -0.24,
    );
    scatter(f, side * (half - 1.08), 0.48, 1.718, 1.21, 0.693, 0.44, saddle, -0.18 * side, -0.21);
    if (seats === 3) scatter(f, -half + 0.71, 0.13, 1.972, 1.18, 1.22, 0.55, taupe, 0.38, -0.31);
    if (seats === 3) {
      // The throw bends around the front edge then hangs in loose flutes.
      const cloth = mat("#796650", "linen").clone();
      cloth.side = THREE.DoubleSide;
      const drape = (u, v) => {
        const wave = Math.sin(24 * u + v * 2) * 0.039 + Math.sin(11 * u - v) * 0.031;
        const a = (Math.min(1, Math.max(0, (v - 0.49) / 0.16)) * pi) / 2;
        const r = 0.205 + wave;
        return [
          -1.43 + (u - 0.5) * 1.46 + 0.09 * Math.sin(5 * v),
          1.296 + r * Math.cos(a) - Math.max(0, v - 0.65) * (2.42 + 0.15 * Math.cos(14 * u)),
          -0.03 + Math.min(v, 0.49) * 2.49 + r * Math.sin(a),
        ];
      };
      surface(f, 40, 36, drape, cloth, true);
      for (const v of [0.925, 0.95])
        piping(
          f,
          Array.from({ length: 32 }, (_, i) => drape(i / 31, v)),
          0.009,
          cream,
        );
      for (let i = 0; i < 45; i++) {
        const [x, y, z] = drape(i / 44, 1);
        f.l(
          x,
          z,
          y,
          x + 0.016 * Math.sin(i),
          z + 0.008,
          y - 0.082 - 0.02 * Math.cos(i),
          0.006,
          cord,
        );
      }
    }
    f.block(0, 0, w, 2.7);
  }
  // Two linked sofa runs form the L shown on the drawing.
  const wool = frame(137, 496);
  rounded(wool, 0, 0, 0.013, 7.25, 0.045, 6.75, mat("#cabcaa", "linen"), 0.02);
  for (const side of [-1, 1])
    for (const offset of [0, 0.086, 0.26]) {
      const trim = offset === 0 ? taupe : cord;
      wool.b(0, side * (3.21 - offset), 0.058, 6.92 - 2 * offset, 0.004, 0.036, trim);
      wool.b(side * (3.46 - offset), 0, 0.058, 0.036, 0.004, 6.42 - 2 * offset, trim);
    }
  sofa(frame(62, 497, pi / 2), 3, 7.04);
  sofa(frame(147, 397), 2, 5.03);
  landscape(frame(27, 493, pi / 2), 0, 3.48, 5.56, 3.38, 0);
  // Seating-area lighting: a picture light over the art with a warm wall wash, and a soft pool of
  // light centred between the two sofas.
  {
    const art = frame(27, 493, pi / 2);
    art.b(0, 0.19, 6.98, 2.6, 0.045, 0.1, brass, 0, 0.02);
    art.b(0, 0.14, 6.96, 2.6, 0.03, 0.04, mat("#fff0d8", "glow"));
    art.b(
      0,
      0.09,
      3.9,
      5.2,
      3.2,
      0.002,
      new THREE.MeshBasicMaterial({
        map: glowTexture(THREE, "255,160,70"),
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    light(...frame(120, 470, 0).p(0, 0), 6.4, 44, "#ffd7a0");
  }
  const diningWall = frame(440, 691, -pi / 2);
  landscape(diningWall, -1.02, 3.72, 1.86, 2.71, 1);
  landscape(diningWall, 1.02, 3.72, 1.86, 2.71, 0);
  const lounge = frame(143, 495);
  // Reeded timber drums and a recessed brass reveal beneath honed stone.
  function drum(u, v, radius, top, finish, wood) {
    const r = radius * 0.55;
    lounge.c(u, v, 0.058, r - 0.03, r - 0.03, 0.125, brass);
    lounge.c(u, v, 0.17, r, r, top - 0.38, wood);
    for (let i = 0; i < 44; i++) {
      const a = (i * pi) / 22;
      lounge.c(
        u + r * Math.cos(a),
        v + r * Math.sin(a),
        0.18,
        r * 0.066,
        r * 0.066,
        top - 0.407,
        wood,
      );
    }
    lounge.c(u, v, top - 0.23, r + 0.02, r + 0.02, 0.064, brass);
    const slab = turned(
      lounge,
      u,
      v,
      top - 0.18,
      [
        [0, 0],
        [radius - 0.09, 0],
        [radius - 0.028, 0.046],
        [radius, 0.083],
        [radius, 0.147],
        [radius - 0.01, 0.17],
        [radius - 0.033, 0.18],
        [0, 0.18],
      ],
      finish,
      72,
    );
    // Planar cap mapping avoids radial pinching of the marble veins.
    const { position, uv } = slab.geometry.attributes;
    for (let i = 0; i < position.count; i++)
      uv.setXY(i, position.getX(i) / 3 + 0.5, position.getZ(i) / 3 + 0.5);
  }
  const travertine = stone.clone();
  travertine.roughness = 0.32;
  const basalt = mat("#383631", "stone").clone();
  basalt.roughness = 0.23;
  drum(0.12, -0.34, 1.24, 1.34, travertine, walnut);
  drum(-0.47, 1.13, 0.93, 1.067, basalt, oak);
  contact(lounge, 0.12, -0.34, 0.114, 2.34, 2.15);
  contact(lounge, -0.47, 1.13, 0.114, 1.89, 1.82);
  lounge.block(0, 0.25, 2.46, 3.45);
  bookStack(lounge, -0.06, -0.36, 1.34);
  vase(lounge, 0.53, -0.64, 1.34, 0.17, 0.4, clay);
  lounge.c(0.89, 0.37, 1.34, 0.085, 0.085, 0.03, brass);
  lounge.c(0.89, 0.37, 1.37, 0.075, 0.075, 0.31, china);
  // Continuous stone chimney breast, recessed ash reveals and a floating credenza.
  const tv = frame(274, 453, -pi / 2);
  const darkMarble = mat("#2a2a28", "stone");
  darkMarble.roughness = 0.16;
  const glowWarm = mat("#ffd9a0", "glow");
  const smoked = new THREE.MeshStandardMaterial({
    color: 0x15191d,
    roughness: 0.145,
    metalness: 0.41,
    envMapIntensity: 0.64,
  });
  const bronze = mat("#80664b", "metal");
  const plaster = mat("#e3d5bc", "plaster");
  const timber = mat("#916044", "walnut");
  // Give stone surfaces a consistent scale, including the returns at edges.
  function slab(f, x, z, y, w, h, d, finish, top = false) {
    const mesh = rounded(f, x, z, y, w, h, d, finish, 0.016);
    const geo = (mesh.geometry = mesh.geometry.clone());
    const { position: p, uv } = geo.attributes;
    for (let i = 0; i < p.count; i++)
      uv.setXY(i, 0.5 + p.getX(i) / 7, 0.5 + (top ? -p.getZ(i) : p.getY(i)) / 7);
    return mesh;
  }
  // Soft reflected light from a concealed strip, modulated by the stone texture.
  function washedStone(horizontal) {
    const material = travertine.clone();
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const ctx = c.getContext("2d");
    const g = ctx.createLinearGradient(0, 0, horizontal ? 128 : 0, horizontal ? 0 : 128);
    for (const [at, tone] of [
      [0, "#ffdcab"],
      [0.09, "#905a2d"],
      [0.32, "#23170e"],
      [0.66, "#080400"],
      [1, "#020100"],
    ])
      g.addColorStop(at, tone);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    material.emissiveMap = new THREE.CanvasTexture(c);
    material.emissiveMap.colorSpace = THREE.SRGBColorSpace;
    material.emissive.set(0xffdfb0);
    material.emissiveIntensity = 0.51;
    return material;
  }
  tv.b(0, -0.025, 0.08, 5.96, 8.48, 0.13, walnut);
  for (let i = 0; i < 12; i++)
    rounded(tv, -2.925 + i * 0.095, 0.068, 0.1, 0.064, 8.42, 0.085, timber, 0.024);
  tv.b(-1.827, 0.097, 0.11, 0.026, 8.39, 0.032, glowWarm);
  tv.b(0.59, 0.12, 0.11, 4.755, 8.41, 0.141, washedStone(true));
  tv.b(2.82, 0.195, 0.12, 0.018, 8.38, 0.012, bronze);
  // Thin bezel, recessed mount and a fine speaker grille.
  rounded(tv, 0.08, 0.236, 2.535, 4.81, 2.717, 0.105, lampBlack, 0.041);
  rounded(tv, 0.08, 0.293, 2.572, 4.753, 2.651, 0.014, smoked, 0.006);
  tv.e(2.34, 0.302, 2.554, 0.026, 0.008, 0.012, glowWarm);
  rounded(tv, 0, 0.489, 0.543, 5.71, 0.865, 0.69, walnut, 0.059);
  for (const x of [-1.886, 0, 1.886]) {
    rounded(tv, x, 0.84, 0.585, 1.857, 0.769, 0.068, timber, 0.021);
    tv.b(x, 0.878, 1.28, 1.73, 0.013, 0.011, bronze);
  }
  slab(tv, 0, 0.493, 1.408, 5.762, 0.092, 0.816, travertine, true);
  tv.b(0, 0.649, 0.523, 5.34, 0.02, 0.053, glowWarm);
  rounded(tv, 0, 0.562, 1.501, 2.97, 0.207, 0.331, lampBlack, 0.07);
  rounded(tv, 0, 0.726, 1.519, 2.886, 0.158, 0.019, mat("#292828", "linen"), 0.008);
  vase(tv, -2.214, 0.527, 1.5, 0.257, 0.66, china);
  sprigs(tv, -2.214, 0.527, 2.092, 0.65);
  bookStack(tv, 2.137, 0.55, 1.5);
  contact(tv, 0, 0.48, 0.021, 6.26, 1.72);
  tv.block(0, 0.42, 5.7, 0.88);
  const dining = frame(312, 659);
  for (const u of [-1.46, 1.46]) {
    const column = turned(
      dining,
      u,
      0,
      0.055,
      [
        [0.02, 0],
        [0.59, 0],
        [0.6, 0.07],
        [0.56, 0.13],
        [0.43, 0.51],
        [0.385, 1.38],
        [0.45, 1.89],
        [0.59, 2.26],
        [0.59, 2.39],
        [0.02, 2.39],
      ],
      walnut,
      48,
    );
    column.scale.z = 1.41;
    const foot = turned(
      dining,
      u,
      0,
      0.04,
      [
        [0.03, 0],
        [0.6, 0],
        [0.6, 0.05],
        [0.03, 0.05],
      ],
      brass,
    );
    foot.scale.z = 1.41;
  }
  // A softly beveled racetrack top has continuous grain across the long dimension.
  const contour = new THREE.Shape(),
    hw = 2.86,
    hd = 1.47,
    r = 0.79;
  contour.moveTo(-hw + r, -hd);
  contour.lineTo(hw - r, -hd);
  contour.quadraticCurveTo(hw, -hd, hw, -hd + r);
  contour.lineTo(hw, hd - r);
  contour.quadraticCurveTo(hw, hd, hw - r, hd);
  contour.lineTo(-hw + r, hd);
  contour.quadraticCurveTo(-hw, hd, -hw, hd - r);
  contour.lineTo(-hw, -hd + r);
  contour.quadraticCurveTo(-hw, -hd, -hw + r, -hd);
  const tabletop = new THREE.ExtrudeGeometry(contour, {
    depth: 0.13,
    bevelEnabled: true,
    bevelThickness: 0.044,
    bevelSize: 0.046,
    bevelSegments: 3,
    curveSegments: 12,
  });
  tabletop.rotateX(-pi / 2);
  dining.mesh(tabletop, travertine, 0, 0, 2.49);
  for (const u of [-1.82, 0, 1.82])
    for (const side of [-1, 1]) {
      chair(dining, u, side * 1.94, side > 0 ? pi : 0, moss);
      dining.c(u, side * 0.88, 2.675, 0.34, 0.31, 0.045, china);
    }
  placeSettings(dining, brass, sage, china);
  contact(dining, 0, 0, 0.018, 7.6, 4.9);
  for (const u of [-1.46, 1.46]) contact(dining, u, 0, 0.02, 2.3, 2.15);
  dining.block(0, 0, 5.73, 4.98);
  vase(dining, 0, 0, 2.67, 0.3, 0.68, clay);
  sprigs(dining, 0, 0, 3.23, 0.83);
  const foyer = frame(30, 744, pi / 2);
  // Low floating shoe cabinet, with matching waterfall stone and shadow reveals.
  rounded(foyer, 0, 0.37, 0.22, 3.74, 1.72, 0.76, walnut, 0.035);
  for (const side of [-1, 1]) {
    rounded(foyer, side * 0.93, 0.769, 0.26, 1.833, 1.63, 0.045, timber, 0.018);
    for (let k = 0; k < 22; k++)
      foyer.b(side * (0.07 + k * 0.082), 0.802, 0.28, 0.048, 1.59, 0.03, walnut);
    foyer.b(side * 0.13, 0.84, 1.34, 0.038, 0.41, 0.065, brass);
  }
  slab(foyer, 0, 0.393, 1.94, 3.8, 0.135, 0.89, travertine, true);
  contact(foyer, 0, 0.4, 0.025, 4.1, 1.36);
  foyer.block(0, 0.39, 3.76, 0.8);
  // West wall gallery. Preserve the museum scan's proportions.
  {
    const gallery = frame(25.7, 744, pi / 2);
    const h = 3.15,
      w = (h * 1476) / 1861,
      cy = 4.88;
    const canvas = new THREE.MeshStandardMaterial({
      map: posters.cypresses,
      roughness: 0.74,
      bumpMap: posters.cypresses,
      bumpScale: 0.005,
      emissiveMap: posters.cypresses,
      emissive: 0xffe7bc,
      emissiveIntensity: 0.22,
    });
    gallery.b(0, 0.042, cy - h / 2 - 0.09, w + 0.18, h + 0.18, 0.095, walnut);
    gallery.mesh(new THREE.PlaneGeometry(w, h), canvas, 0, 0.102, cy);
    for (const side of [-1, 1]) {
      gallery.b(
        side * (w / 2 + 0.046),
        0.1,
        cy - h / 2 - 0.091,
        0.094,
        h + 0.182,
        0.112,
        walnut,
        0,
        0.012,
      );
      gallery.b(0, 0.1, cy + side * (h / 2 + 0.046) - 0.046, w, 0.092, 0.112, walnut, 0, 0.012);
      gallery.b(side * (w / 2 - 0.009), 0.122, cy - h / 2, 0.022, h, 0.027, brass);
      gallery.b(0, 0.122, cy + side * (h / 2 - 0.009) - 0.011, w, 0.022, 0.027, brass);
      gallery.l(side * 0.54, 0.044, 6.79, side * 0.54, 0.42, 6.79, 0.024, bronze);
    }
    gallery.b(0, 0.041, 6.722, 1.235, 0.137, 0.081, bronze, 0, 0.018);
    gallery.b(0, 0.427, 6.736, 1.88, 0.108, 0.151, bronze, 0, 0.041);
    gallery.b(0, 0.407, 6.731, 1.781, 0.015, 0.089, tubeGlow);

    // A small olive arrangement. All stems begin inside the vessel's neck.
    const x = 1.18,
      z = 0.413,
      top = 2.075;
    const glaze = mat("#47645c", "ceramic");
    contact(foyer, x, z, top + 0.002, 0.63, 0.61);
    vase(foyer, x, z, top, 0.275, 0.639, glaze);
    foyer.c(x, z, top + 0.624, 0.129, 0.128, 0.018, brass);
    foyer.c(x, z, top + 0.642, 0.096, 0.096, 0.002, soil);
    const rng = makeSeeded(234);
    const vein = document.createElement("canvas");
    vein.width = 128;
    vein.height = 256;
    const ctx = vein.getContext("2d");
    const grad = ctx.createLinearGradient(0, 0, 128, 0);
    for (const [t, c] of [
      [0, "#7d9143"],
      [0.46, "#44632b"],
      [0.5, "#b2bc69"],
      [0.53, "#758f46"],
      [1, "#9aa25b"],
    ])
      grad.addColorStop(t, c);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 256);
    ctx.strokeStyle = "#e2d89a44";
    for (let j = 0; j < 22; j++)
      for (const s of [-1, 1]) {
        const y = 12 * j + rng() * 5;
        ctx.beginPath();
        ctx.moveTo(64, y);
        ctx.quadraticCurveTo(64 + s * 28, y - 5, 64 + s * 64, y - 32);
        ctx.stroke();
      }
    const map = new THREE.CanvasTexture(vein);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 8;
    const leaves = [0x96ae94, 0xc9cc9b, 0x779580].map(
      (color) =>
        new THREE.MeshStandardMaterial({
          map,
          color,
          side: THREE.DoubleSide,
          roughness: 0.46,
          bumpMap: map,
          bumpScale: 0.004,
        }),
    );
    for (const [dx, dz, height] of [
      [-0.59, 0.05, 0.69],
      [-0.21, -0.13, 1.13],
      [0.31, 0.12, 0.94],
      [0.51, -0.11, 0.55],
      [-0.13, 0.2, 0.51],
    ]) {
      const point = (t) => [x + dx * t * t, top + 0.641 + height * t, z + dz * t];
      piping(foyer, [point(0), point(0.5), point(1)], 0.009, walnut);
      for (let i = 0; i < 9; i++) {
        const [px, py, pz] = point(0.23 + i * 0.095);
        const a = i * 2.4 + dx * 4,
          l = 0.188 + rng() * 0.154,
          r = 0.032 + rng() * 0.024,
          rise = 0.21 + rng() * 0.68;
        surface(
          foyer,
          4,
          10,
          (u, t) => {
            const s = u * 2 - 1,
              b = Math.sin(t * pi) ** 0.78;
            const cross = s * r * b,
              along = t * l;
            return [
              px + along * Math.cos(a) - cross * Math.sin(a),
              py + along * (rise + 0.32 - 0.51 * t) + b * (0.011 * Math.abs(s) + cross * 0.4),
              pz + along * Math.sin(a) + cross * Math.cos(a),
            ];
          },
          leaves[i % 3],
        );
      }
    }
    contact(foyer, -0.88, z, top + 0.002, 0.95, 0.72);
    turned(
      foyer,
      -0.88,
      z,
      top,
      [
        [0, 0],
        [0.21, 0],
        [0.364, 0.092],
        [0.36, 0.109],
        [0.205, 0.032],
        [0, 0.032],
      ],
      bronze,
    );
  }
  // Foyer joinery. The front face of the closed leaf looks towards -Z.
  {
    const doorStart = group.children.length;
    const door = frame(97.5, 890);
    const espresso = mat("#593823", "walnut");
    door.b(0, 0, 0.018, 3.84, 7.316, 0.19, espresso);
    for (const side of [-1, 1]) {
      door.b(side * 1.937, -0.119, 0.02, 0.158, 7.47, 0.242, espresso);
      door.b(side * 1.847, -0.205, 0.02, 0.027, 7.32, 0.024, bronze);
      door.b(side * 2.063, -0.184, 0.02, 0.077, 7.47, 0.083, travertine);
    }
    door.b(0, -0.169, 7.49, 4.176, 1.985, 0.078, plaster);
    door.b(0, -0.126, 7.335, 4.176, 0.155, 0.252, espresso);
    door.b(0, -0.225, 7.306, 3.735, 0.021, 0.022, bronze);
    door.b(0, -0.06, 0.016, 3.82, 0.026, 0.448, bronze);
    // Continuous grain across the bevelled panels. Lock and viewer share one axis on both faces.
    const veneer = mat("#825136", "walnut").clone();
    veneer.roughness = 0.39;
    const leather = mat("#ab6039", "linen").clone();
    leather.roughness = 0.53;
    const graphite = mat("#302922", "metal");
    const jewel = mat("#ffdf99", "glow");
    for (const side of [-1, 1]) {
      const panel = (x, z, y, w, h, d, m, r = 0.008) =>
        rounded(door, x, side * z, y, w, h, d, m, r);
      const disk = (x, z, y, r, m) => door.l(x, side * z, y, x, side * (z + 0.018), y, r, m);
      panel(0, 0.109, 0.054, 3.65, 7.13, 0.036, graphite);
      for (const [x, w] of [
        [-1.53, 0.53],
        [-0.12, 2.19],
        [1.412, 0.764],
      ]) {
        const leaf = slab(door, x, side * 0.15, 0.091, w, 7.055, 0.057, veneer);
        const { position, uv } = leaf.geometry.attributes;
        for (let k = 0; k < uv.count; k++)
          uv.setXY(k, 0.5 + (x + position.getX(k)) / 4, 0.5 + position.getY(k) / 7.13);
      }
      for (let k = 0; k < 10; k++)
        panel(-1.772 + k * 0.053, 0.195, 0.096, 0.036, 7.045, 0.041, espresso, 0.016);
      for (const x of [-1.241, 1.003]) panel(x, 0.177, 0.09, 0.019, 7.055, 0.022, brass);
      for (const y of [0.37, 6.86]) panel(-0.12, 0.18, y, 2.19, 0.014, 0.012, bronze);
      panel(0, 0.185, 0.088, 3.61, 0.115, 0.024, bronze);
      for (const [z, r, m] of [
        [0.179, 0.087, bronze],
        [0.198, 0.064, brass],
        [0.217, 0.041, smoked],
      ])
        disk(0, z, 5.12, r, m);
      panel(1.259, 0.207, 2.79, 0.296, 1.386, 0.07, bronze, 0.031);
      panel(1.259, 0.251, 2.822, 0.265, 1.327, 0.032, smoked, 0.014);
      disk(1.259, 0.269, 3.121, 0.091, brass);
      if (side === 1) {
        for (let row = 0; row < 4; row++)
          for (let col = -1; col <= 1; col++)
            disk(1.259 + col * 0.067, 0.267, 4.033 - row * 0.082, 0.012, steel);
        disk(1.259, 0.272, 3.121, 0.062, graphite);
        panel(1.259, 0.295, 3.098, 0.014, 0.051, 0.014, iron);
        for (const y of [1.91, 5.5]) {
          disk(1.602, 0.179, y, 0.09, bronze);
          door.l(1.602, 0.196, y, 1.602, 0.47, y, 0.046, brass);
        }
        door.c(1.602, 0.47, 1.697, 0.056, 0.056, 4.019, bronze);
        for (const y of [1.69, 2.061, 5.295, 5.705])
          door.c(1.602, 0.47, y, 0.061, 0.061, 0.036, brass);
        door.c(1.602, 0.47, 2.097, 0.058, 0.058, 3.198, timber);
      } else {
        panel(1.259, 0.317, 3.093, 0.148, 0.056, 0.063, bronze);
        door.l(1.259, -0.264, 3.728, 1.259, -0.44, 3.728, 0.068, brass);
        panel(1.019, 0.44, 3.676, 0.564, 0.104, 0.107, brass, 0.036);
        panel(1.012, 0.497, 3.695, 0.429, 0.065, 0.015, espresso);
        for (const y of [0.66, 3.58, 6.39]) {
          door.c(-1.826, -0.197, y, 0.031, 0.031, 0.39, bronze);
          for (const v of [0, 0.185, 0.37])
            door.c(-1.826, -0.197, y + v, 0.034, 0.034, 0.019, brass);
        }
      }
    }
    // Outer jamb and bronze weather seal stay on the apartment in cutaway views.
    for (const s of [-1, 1]) {
      door.b(s * 1.944, 0.158, 0.014, 0.218, 7.378, 0.139, espresso);
      door.b(s * 1.852, 0.232, 0.014, 0.027, 7.25, 0.029, brass);
    }
    door.b(0, 0.191, 7.202, 4.1, 0.218, 0.112, espresso);
    door.b(0, 0.249, 7.206, 3.733, 0.027, 0.021, brass);
    // A display surround only for the exterior camera, outside the plan.
    // The kitchen projects beyond this wall. Reuse the actual closed leaf
    // in isolation so its exterior camera can orbit clear of adjacent rooms.
    const first = group.children.length;
    for (const part of group.children.slice(doorStart)) landing.add(part.clone());
    door.b(0, 0, 0, 4.21, 9.89, 0.04, espresso);
    door.b(0, 6, 9.836, 32, 0.15, 12, plaster);
    for (const z of [1.14, 1.34, 4.95]) {
      door.b(0, z, 9.786, 32, 0.054, 0.096, bronze);
      door.b(0, z, 9.776, 32, 0.012, 0.048, tubeGlow);
    }
    door.b(0, 6, -0.143, 32, 0.14, 12, basalt);
    for (let i = -5; i <= 5; i++)
      for (let j = 0; j < 4; j++)
        slab(door, 3 * i, 1.5 + j * 3, -0.057, 2.991, 0.067, 2.991, travertine, true);
    for (const side of [-1, 1]) {
      door.b(side * 9, 0.24, 0, 13.9, 10, 0.055, espresso);
      for (let k = 0; k < 6; k++)
        slab(door, side * (3.254 + k * 2.4), 0.31, 0.014, 2.386, 9.85, 0.108, travertine);
      door.b(side * 2.13, 0.39, 0.02, 0.151, 7.556, 0.135, bronze);
      door.b(side * 2.226, 0.388, 0.02, 0.021, 7.54, 0.021, jewel);
      door.b(side * 8.95, 0.397, 0.014, 13.5, 0.31, 0.085, basalt);
      const x = side * 3.24;
      rounded(door, x, 0.434, 4.19, 0.342, 2.14, 0.152, bronze, 0.04);
      door.c(x, 0.573, 4.41, 0.119, 0.119, 1.709, tubeGlow);
      for (const y of [4.303, 6.119]) door.c(x, 0.573, y, 0.132, 0.132, 0.108, brass);
      for (let k = -2; k <= 2; k++)
        door.c(
          x + k * 0.044,
          0.573 + Math.sqrt(0.119 ** 2 - (k * 0.044) ** 2),
          4.41,
          0.006,
          0.006,
          1.71,
          bronze,
        );
    }
    slab(door, 0, 0.311, 7.426, 4.091, 2.47, 0.104, travertine);
    door.b(0, 0.391, 7.428, 4.36, 0.149, 0.128, bronze);
    door.b(0, 0.448, 7.396, 4.076, 0.024, 0.035, jewel);
    rounded(door, 2.546, 0.405, 3.838, 0.297, 0.786, 0.078, graphite, 0.035);
    for (const [y, r, m] of [
      [4.45, 0.079, smoked],
      [4.064, 0.096, brass],
      [4.064, 0.071, jewel],
    ])
      door.l(2.546, 0.444, y, 2.546, r === 0.071 ? 0.48 : 0.462, y, r, m);
    door.b(0, 1.69, 0.012, 3.94, 0.033, 2.36, espresso);
    door.b(0, 1.69, 0.045, 3.79, 0.012, 2.22, taupe);
    for (let k = -17; k <= 17; k++) door.b(k * 0.104, 1.69, 0.057, 0.058, 0.009, 2.217, cord);
    landing.add(...group.children.slice(first));
    door.block(0, 0, 3.95, 0.5);
    light(97, 826, 7.74, 19, "#ffe3bf");
    const runner = frame(97.5, 846);
    rounded(runner, 0, 0, 0.013, 3.03, 0.026, 3.03, taupe, 0.012);
    rounded(runner, 0, 0, 0.039, 2.91, 0.007, 2.91, cord, 0.003);
    for (const s of [-1, 1])
      for (const t of [1.26, 1.35]) runner.b(0, s * t, 0.047, 2.91, 0.004, 0.024, espresso);

    // A round-headed bronze frame over a shallow stone-topped key console.
    const eastWall = frame(157, 830, -pi / 2);
    slab(eastWall, 0, 0.064, 0.08, 4.54, 8.37, 0.104, travertine);
    const arch = new THREE.Shape();
    arch.moveTo(-1.11, 0);
    arch.lineTo(-1.11, 2.69);
    arch.absarc(0, 2.69, 1.11, pi, 0, true);
    arch.lineTo(1.11, 0);
    arch.closePath();
    const reflective = new THREE.MeshStandardMaterial({
      color: 0xb5aea2,
      metalness: 0.94,
      roughness: 0.13,
    });
    eastWall.mesh(
      new THREE.ShapeGeometry(arch, 40),
      reflective,
      0,
      0.191,
      2.93,
    ).userData.mirrorFace = true;
    const border = [[-1.11, 2.93, 0.192]];
    for (let i = 0; i <= 40; i++)
      border.push([-1.11 * Math.cos((pi * i) / 40), 5.62 + 1.11 * Math.sin((pi * i) / 40), 0.192]);
    border.push([1.11, 2.93, 0.192]);
    piping(eastWall, border, 0.026, bronze);
    eastWall.b(0, 0.192, 2.91, 2.24, 0.035, 0.04, bronze);
    for (const side of [-1, 1]) {
      const x = side * 1.674;
      eastWall.b(x, 0.16, 4.18, 0.163, 1.81, 0.108, bronze);
      eastWall.c(x, 0.295, 4.39, 0.096, 0.096, 1.39, tubeGlow);
      for (const y of [4.29, 5.78]) eastWall.c(x, 0.295, y, 0.104, 0.104, 0.099, brass);
    }
    rounded(eastWall, 0, 0.508, 2.088, 3.424, 0.426, 0.817, espresso, 0.055);
    for (const x of [-0.84, 0.84])
      rounded(eastWall, x, 0.905, 2.126, 1.65, 0.331, 0.063, timber, 0.014);
    slab(eastWall, 0, 0.512, 2.51, 3.51, 0.134, 0.884, travertine, true);
    turned(
      eastWall,
      -0.565,
      0.544,
      2.644,
      [
        [0, 0],
        [0.18, 0],
        [0.344, 0.086],
        [0.339, 0.102],
        [0.154, 0.031],
        [0, 0.031],
      ],
      bronze,
    );
    vase(eastWall, 1.039, 0.511, 2.644, 0.262, 0.716, china);
    sprigs(eastWall, 1.039, 0.511, 3.289, 0.77);
    for (const side of [-1, 1]) {
      eastWall.b(side * 0.84, 0.951, 2.374, 0.488, 0.032, 0.068, brass);
      for (let j = -8; j <= 8; j++)
        eastWall.b(side * 0.84 + j * 0.088, 0.942, 2.136, 0.046, 0.208, 0.024, espresso);
    }
    eastWall.block(0, 0.47, 3.5, 0.95);

    // Window-seat proportions, a padded back and an open shoe shelf.
    const bench = frame(26.5, 846, pi / 2);
    rounded(bench, 0, 0.079, 0.043, 3.226, 7.19, 0.135, espresso, 0.044);
    for (let i = -3; i <= 3; i++)
      rounded(bench, i * 0.431, 0.186, 1.33, 0.423, 1.893, 0.213, leather, 0.104);
    for (const s of [-1, 1]) {
      rounded(bench, s * 1.408, 0.68, 0.044, 0.13, 1.152, 1.225, timber, 0.025);
      bench.c(s * 1.408, 1.18, 0.016, 0.071, 0.071, 0.072, bronze);
    }
    rounded(bench, 0, 0.68, 1.141, 3.087, 0.154, 1.284, timber, 0.036);
    for (let i = 0; i < 8; i++)
      bench.b(0, 0.261 + i * 0.121, 0.23, 2.76, 0.061, 0.088, oak, 0, 0.016);
    upholstered(bench, 0, 0.742, 1.488, 3.033, 0.43, 1.205, velvet);
    scatter(bench, -0.833, 0.634, 2.066, 1.003, 0.911, 0.421, moss, 0.16, -0.172);
    slab(bench, 0, 0.167, 3.3, 2.949, 3.89, 0.071, travertine);
    for (const side of [-1, 1]) {
      bench.b(side * 1.502, 0.17, 0.097, 0.026, 7.081, 0.041, brass);
      bench.b(side * 1.338, 0.217, 3.503, 0.019, 3.458, 0.029, bronze);
      bench.b(0, 0.216, 5.224 + side * 1.728, 2.694, 0.019, 0.029, bronze);
    }
    // Cast bronze sun with asymmetric concentric contours over honed stone.
    bench.mesh(new THREE.CircleGeometry(0.439, 64), brass, 0.422, 0.228, 5.697);
    for (let i = 0; i < 12; i++) {
      const path = [];
      for (let n = 0; n <= 32; n++) {
        const u = n / 32;
        path.push([
          (u - 0.5) * 2.656,
          3.73 + i * 0.094 + (0.43 + 0.019 * i) * Math.sin(u * 4.52 + i * 0.107) ** 2,
          0.246,
        ]);
      }
      piping(bench, path, 0.012, i % 3 ? bronze : brass);
    }
    bench.b(0, 0.298, 6.718, 1.787, 0.066, 0.174, bronze, 0, 0.02);
    bench.b(0, 0.298, 6.707, 1.673, 0.014, 0.12, glowWarm);
    contact(bench, 0, 0.753, 0.024, 3.54, 1.83);
    bench.block(0, 0.66, 3.1, 1.3);
  }
  function bedside(f, u, v) {
    f.block(u, v, 1.18, 1.18);
    f.c(u, v, 0.12, 0.52, 0.48, 1.46, oak);
    f.c(u, v, 1.58, 0.64, 0.64, 0.095, stone);
    bookStack(f, u, v, 1.68);
  }
  // Round walnut drum with a cream top and a brass plinth; each carries its own small still life.
  function bedsideDrum(f, u, v, side) {
    f.block(u, v, 1.18, 1.18);
    f.c(u, v, 0, 0.5, 0.52, 0.1, brass);
    f.c(u, v, 0.1, 0.5, 0.5, 1.5, walnut);
    f.c(u, v, 1.6, 0.56, 0.56, 0.1, mat("#efe6d4", "stone"));
    const top = 1.7;
    const lg = new THREE.SphereGeometry(0.5, 10, 6);
    const lf = (x, y, z, len, rx, ry, rz, m) => {
      const o = f.mesh(lg, m, x, z, y);
      o.rotation.order = "YXZ";
      o.rotation.set(rx, o.rotation.y + ry, rz);
      o.scale.set(len, len * 0.1, len * 0.72);
    };
    if (side < 0) {
      const t = (i) => ((i * 7919) % 100) / 100;
      f.b(u, v + 0.05, top, 0.62, 0.07, 0.46, mat("#d9cfb9", "linen"), 0.1, 0.01);
      f.b(u, v + 0.05, top + 0.07, 0.56, 0.06, 0.42, mat("#2a3f63", "linen"), -0.08, 0.01);
      const py = top + 0.13;
      f.c(u - 0.02, v + 0.03, py, 0.14, 0.11, 0.24, mat("#efe8d8", "ceramic"));
      for (let i = 0; i < 22; i++) {
        const a = t(i) * 6.28,
          r = 0.03 + t(i + 5) * 0.14;
        lf(
          u - 0.02 + Math.cos(a) * r,
          py + 0.26 + t(i + 9) * 0.26,
          v + 0.03 + Math.sin(a) * r,
          0.16 + t(i + 3) * 0.1,
          (t(i) - 0.5) * 1.2,
          t(i + 1) * 6.28,
          t(i + 2) - 0.5,
          i % 2 ? leaf : leafLight,
        );
      }
      for (const dx of [-0.2, -0.28]) {
        f.l(u - 0.1, v + 0.1, py + 0.22, u + dx, v + 0.34, py - 0.06, 0.008, leafDark2);
        for (let k = 0; k < 4; k++)
          lf(
            u + dx - 0.02,
            py - 0.04 - k * 0.0,
            v + 0.34 + k * 0.0,
            0.12,
            1.2,
            k,
            0.4 * k,
            leafDark2,
          );
      }
    } else {
      f.b(u + 0.05, v - 0.05, top, 0.5, 0.05, 0.36, mat("#16161a", "linen"), -0.2, 0.01);
      f.c(u + 0.18, v + 0.16, top, 0.075, 0.075, 0.1, lampBlack);
      f.e(u + 0.18, v + 0.16, top + 0.105, 0.06, 0.05, 0.06, mat("#ffcf8f", "glow"));
      halo(f, u + 0.18, v + 0.16, top + 0.12, 0.9);
      f.c(u - 0.1, v - 0.02, top + 0.05, 0.05, 0.1, 0.4, lampBlack);
      f.c(u - 0.1, v - 0.02, top + 0.45, 0.04, 0.04, 0.04, lampBlack);
      for (let i = 0; i < 6; i++) {
        const a = i * 1.05,
          rx = Math.cos(a) * (0.12 + 0.03 * (i % 3)),
          rz = Math.sin(a) * 0.1;
        const hx = u - 0.1 + rx,
          hz = v - 0.02 + rz,
          hy = top + 0.95 + (i % 3) * 0.2;
        f.l(u - 0.1, v - 0.02, top + 0.47, hx, hz, hy, 0.006, mat("#3b2c20"));
        for (let k = 0; k < 4; k++)
          f.e(
            hx - rx * 0.12 * k,
            hz - rz * 0.12 * k,
            hy - 0.09 * k,
            0.07,
            0.07,
            0.07,
            mat(k % 2 ? "#f7e9e4" : "#fff6ee", "linen"),
          );
        f.e(hx, hz, hy + 0.005, 0.03, 0.03, 0.03, mat("#e2a24a", "paint"));
      }
    }
  }
  const leafDark2 = mat("#2f6a3a");
  function bed(f, w, d, accent, wood, headType) {
    const head = -d / 2;
    f.b(0, 0.1, 0.012, w + 1.31, 0.034, d + 0.67, ivory, 0, 0.015);
    rounded(f, 0, 0, 0.18, w - 0.33, 0.38, d - 0.3, wood);
    rounded(f, 0, 0, 0.48, w + 0.13, 0.56, d + 0.1, accent, 0.22);
    rounded(f, 0, 0, 0.98, w, 0.63, d - 0.05, cream, 0.28);
    wovenCover(f, w, d, accent, headType);
    if (headType === 2)
      for (const side of [-1, 1]) {
        cushion(
          f,
          side * w * 0.235,
          head + 0.74,
          1.95,
          w * 0.43,
          0.49,
          1.24,
          cream,
          side * 0.045,
          0.24,
        );
        cushion(
          f,
          side * w * 0.205,
          head + 1.18,
          1.9,
          w * 0.33,
          0.43,
          0.84,
          accent,
          side * 0.08,
          0.15,
        );
      }
    rounded(f, 0, head - 0.22, 0.44, w + 0.45, 3.13, 0.41, accent, 0.18);
    const back = head - { 0: 0.43, 1: 0.55, 2: 0.29 }[headType];
    const full = w + 2.92;
    if (headType === 1) {
      // Limewash alcove with a layered sunrise relief and a low oak rail.
      const eucalyptus = mat("#82927c", "plaster");
      f.b(0, back, 0.055, full, 8.97, 0.09, eucalyptus);
      const disc = (x, y, z, r, finish) => f.mesh(new THREE.CircleGeometry(r, 80), finish, x, z, y);
      disc(0, 5.12, back + 0.052, 2.28, ash);
      disc(0, 5.12, back + 0.059, 2.24, mat("#eadcc5", "plaster"));
      disc(-0.64, 6.07, back + 0.071, 0.436, mat("#c47c50", "ceramic"));
      // Each ridge is clipped to the circular timber frame.
      for (const [layer, tone] of ["#c8bea0", "#9baa8c", "#677c64", "#465f54"].entries()) {
        const shape = new THREE.Shape();
        const bottom = [];
        for (let i = 0; i <= 96; i++) {
          const x = (i / 48 - 1) * 2.228;
          const edge = Math.sqrt(2.23 ** 2 - x * x);
          const ridge =
            0.31 -
            layer * 0.392 +
            0.28 * Math.cos(2 * x + 2.5 * layer) +
            0.074 * Math.sin(4 * x + layer);
          const y = THREE.MathUtils.clamp(ridge, -edge, edge);
          if (i === 0) shape.moveTo(x, y);
          else shape.lineTo(x, y);
          bottom.push([x, -edge]);
        }
        for (const p of bottom.reverse()) shape.lineTo(...p);
        shape.closePath();
        f.mesh(
          new THREE.ShapeGeometry(shape),
          mat(tone, "plaster"),
          0,
          back + 0.087 + layer * 0.013,
          5.12,
        );
      }
      for (const sign of [-1, 1]) {
        for (let i = 0; i < 9; i++)
          rounded(f, sign * (2.677 + 0.157 * i), back + 0.102, 0.11, 0.102, 8.84, 0.102, ash, 0.03);
        f.b(sign * 2.545, back + 0.082, 0.11, 0.022, 8.84, 0.038, glowWarm);
      }
      rounded(f, 0, head - 0.125, 1.19, 5.89, 2.51, 0.278, ash, 0.115);
      for (const side of [-1, 1]) {
        rounded(f, side * 1.365, head + 0.013, 1.37, 2.706, 2.162, 0.267, velvet, 0.129);
        scatter(
          f,
          side * 1.151,
          head + 0.526,
          2.304,
          2.14,
          1.223,
          0.65,
          cream,
          side * 0.076,
          -0.244,
        );
      }
      scatter(f, 0.077, head + 1.664, 2.061, 1.623, 0.603, 0.434, moss, -0.075, -0.157);
      contact(f, 0, 0.11, 0.05, w + 1.27, d + 0.61);
    } else if (headType === 2) {
      // Full-width walnut surround, split stone panels and a channelled headboard.
      f.b(0, back, 0.064, full, 8.94, 0.083, walnut);
      for (const side of [-1, 1]) {
        slab(f, side * 1.445, back + 0.069, 4.42, 2.876, 4.55, 0.084, washedStone(false));
        for (let i = 0; i < 10; i++)
          rounded(
            f,
            side * (3.022 + i * 0.119),
            back + 0.084,
            0.11,
            0.087,
            8.857,
            0.095,
            timber,
            0.024,
          );
        f.b(side * 2.933, back + 0.115, 0.132, 0.027, 8.79, 0.033, glowWarm);
        const u = side * (w * 0.5 + 0.76);
        rounded(f, u, head + 0.308, 1.224, 1.251, 0.526, 1.187, timber, 0.048);
        slab(f, u, head + 0.309, 1.75, 1.29, 0.097, 1.226, travertine, true);
        rounded(f, u, head + 0.904, 1.262, 1.191, 0.424, 0.059, walnut, 0.019);
        f.b(u, head + 0.948, 1.567, 0.558, 0.018, 0.028, brass);
        f.b(u, head + 0.433, 1.204, 0.999, 0.019, 0.077, glowWarm);
        if (side === 1) {
          vase(f, u, head + 0.264, 1.847, 0.182, 0.447, china);
          sprigs(f, u, head + 0.264, 2.255, 0.58);
        } else bookStack(f, u, head + 0.39, 1.847);
      }
      for (let i = -4; i <= 4; i++) {
        rounded(f, i * 0.647, head - 0.027, 0.88, 0.638, 3.475, 0.34, velvet, 0.159);
      }
      f.b(0, head - 0.099, 4.364, 5.835, 0.041, 0.142, bronze);
      f.b(0, head - 0.125, 4.407, 5.74, 0.022, 0.049, glowWarm);
      landscape(frame(...f.p(0, back + 0.171), -pi / 2), 0, 5.32, 4.12, 2.517, 0);
      for (const side of [-1, 1])
        scatter(
          f,
          side * 1.172,
          head + 0.53,
          2.35,
          2.262,
          1.373,
          0.508,
          cream,
          side * 0.041,
          -0.173,
        );
      scatter(f, 0, head + 1.622, 2.14, 1.897, 0.692, 0.481, saddle, 0.014, -0.16);
      contact(f, 0, 0.1, 0.052, w + 1.28, d + 0.66);
    } else {
      // Headboard wall: walnut wainscot with a brass cap, a soft plaster centre, fluted walnut slat
      // panels either side, and warm LED coves along the ceiling edge, the panel tops and behind the slats.
      const glowLine = mat("#ffb860", "glow");
      const washAdd = (rgb, a = 1) =>
        new THREE.MeshBasicMaterial({
          map: glowTexture(THREE, rgb),
          transparent: true,
          opacity: a,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
      f.b(0, back, 0.08, full, 4.07, 0.15, wood);
      f.b(0, back + 0.04, 4.14, full, 0.075, 0.24, brass);
      f.b(0, back + 0.03, 4.235, full - 0.06, 0.022, 0.05, glowLine);
      f.b(0, back + 0.0, 4.22, 4.9, 4.95, 0.05, mat("#dccaa8", "paint"));
      for (const sd of [-1, 1]) {
        const cu = sd * 3.2;
        f.b(cu, back + 0.015, 4.22, 1.64, 4.95, 0.05, mat("#2c1a10", "walnut"));
        for (let i = 0; i < 11; i++)
          f.b(
            cu + (i - 5) * 0.145,
            back + 0.085,
            4.22,
            0.1,
            4.95,
            0.08,
            i % 2 ? walnut : wood,
            0,
            0.014,
          );
        f.b(sd * 2.42, back + 0.03, 4.22, 0.035, 4.95, 0.02, glowLine);
        f.b(sd * 3.2, back + 0.03, 9.1, 1.64, 0.035, 0.02, glowLine);
        f.b(sd * 2.1, back + 0.06, 4.6, 1.1, 4.2, 0.002, washAdd("255,160,70", 0.4));
        f.b(sd * 3.2, back + 0.15, 4.4, 2.0, 4.8, 0.002, washAdd("255,150,60", 0.3));
      }
      f.b(0, back + 0.03, 9.2, full, 0.04, 0.05, glowLine);
      f.b(0, back + 0.07, 8.3, full, 1.4, 0.002, washAdd("255,170,90", 0.45));
      landscape(frame(...f.p(0, back + 0.05), pi), 0, 4.72, 3.84, 2.28, 1);
      // Slim black picture light with its own warm glow on the painting.
      f.b(0, back + 0.12, 7.28, 0.14, 0.2, 0.05, lampBlack, 0, 0.01);
      f.b(0, back + 0.25, 7.36, 0.03, 0.03, 0.26, lampBlack);
      f.b(0, back + 0.37, 7.32, 1.9, 0.06, 0.09, lampBlack, 0, 0.02);
      f.b(0, back + 0.37, 7.31, 1.8, 0.012, 0.05, mat("#fff0d8", "glow"));
      f.b(0, back + 0.15, 6.0, 3.6, 1.4, 0.002, washAdd("255,185,110", 0.25));
      for (let i = 0; i < 3; i++)
        rounded(f, (i - 1) * (w / 3), head + 0.01, 1.64, w / 3 - 0.028, 2.22, 0.23, accent, 0.105);
    }
    if (headType === 0) {
      // Padded navy panels, contrast welts and folded linen.
      for (let i = -1; i <= 1; i++) {
        const x = (i * w) / 3;
        rounded(f, x, head + 0.146, 1.617, w / 3 - 0.027, 2.276, 0.165, accent, 0.081);
        for (const side of [-1, 1])
          piping(
            f,
            [
              [x + side * 0.734, 1.76, head + 0.231],
              [x + side * 0.734, 3.746, head + 0.231],
            ],
            0.009,
            cord,
          );
      }
      for (const side of [-1, 1]) {
        scatter(
          f,
          side * 1.163,
          head + 0.67,
          2.375,
          2.184,
          1.364,
          0.688,
          cream,
          side * 0.055,
          -0.257,
        );
        scatter(
          f,
          side * 1.062,
          head + 1.219,
          2.168,
          1.267,
          1.019,
          0.533,
          accent,
          -side * 0.1,
          -0.18,
        );
      }
      scatter(f, 0, head + 1.721, 2.1, 1.487, 0.658, 0.412, saddle, 0.034, -0.12);
      contact(f, 0, 0.1, 0.052, w + 1.22, d + 0.62);
    }
    f.block(0, 0, w + 0.1, d + 0.1);
    for (const side of [-1, 1])
      if (headType === 2) f.block(side * (w * 0.5 + 0.76), head + 0.28, 1.18, 1.18);
      else (headType === 0 ? bedsideDrum : bedside)(f, side * (w * 0.5 + 0.76), head + 0.28, side);
  }
  function wardrobe(f, w, h, finish) {
    const d = 1.92,
      n = Math.ceil(w / 1.75);
    f.b(0, 0, 0.06, w, h, d, finish);
    f.block(0, 0, w, d);
    for (let i = 0; i < n; i++) {
      const u = (i - (n - 1) / 2) * (w / n);
      f.b(u, d * 0.5, 0.17, w / n - 0.045, h - 0.24, 0.09, finish, 0, 0.034);
      f.b(u + (w / n) * 0.27, d * 0.5 + 0.072, 3.2, 0.032, 1.72, 0.045, brass);
    }
  }
  bed(frame(380, 383, pi / 2), 5.12, 6.48, sage, ash, 1);
  wardrobe(frame(340, 215), 3.8, 8.5, ash);
  bed(frame(757, 338, -pi / 2), 5.48, 6.46, moss, walnut, 2);
  wardrobe(frame(789, 168), 4.0, 8.5, timber);
  bed(frame(981, 705, pi), 5.12, 6.34, mat("#33496a", "linen"), walnut, 0);
  wardrobe(frame(1132, 731, -pi / 2), 4.38, 8.45, walnut);
  // Guest bedroom feature wall: matte navy panel, warm LED cove strips, a large glowing wing emblem,
  // five framed noir posters and a floating walnut shelf with a small collection. All art is original.
  const comicWall = frame(794.6, 712, pi / 2);
  const wallNavy = mat("#172140", "linen");
  const comicGlow = mat("#ff9d3d", "glow");
  const warmCove = new THREE.MeshBasicMaterial({
    map: glowTexture(THREE, "255,130,40"),
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  comicWall.b(0, 0.02, 0.0, 6.7, 9.5, 0.04, wallNavy);
  // Cove strips along the top, the bottom and under the shelf, each with a soft wash on the wall.
  comicWall.b(0, 0.05, 9.12, 6.3, 0.04, 0.02, comicGlow);
  comicWall.b(0, 0.05, 0.16, 6.3, 0.04, 0.02, comicGlow);
  comicWall.b(0, 0.046, 8.55, 6.3, 1.1, 0.002, warmCove);
  comicWall.b(0, 0.046, -0.15, 6.3, 1.0, 0.002, warmCove);
  // The five framed prints are the straightened photos of the supplied reference.
  const prints = [
    ["a", -2.2, 5.6, 1.6, 2.28],
    ["b", 2.28, 5.75, 1.6, 2.45],
    ["c", -2.08, 3.04, 1.67, 2.22],
    ["d", 0, 3.02, 1.72, 2.33],
    ["e", 2.14, 3.0, 1.8, 2.4],
  ];
  const frameBlack = mat("#0a0b0f", "metal");
  for (const [key, u, y, pw, ph] of prints) {
    const paper = new THREE.MeshStandardMaterial({
      map: posters[key],
      roughness: 0.55,
      metalness: 0,
    });
    comicWall.b(u, 0.07, y - 0.06, pw + 0.12, ph + 0.12, 0.07, frameBlack, 0, 0.012);
    comicWall.b(u, 0.108, y, pw, ph, 0.012, paper);
  }
  // Glowing wing emblem between the two upper posters.
  const emblemTex = wingEmblemTexture(THREE, 1200, 520);
  const emblem = new THREE.MeshStandardMaterial({
    map: emblemTex,
    emissiveMap: emblemTex,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 1.5,
    transparent: true,
    alphaTest: 0.02,
    roughness: 0.7,
    metalness: 0,
  });
  comicWall.b(
    0,
    0.095,
    6.35,
    5.0,
    2.4,
    0.003,
    new THREE.MeshBasicMaterial({
      map: glowTexture(THREE, "255,150,60"),
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  comicWall.b(0, 0.12, 6.45, 2.5, 1.08, 0.01, emblem);
  // Floating walnut shelf: a thick, softly rounded slab with a warm LED strip glowing under it.
  const shelfY = 1.7,
    shelfT = 0.2,
    top = shelfY + shelfT;
  comicWall.b(0, 0.35, shelfY, 6.2, shelfT, 0.7, walnut, 0, 0.035);
  comicWall.b(0, 0.35, shelfY - 0.012, 5.9, 0.012, 0.52, comicGlow);
  comicWall.b(0, 0.046, 0.5, 6.3, 1.25, 0.002, warmCove);
  comicWall.b(0, 0.05, shelfY - 0.62, 5.8, 0.6, 0.002, warmCove);
  comicWall.b(
    0,
    0.05,
    shelfY - 0.28,
    5.6,
    0.3,
    0.002,
    new THREE.MeshBasicMaterial({
      map: glowTexture(THREE, "255,128,36"),
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  // Shared small shapes. A mesh placed with frame.mesh keeps its centre at the given height, and
  // local x runs along the wall, z out from it.
  const place = (geo, m, u, v, y, rx = 0, ry = 0, rz = 0) => {
    const o = comicWall.mesh(geo, m, u, v, y);
    o.rotation.order = "YXZ";
    o.rotation.set(rx, o.rotation.y + ry, rz);
    return o;
  };
  const leafGeo = new THREE.SphereGeometry(0.5, 12, 8);
  const leafMats = [mat("#2f6a3a"), mat("#3f8147"), mat("#58a05a"), mat("#7fb36a")];
  const leafDark = leafMats[0];
  let seed = 11;
  const rnd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const addLeaf = (u, v, y, len, rx, ry, rz) => {
    const o = place(leafGeo, leafMats[Math.floor(rnd() * 4)], u, v, y, rx, ry, rz);
    o.scale.set(len, len * 0.1, len * 0.72);
    // Pointed tip: narrow the far end by squeezing the leaf after tilting.
    return o;
  };
  // Pothos: a white ribbed pot, a dense crown of leaves and three long vines draping over the front.
  const wallPot = mat("#efe8d8", "ceramic");
  const potU = -2.5,
    potV = 0.34;
  comicWall.c(potU, potV, top, 0.2, 0.15, 0.3, wallPot);
  comicWall.c(potU, potV, top + 0.28, 0.225, 0.2, 0.05, wallPot);
  comicWall.c(potU, potV, top + 0.31, 0.19, 0.19, 0.02, soil);
  for (let i = 0; i < 34; i++) {
    const a = rnd() * Math.PI * 2,
      r = 0.05 + rnd() * 0.2,
      h = 0.18 + rnd() * 0.36;
    addLeaf(
      potU + Math.cos(a) * r,
      potV + Math.sin(a) * r * 0.8,
      top + 0.34 + h,
      0.2 + rnd() * 0.13,
      (rnd() - 0.5) * 1.2,
      rnd() * 6.28,
      (rnd() - 0.5) * 1.1,
    );
  }
  const vines = [
    // [start u, v at the shelf lip, length, sway]
    [potU - 0.1, 0.8, 1.15, -0.05],
    [potU + 0.12, 0.82, 0.8, 0.06],
  ];
  for (const [vu, vv, len, sway] of vines) {
    // Stem from the pot rim over the shelf lip, then down the front.
    comicWall.l(
      potU + (vu - potU) * 0.4,
      potV + 0.1,
      top + 0.36,
      vu,
      vv,
      top + 0.02,
      0.011,
      leafDark,
    );
    comicWall.l(vu, vv, top + 0.02, vu + sway, vv + 0.04, top - 0.2 - len, 0.011, leafDark);
    const n = Math.round(len / 0.13) + 2;
    for (let k = 0; k < n; k++) {
      const t = k / n,
        yy = top - 0.04 - t * (len + 0.2),
        uu = vu + sway * t + (k % 2 ? 0.07 : -0.07),
        vz = vv + 0.04 + (k % 2 ? 0.03 : -0.01);
      addLeaf(uu, vz, yy, 0.17 + rnd() * 0.08, 1.2 + rnd() * 0.3, rnd() * 6.28, k % 2 ? 0.7 : -0.7);
    }
  }
  // Books: a row of varied spines with gold bands and small title labels, then a flat stack.
  const bookCols = [
    "#1b2748",
    "#6a1f2c",
    "#1c4a3c",
    "#c79b3b",
    "#222530",
    "#d9cfb9",
    "#3a2418",
    "#2a3f63",
  ];
  const bookDims = [
    [0.1, 0.9],
    [0.13, 0.78],
    [0.08, 0.95],
    [0.11, 0.7],
    [0.09, 0.86],
    [0.12, 0.74],
    [0.1, 0.9],
    [0.08, 0.66],
  ];
  let bu = -1.78;
  bookDims.forEach(([bw, bh], i) => {
    const col = bookCols[i % bookCols.length];
    comicWall.b(bu + bw / 2, 0.36, top, bw, bh, 0.46, mat(col, "linen"), 0, 0.012);
    const fz = 0.36 + 0.231;
    comicWall.b(bu + bw / 2, fz, top + bh * 0.8, bw + 0.004, 0.022, 0.006, brass);
    comicWall.b(bu + bw / 2, fz, top + bh * 0.22, bw + 0.004, 0.014, 0.006, brass);
    comicWall.b(
      bu + bw / 2,
      fz,
      top + bh * 0.46,
      bw * 0.55,
      bh * 0.22,
      0.006,
      mat(i % 3 === 1 ? "#14161c" : "#efe6d2", "linen"),
    );
    bu += bw + 0.008;
  });
  // The last book leans against the row.
  const lean = comicWall.b(
    bu + 0.14,
    0.36,
    top + 0.02,
    0.09,
    0.8,
    0.44,
    mat("#7a3a22", "linen"),
    0,
    0.012,
  );
  lean.rotation.z = -0.2;
  const stackU = -0.6;
  [
    ["#222530", 1.0, 0.07],
    ["#6a1f2c", 0.9, 0.06],
    ["#d9cfb9", 0.8, 0.055],
  ].forEach(([col, bw, bt], i) => {
    const y0 = top + [0, 0.07, 0.13][i];
    comicWall.b(
      stackU + (i - 1) * 0.015,
      0.36,
      y0,
      bw * 0.68,
      bt,
      0.46,
      mat(col, "linen"),
      (i - 1) * 0.05,
      0.01,
    );
  });
  comicWall.c(stackU, 0.36, top + 0.19, 0.045, 0.06, 0.07, brass);
  // Sports-car model: a smooth black wedge with a glass cabin, rimmed wheels and lit head and tail lamps.
  const carU = 0.72,
    carV = 0.38,
    carBase = top + 0.035;
  const carPaint = new THREE.MeshStandardMaterial({
    color: "#0b0c10",
    metalness: 0.9,
    roughness: 0.2,
  });
  const carGlass = new THREE.MeshStandardMaterial({
    color: "#10141c",
    metalness: 0.5,
    roughness: 0.08,
  });
  const plinth = mat("#14151a", "stone");
  comicWall.b(carU, carV, top, 1.82, 0.035, 0.52, plinth, 0, 0.012);
  const bodyPts = new THREE.SplineCurve(
    [
      [-0.78, 0.07],
      [-0.79, 0.14],
      [-0.7, 0.2],
      [-0.45, 0.225],
      [-0.05, 0.235],
      [0.4, 0.21],
      [0.66, 0.165],
      [0.8, 0.12],
      [0.82, 0.07],
    ].map(([x, y]) => new THREE.Vector2(x, y)),
  ).getPoints(60);
  const bodyShape = new THREE.Shape(bodyPts);
  const bodyGeo = new THREE.ExtrudeGeometry(bodyShape, {
    depth: 0.34,
    bevelEnabled: true,
    bevelThickness: 0.035,
    bevelSize: 0.03,
    bevelSegments: 4,
    curveSegments: 1,
  });
  bodyGeo.translate(0, 0, -0.17);
  place(bodyGeo, carPaint, carU, carV, carBase);
  const cabPts = new THREE.SplineCurve(
    [
      [-0.42, 0.225],
      [-0.28, 0.31],
      [-0.06, 0.34],
      [0.12, 0.325],
      [0.34, 0.225],
    ].map(([x, y]) => new THREE.Vector2(x, y)),
  ).getPoints(30);
  const cabGeo = new THREE.ExtrudeGeometry(new THREE.Shape(cabPts), {
    depth: 0.27,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.02,
    bevelSegments: 3,
    curveSegments: 1,
  });
  cabGeo.translate(0, 0, -0.135);
  place(cabGeo, carGlass, carU, carV, carBase);
  const roofGeo = new THREE.ExtrudeGeometry(
    new THREE.Shape(
      new THREE.SplineCurve(
        [
          [-0.3, 0.3],
          [-0.06, 0.348],
          [0.12, 0.332],
          [0.2, 0.3],
        ].map(([x, y]) => new THREE.Vector2(x, y)),
      ).getPoints(20),
    ),
    {
      depth: 0.2,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.015,
      bevelSegments: 2,
      curveSegments: 1,
    },
  );
  roofGeo.translate(0, 0, -0.1);
  place(roofGeo, carPaint, carU, carV, carBase);
  const tireGeo = new THREE.CylinderGeometry(0.1, 0.1, 0.075, 24);
  const rimGeo = new THREE.CylinderGeometry(0.062, 0.062, 0.082, 20);
  const tire = mat("#08080a"),
    rim = mat("#c9ccd3", "metal");
  for (const du of [-0.5, 0.52])
    for (const sv of [-1, 1]) {
      place(tireGeo, tire, carU + du, carV + sv * 0.2, carBase + 0.06, Math.PI / 2);
      place(rimGeo, rim, carU + du, carV + sv * 0.2, carBase + 0.06, Math.PI / 2);
    }
  const lamp = mat("#ffe2b0", "glow"),
    tail = mat("#ff3b2a", "glow");
  for (const sv of [-1, 1]) {
    comicWall.b(carU + 0.84, carV + sv * 0.12, carBase + 0.09, 0.02, 0.025, 0.08, lamp);
    comicWall.b(carU - 0.85, carV + sv * 0.11, carBase + 0.13, 0.02, 0.025, 0.1, tail);
  }
  // Moon lamp: a smooth glowing sphere resting in a slim black stand.
  const moonMap = moonTexture(THREE, 512);
  const moon = new THREE.MeshStandardMaterial({
    map: moonMap,
    emissiveMap: moonMap,
    emissive: new THREE.Color(0xffc274),
    emissiveIntensity: 0.62,
    roughness: 0.85,
  });
  const moonU = 2.3,
    moonR = 0.34,
    standH = 0.1;
  const stand = mat("#0b0c10", "metal");
  comicWall.c(moonU, carV, top, 0.2, 0.22, 0.03, stand);
  comicWall.c(moonU, carV, top + 0.03, 0.11, 0.17, standH, stand);
  const sphere = place(
    new THREE.SphereGeometry(moonR, 64, 40),
    moon,
    moonU,
    carV,
    top + standH + moonR * 0.92,
  );
  sphere.rotation.set(0.3, 0.8, 0);
  comicWall.b(
    moonU,
    0.12,
    top + standH + moonR * 0.92 - 0.9,
    1.8,
    1.8,
    0.003,
    new THREE.MeshBasicMaterial({
      map: glowTexture(THREE, "255,200,120"),
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  // ---- Guest bedroom entrance wall: floating shelves, four lit posters and a camera shelf. ----
  {
    const w = frame(743, 623.4, pi);
    const dark = mat("#111217", "metal");
    const goldM = mat("#d6b05c", "metal");
    const ink = mat("#0b0c10", "metal");
    const wash = (rgb, opacity = 1) =>
      new THREE.MeshBasicMaterial({
        map: glowTexture(THREE, rgb),
        transparent: true,
        opacity,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
    const rngE = makeSeeded(77);
    const put = (geo, m, u, v, y, rx = 0, ry = 0, rz = 0) => {
      const o = w.mesh(geo, m, u, v, y);
      o.rotation.order = "YXZ";
      o.rotation.set(rx, o.rotation.y + ry, rz);
      return o;
    };
    const leafG = new THREE.SphereGeometry(0.5, 12, 8);
    const leaf2 = (u, v, y, len, rx, ry, rz) => {
      const o = put(leafG, leafMats[Math.floor(rngE() * 4)], u, v, y, rx, ry, rz);
      o.scale.set(len, len * 0.1, len * 0.72);
    };
    // A shelf with its LED line and the wall wash beneath it.
    const shelf = (y, width) => {
      w.b(0, 0.37, y, width, 0.13, 0.74, walnut, 0, 0.03);
      w.b(0, 0.66, y - 0.012, width - 0.25, 0.012, 0.045, comicGlow);
      w.b(0, 0.012, y - 1.05, width + 0.2, 1.05, 0.002, wash("255,150,60", 0.9));
    };
    const books = (u0, v, y, count, seed, maxH = 0.85) => {
      const r = makeSeeded(seed);
      const cols = [
        "#1b2748",
        "#6a1f2c",
        "#1c4a3c",
        "#c79b3b",
        "#222530",
        "#d9cfb9",
        "#3a2418",
        "#2a3f63",
        "#14161c",
      ];
      let u = u0;
      for (let i = 0; i < count; i++) {
        const bw = 0.07 + r() * 0.05,
          bh = maxH * (0.62 + r() * 0.38),
          col = cols[Math.floor(r() * cols.length)];
        w.b(u + bw / 2, v, y, bw, bh, 0.44, mat(col, "linen"), 0, 0.01);
        w.b(u + bw / 2, v + 0.225, y + bh * 0.78, bw + 0.004, 0.02, 0.006, goldM);
        w.b(u + bw / 2, v + 0.225, y + bh * 0.3, bw + 0.004, 0.012, 0.006, goldM);
        if (r() > 0.45)
          w.b(
            u + bw / 2,
            v + 0.225,
            y + bh * 0.5,
            bw * 0.6,
            bh * 0.14,
            0.006,
            mat("#efe6d2", "linen"),
          );
        u += bw + 0.006;
      }
      return u;
    };
    const flatBooks = (u, v, y, spec) => {
      let yy = y;
      spec.forEach(([col, bw, bt], i) => {
        w.b(
          u + (i % 2 ? 0.02 : -0.015),
          v,
          yy,
          bw,
          bt,
          0.34,
          mat(col, "linen"),
          (i - 1) * 0.08,
          0.01,
        );
        w.b(
          u + (i % 2 ? 0.02 : -0.015),
          v,
          yy + bt * 0.5,
          bw + 0.004,
          0.012,
          0.345,
          goldM,
          (i - 1) * 0.08,
        );
        yy += bt;
      });
      return yy;
    };

    // ---- Upper shelves ----
    const sA = 7.95,
      sB = 6.78;
    shelf(sA, 3.3);
    shelf(sB, 3.3);
    const tA = sA + 0.13,
      tB = sB + 0.13;
    // Pothos at the left of the top shelf, vines trailing down the wall edge.
    const potU = -1.3;
    w.c(potU, 0.36, tA, 0.17, 0.13, 0.26, mat("#efe8d8", "ceramic"));
    w.c(potU, 0.36, tA + 0.24, 0.19, 0.17, 0.04, mat("#efe8d8", "ceramic"));
    for (let i = 0; i < 30; i++) {
      const a = rngE() * 6.28,
        r = 0.04 + rngE() * 0.17;
      leaf2(
        potU + Math.cos(a) * r,
        0.36 + Math.sin(a) * r * 0.8,
        tA + 0.3 + rngE() * 0.34,
        0.18 + rngE() * 0.12,
        (rngE() - 0.5) * 1.2,
        rngE() * 6.28,
        (rngE() - 0.5) * 1.1,
      );
    }
    for (const [vu, vv, len] of [
      [-1.74, 0.5, 2.7],
      [-1.55, 0.62, 1.8],
      [-1.78, 0.3, 1.2],
    ]) {
      w.l(potU - 0.1, 0.36, tA + 0.3, vu, vv, tA - 0.05, 0.01, leafMats[0]);
      w.l(vu, vv, tA - 0.05, vu - 0.04, vv, tA - 0.05 - len, 0.01, leafMats[0]);
      const n = Math.round(len / 0.14);
      for (let k = 0; k < n; k++) {
        const t = k / n;
        leaf2(
          vu - 0.04 * t + (k % 2 ? 0.07 : -0.07),
          vv + (k % 2 ? 0.03 : -0.02),
          tA - 0.12 - t * len,
          0.17 + rngE() * 0.08,
          1.2 + rngE() * 0.3,
          rngE() * 6.28,
          k % 2 ? 0.7 : -0.7,
        );
      }
    }
    // Books and a flat stack, then the black and gold globe.
    const endBooks = books(-0.9, 0.4, tA, 7, 5);
    w.b(endBooks + 0.14, 0.4, tA, 0.09, 0.78, 0.4, mat("#7a3a22", "linen"), 0, 0.01).rotation.z =
      -0.2;
    flatBooks(0.42, 0.38, tA, [
      ["#222530", 0.62, 0.07],
      ["#6a1f2c", 0.55, 0.06],
    ]);
    const globeU = 1.12;
    w.c(globeU, 0.38, tA, 0.13, 0.15, 0.03, goldM);
    w.c(globeU, 0.38, tA + 0.03, 0.02, 0.02, 0.2, goldM);
    put(
      new THREE.TorusGeometry(0.39, 0.012, 8, 40, Math.PI),
      goldM,
      globeU,
      0.38,
      tA + 0.5,
    ).rotation.set(0, Math.PI / 2, Math.PI);
    put(
      new THREE.SphereGeometry(0.34, 48, 32),
      new THREE.MeshStandardMaterial({ map: globeTexture(THREE), roughness: 0.4, metalness: 0.25 }),
      globeU,
      0.38,
      tA + 0.5,
      0.35,
      0.8,
      0,
    );
    // Second shelf: standing books, a seated figurine and a small geometric lantern.
    books(-1.4, 0.4, tB, 8, 21, 0.78);
    const fU = 0.3,
      fV = 0.37;
    const figMat = mat("#0c0d11", "metal");
    w.e(fU, fV, tB + 0.07, 0.4, 0.14, 0.26, figMat);
    w.e(fU, fV, tB + 0.3, 0.2, 0.34, 0.15, figMat);
    w.e(fU, fV, tB + 0.52, 0.12, 0.14, 0.12, figMat);
    for (const s of [-1, 1])
      w.e(fU + s * 0.11, fV + 0.06, tB + 0.2, 0.06, 0.2, 0.08, figMat, s * 0.4);
    w.e(fU, fV + 0.09, tB + 0.14, 0.2, 0.06, 0.1, figMat);
    // Lantern: brass edges around a glass cube, with a glowing core.
    const lU = 1.05,
      lS = 0.34,
      lY = tB + 0.04;
    const corner = (sx, sy, sz) => {
      const x = (sx * lS) / 2,
        z = (sz * lS) / 2,
        c = Math.SQRT1_2;
      return [lU + (x - z) * c, 0.37 + (x + z) * c, lY + ((sy + 1) * lS) / 2];
    };
    const corners = [];
    for (const sx of [-1, 1])
      for (const sy of [-1, 1])
        for (const sz of [-1, 1]) corners.push([[sx, sy, sz], corner(sx, sy, sz)]);
    for (const [a, pa] of corners)
      for (const [b, pb] of corners) {
        const diff = (a[0] !== b[0]) + (a[1] !== b[1]) + (a[2] !== b[2]);
        if (diff === 1 && a[0] + a[1] * 2 + a[2] * 4 < b[0] + b[1] * 2 + b[2] * 4)
          w.l(...pa, ...pb, 0.007, goldM);
      }
    put(
      new THREE.BoxGeometry(lS, lS, lS),
      mat("#d8eef0", "glass"),
      lU,
      0.37,
      lY + lS / 2,
      0,
      Math.PI / 4,
      0,
    );
    w.e(lU, 0.37, lY + lS / 2, 0.12, 0.12, 0.12, mat("#ffd9a0", "glow"));
    halo(w, lU, 0.37, lY + lS / 2, 1.6);

    // ---- Four lit posters ----
    const frameBlack = mat("#08090c", "metal");
    const pw = 1.0,
      ph = 1.42,
      cols = [-0.62, 0.62],
      rows = [4.5, 2.85];
    let idx = 0;
    for (const y of rows)
      for (const u of cols) {
        const tex = motivationPoster(THREE, idx++);
        const paper = new THREE.MeshStandardMaterial({
          map: tex,
          emissiveMap: tex,
          emissive: new THREE.Color(0xffffff),
          emissiveIntensity: 0.28,
          roughness: 0.5,
          metalness: 0,
        });
        w.b(u, 0.05, y - 0.05, pw + 0.1, ph + 0.1, 0.06, frameBlack, 0, 0.012);
        w.b(u, 0.083, y, pw, ph, 0.012, paper);
      }
    // Two slim black picture lights over the top row.
    for (const u of cols) {
      w.b(u, 0.04, 6.1, 0.12, 0.2, 0.05, ink, 0, 0.01);
      w.b(u, 0.14, 6.22, 0.03, 0.03, 0.22, ink);
      w.b(u, 0.27, 6.18, 0.84, 0.06, 0.1, ink, 0, 0.02);
      w.b(u, 0.27, 6.158, 0.76, 0.012, 0.05, mat("#fff0d8", "glow"));
      w.b(u, 0.095, 4.6, 1.2, 1.6, 0.002, wash("255,170,90", 0.5));
    }

    // ---- Lower shelf: books, a vintage camera, an Edison lamp and a small plant ----
    const sC = 1.78;
    shelf(sC, 3.3);
    w.b(0, 0.012, 0.3, 4.0, 0.002, 1.4, wash("255,160,70", 0.5));
    const tC = sC + 0.13;
    const bEnd = books(-1.5, 0.4, tC, 7, 33, 0.72);
    w.b(bEnd + 0.12, 0.4, tC, 0.08, 0.7, 0.4, mat("#2a3f63", "linen"), 0, 0.01).rotation.z = -0.18;
    // Camera on a flat book.
    const cU = -0.32;
    flatBooks(cU, 0.38, tC, [["#d9cfb9", 0.62, 0.07]]);
    const camY = tC + 0.075;
    w.b(cU, 0.38, camY, 0.46, 0.15, 0.2, mat("#16171b", "metal"), 0, 0.02);
    w.b(cU, 0.38, camY + 0.15, 0.46, 0.07, 0.2, mat("#c9ccd3", "metal"), 0, 0.02);
    w.b(cU - 0.14, 0.38, camY + 0.22, 0.05, 0.05, 0.05, goldM);
    w.b(cU + 0.12, 0.38, camY + 0.22, 0.08, 0.04, 0.05, mat("#c9ccd3", "metal"));
    put(
      new THREE.CylinderGeometry(0.075, 0.085, 0.1, 28),
      mat("#0b0c0f", "metal"),
      cU + 0.03,
      0.5,
      camY + 0.12,
      Math.PI / 2,
    );
    put(
      new THREE.CylinderGeometry(0.052, 0.052, 0.104, 24),
      mat("#233140", "glass"),
      cU + 0.03,
      0.5,
      camY + 0.12,
      Math.PI / 2,
    );
    // Edison lamp with an amber filament bulb.
    const eU = 0.5;
    w.c(eU, 0.38, tC, 0.1, 0.12, 0.08, ink);
    w.c(eU, 0.38, tC + 0.08, 0.03, 0.03, 0.14, goldM);
    w.c(eU, 0.38, tC + 0.22, 0.05, 0.05, 0.05, goldM);
    const bulb = new THREE.MeshStandardMaterial({
      color: 0xffd9a0,
      emissive: 0xffa43a,
      emissiveIntensity: 2.0,
      roughness: 0.3,
      transparent: true,
      opacity: 0.92,
    });
    w.e(eU, 0.38, tC + 0.43, 0.2, 0.34, 0.2, bulb);
    w.c(eU, 0.38, tC + 0.32, 0.008, 0.008, 0.22, mat("#fff3d0", "glow"));
    halo(w, eU, 0.38, tC + 0.45, 1.5);
    // Small round plant.
    const pU = 1.2;
    w.c(pU, 0.38, tC, 0.13, 0.1, 0.2, mat("#efe8d8", "ceramic"));
    for (let i = 0; i < 20; i++) {
      const a = rngE() * 6.28,
        r = 0.02 + rngE() * 0.12;
      leaf2(
        pU + Math.cos(a) * r,
        0.38 + Math.sin(a) * r,
        tC + 0.22 + rngE() * 0.22,
        0.17 + rngE() * 0.1,
        (rngE() - 0.5) * 1.2,
        rngE() * 6.28,
        (rngE() - 0.5) * 1.1,
      );
    }
    w.block(0, 0.37, 3.6, 0.75);
    light(...w.p(0, 1.4), 5.4, 12, "#ffd2a0");
  }
  light(...comicWall.p(0, 1.3), 7.2, 10, "#ffcf9a");
  light(...comicWall.p(1.4, 1.2), 5.8, 8, "#ffe3bd");
  // Narrow wall-mounted dressing consoles keep the bedside paths open.
  for (const [x, z, a, w] of [
    [542, 360, -pi / 2, 3.52],
    [568, 352, pi / 2, 4.1],
  ]) {
    const f = frame(x, z, a);
    rounded(f, 0, 0.22, 2.45, w, 0.5, 0.66, oak, 0.07);
    f.b(0, 0.04, 3.12, w * 0.56, 2.67, 0.08, brass, 0, 0.04);
    f.b(0, 0.094, 3.18, w * 0.56 - 0.1, 2.55, 0.03, mirror, 0, 0.014);
    f.mesh(
      new THREE.PlaneGeometry(w * 0.56 - 0.13, 2.52),
      mirror,
      0,
      0.11,
      4.455,
    ).userData.mirrorFace = true;
  }
  // Kitchen frames retain the plan coordinates, including the return at the
  // utility door. Heights are referenced to the finished floor.
  const west = frame(186, 969, pi / 2),
    south = frame(281, 1044, pi),
    east = frame(330, 838, -pi / 2);
  const lacquer = mat("#b4ac9c").clone();
  lacquer.roughness = 0.4;
  const warmStrip = mat("#fff1d2", "glow");
  const quartz = washedStone(false);
  const nickel = mat("#a59e91", "metal");
  const enamel = mat("#23241f");
  const porcelain = mat("#f4ebda", "ceramic");
  function cabinet(f, w, d) {
    f.block(0, 0, w, d);
    f.b(0, -0.055, 0.02, w - 0.115, 0.32, d - 0.22, enamel);
    f.b(0, 0, 0.336, w, 1.81, d - 0.08, walnut);
    f.b(0, d / 2 - 0.062, 2.13, w, 0.69, 0.04, walnut);
    f.b(0, -d / 2 + 0.04, 2.13, w, 0.69, 0.04, walnut);
    f.b(0, d / 2 - 0.036, 2.763, w, 0.022, 0.032, bronze);
    f.b(0, -d / 2 + 0.027, 2.95, w, 2.35, 0.064, quartz);
    f.b(0, -d / 2 + 0.07, 2.95, w, 0.078, 0.055, travertine);
    contact(f, 0, d / 2 - 0.08, 0.026, w * 1.26, 0.95);
  }
  function front(f, x, z, w, drawers = false) {
    const cuts = drawers ? [0.35, 1.335, 2.25, 2.74] : [0.35, 2.74];
    for (let i = 1; i < cuts.length; i++) {
      const y = cuts[i - 1],
        h = cuts[i] - y - 0.032;
      rounded(f, x, z, y, w - 0.023, h, 0.08, timber, 0.012);
      f.b(x, z + 0.041, y + h - 0.06, w - 0.065, 0.014, 0.018, bronze);
    }
  }
  function upper(f, x, z, w, n) {
    f.b(x, z, 5.27, w, 3.19, 1.01, walnut);
    for (let i = 0; i < n; i++)
      rounded(
        f,
        x + w * ((i + 0.5) / n - 0.5),
        z + 0.527,
        5.248,
        w / n - 0.017,
        3.2,
        0.069,
        lacquer,
        0.012,
      );
    f.b(x, z + 0.362, 5.248, w - 0.08, 0.023, 0.064, warmStrip);
    f.b(x, z + 0.534, 8.461, w, 0.031, 0.056, bronze);
  }
  cabinet(west, 7.52, 1.82);
  cabinet(south, 6.15, 1.67);
  cabinet(east, 5.03, 1.61);
  slab(west, 0, 0, 2.81, 7.52, 0.14, 1.99, travertine, true);
  slab(south, 0.027, 0, 2.81, 6.08, 0.14, 1.83, travertine, true);
  for (const x of [-2.05, 0, 2.05]) front(south, x, 0.835, 2.05, true);
  for (const x of [-1.68, 0, 1.68]) front(east, x, 0.805, 1.68);
  front(west, -1.515, 0.91, 1.51, true);
  front(west, -0.044, 0.91, 1.425, true);
  front(west, 3.38, 0.91, 0.743);
  upper(east, 0, -0.337, 5.02, 3);
  upper(west, -1.36, -0.386, 3.89, 2);
  upper(west, 3.38, -0.386, 0.74, 1);
  // Blind corner return, behind the last sliding front.
  const corner = frame(189.5, 1057.5, pi);
  upper(corner, 0, 0, 1.43, 1);
  corner.b(0, -0.449, 2.95, 1.45, 2.32, 0.066, quartz);
  // A recessed drinks niche framed by full-height cupboards.
  for (const side of [-1, 1]) upper(south, side * 2.046, -0.343, 2.018, 1);
  south.b(0, -0.766, 5.27, 2.09, 3.19, 0.078, timber);
  for (const y of [5.27, 6.78, 8.365]) {
    rounded(south, 0, -0.328, y, 2.096, 0.09, 0.997, timber, 0.012);
    south.b(0, 0.045, y - 0.019, 2.0, 0.021, 0.053, warmStrip);
  }
  for (const x of [-0.63, 0, 0.63]) {
    turned(
      south,
      x,
      -0.23,
      5.36,
      [
        [0, 0],
        [0.146, 0],
        [0.193, 0.32],
        [0.18, 0.326],
        [0.139, 0.04],
        [0, 0.04],
      ],
      porcelain,
    );
    south.mesh(new THREE.TorusGeometry(0.087, 0.017, 8, 20), porcelain, x + 0.177, -0.23, 5.526);
    vase(south, x, -0.29, 6.87, 0.18, x === 0 ? 0.85 : 0.54, x === 0 ? clay : china);
  }
  // Four mitred sections surround a real cutout. The drain sits below the lip.
  const sx = 0.71;
  for (const side of [-1, 1]) {
    const edge = side * 2.515,
      inset = sx + side * 0.864;
    slab(east, (edge + inset) / 2, 0, 2.81, Math.abs(edge - inset), 0.14, 1.768, travertine, true);
    slab(east, sx, side * 0.703, 2.81, 1.728, 0.14, 0.362, travertine, true);
    east.b(sx + side * 0.854, 0, 2.32, 0.02, 0.61, 1.047, nickel);
    east.b(sx, side * 0.515, 2.32, 1.694, 0.61, 0.02, nickel);
  }
  rounded(east, sx, 0, 2.294, 1.718, 0.04, 1.045, nickel, 0.016);
  east.c(sx, -0.13, 2.335, 0.121, 0.121, 0.011, iron);
  east.c(sx, -0.13, 2.346, 0.089, 0.089, 0.01, nickel);
  const spout = [
    [sx, 2.95, -0.645],
    [sx, 3.69, -0.645],
  ];
  for (let i = 0; i <= 20; i++) {
    const a = (i * pi) / 20;
    spout.push([sx, 3.75 + 0.321 * Math.sin(a), -0.324 - 0.321 * Math.cos(a)]);
  }
  spout.push([sx, 3.615, -0.003]);
  piping(east, spout, 0.041, bronze);
  east.c(sx, -0.645, 2.95, 0.081, 0.086, 0.34, bronze);
  east.c(sx, -0.003, 3.597, 0.054, 0.054, 0.154, bronze);
  east.l(sx, -0.645, 3.18, sx + 0.23, -0.645, 3.18, 0.028, bronze);
  east.l(sx + 0.23, -0.645, 3.18, sx + 0.23, -0.645, 3.44, 0.019, bronze);
  // Compact espresso station occupies the free worktop beside the sink.
  const coffee = frame(330, 804, -pi / 2);
  rounded(coffee, 0, -0.426, 2.95, 1.02, 1.212, 0.535, enamel, 0.058);
  rounded(coffee, 0, 0.012, 2.95, 1.032, 0.137, 1.156, nickel, 0.04);
  rounded(coffee, 0, 0.023, 3.826, 1.046, 0.36, 1.072, enamel, 0.065);
  coffee.b(0, 0.564, 3.871, 0.904, 0.244, 0.023, bronze, 0, 0.011);
  for (const x of [-0.323, 0.323]) {
    coffee.l(x, 0.573, 3.99, x, 0.644, 3.99, 0.071, nickel);
    coffee.e(x, 0.646, 4.019, 0.01, 0.037, 0.006, china);
  }
  for (let i = -5; i <= 5; i++) coffee.b(i * 0.078, 0.236, 3.087, 0.034, 0.008, 0.51, iron);
  coffee.c(0, 0.252, 3.731, 0.176, 0.139, 0.107, nickel);
  coffee.c(0, 0.252, 3.654, 0.035, 0.033, 0.079, iron);
  turned(
    coffee,
    0,
    0.255,
    3.095,
    [
      [0, 0],
      [0.11, 0],
      [0.15, 0.24],
      [0.136, 0.24],
      [0.095, 0.042],
      [0, 0.042],
    ],
    china,
  );
  coffee.mesh(new THREE.TorusGeometry(0.077, 0.017, 8, 20), china, 0.153, 0.255, 3.217);
  coffee.c(0, 0.255, 3.287, 0.126, 0.124, 0.006, walnut);
  // Flush induction hob above a built-in oven.
  const cook = frame(186, 925, pi / 2);
  rounded(cook, 0, 0, 2.951, 2.281, 0.044, 1.514, smoked, 0.019);
  for (const x of [-0.537, 0.537])
    for (const z of [-0.346, 0.315]) {
      const r = x * z < 0 ? 0.269 : 0.223;
      cook.mesh(new THREE.TorusGeometry(r, 0.006, 6, 48).rotateX(pi / 2), steel, x, z, 2.998);
      cook.b(x, z, 2.996, 0.097, 0.004, 0.008, steel);
      cook.b(x, z, 2.996, 0.008, 0.004, 0.097, steel);
    }
  rounded(cook, 0, 0.928, 0.35, 2.296, 2.371, 0.098, enamel, 0.026);
  rounded(cook, 0, 0.987, 0.529, 2.172, 1.49, 0.048, smoked, 0.022);
  cook.b(0, 1.012, 2.25, 2.235, 0.395, 0.028, iron);
  for (const side of [-1, 1]) {
    cook.l(side * 0.827, 1.024, 2.457, side * 0.827, 1.115, 2.457, 0.097, nickel);
    cook.l(side * 0.923, 0.979, 2.124, side * 0.923, 1.152, 2.124, 0.029, nickel);
  }
  cook.l(-1.008, 1.152, 2.124, 1.008, 1.152, 2.124, 0.037, nickel);
  for (let i = -2; i <= 2; i++) cook.e(i * 0.085, 1.031, 2.448, 0.021, 0.021, 0.01, warmStrip);
  rounded(cook, 0, -0.166, 5.49, 2.37, 0.157, 1.41, iron, 0.035);
  cook.b(0, -0.435, 5.647, 1.114, 2.805, 0.783, lacquer);
  cook.b(0, 0.542, 5.504, 2.32, 0.019, 0.013, bronze);
  for (const x of [-0.828, 0.828]) cook.c(x, 0.23, 5.476, 0.086, 0.086, 0.015, warmStrip);
  // Refrigeration tower and the matching floor-to-ceiling pantry return.
  const fridge = frame(185, 806, pi / 2);
  fridge.block(0, 0, 2.68, 1.88);
  // Freestanding champagne-steel French doors with black seals and bottom freezer.
  const satin = new THREE.MeshStandardMaterial({
    color: 0xc0b6a8,
    metalness: 0.68,
    roughness: 0.32,
    envMapIntensity: 1.53,
  });
  // Fine machining lines break up broad highlights without colouring the steel.
  const grain = new Uint8Array(512);
  const grainRandom = makeSeeded(370);
  for (let i = 0; i < grain.length; i++) grain[i] = 183 + grainRandom() * 70;
  const grainMap = new THREE.DataTexture(grain, 1, 512, THREE.RedFormat);
  grainMap.minFilter = grainMap.magFilter = THREE.LinearFilter;
  grainMap.needsUpdate = true;
  satin.bumpMap = grainMap;
  satin.bumpScale = 0.0022;
  const frost = new THREE.MeshStandardMaterial({
    color: 0xbee7fb,
    emissive: 0x86d1f9,
    emissiveIntensity: 1.3,
  });
  rounded(fridge, 0, 0, 0.04, 2.665, 6.541, 1.835, iron, 0.083);
  fridge.b(0, 0, 6.615, 2.688, 1.829, 1.856, walnut);
  for (const sign of [-1, 1]) {
    const x = sign * 0.669;
    rounded(fridge, x, 0.998, 2.235, 1.301, 4.311, 0.227, satin, 0.061);
    rounded(fridge, x, 0.966, 6.647, 1.307, 1.764, 0.091, lacquer, 0.012);
    const edge = sign * 0.145;
    for (const y of [2.715, 5.594]) fridge.l(edge, 1.11, y, edge, 1.257, y, 0.041, bronze);
    fridge.l(edge, 1.257, 2.612, edge, 1.257, 5.697, 0.037, nickel);
  }
  rounded(fridge, 0, 1, 0.224, 2.631, 1.955, 0.233, satin, 0.059);
  for (const x of [-1, 1]) fridge.l(x, 1.11, 1.94, x, 1.26, 1.94, 0.039, bronze);
  fridge.l(-1.113, 1.26, 1.94, 1.113, 1.26, 1.94, 0.038, nickel);
  for (let i = 0; i < 3; i++) fridge.b(0, 0.927, 0.073 + 0.045 * i, 2.372, 0.013, 0.029, lampBlack);
  rounded(fridge, -0.755, 1.12, 3.109, 0.871, 1.854, 0.069, smoked, 0.034);
  rounded(fridge, -0.755, 1.158, 3.213, 0.76, 1.157, 0.02, lampBlack, 0.009);
  for (const sign of [-1, 1])
    fridge.b(-0.755 + sign * 0.387, 1.196, 3.175, 0.037, 1.214, 0.113, iron);
  fridge.b(-0.755, 1.234, 3.159, 0.811, 0.057, 0.238, nickel, 0, 0.021);
  fridge.b(-0.755, 1.219, 4.34, 0.811, 0.072, 0.18, iron);
  fridge.c(-0.755, 1.241, 4.248, 0.045, 0.067, 0.102, nickel);
  fridge.b(-0.755, 1.252, 4.316, 0.368, 0.015, 0.025, frost);
  const readout = document.createElement("canvas");
  readout.width = 384;
  readout.height = 96;
  const dial = readout.getContext("2d");
  dial.fillStyle = "#11161b";
  dial.fillRect(0, 0, 384, 96);
  dial.fillStyle = "#bceaff";
  dial.font = "48px sans-serif";
  dial.textAlign = "center";
  dial.fillText("3°C    −18°C", 192, 65);
  const display = new THREE.CanvasTexture(readout);
  display.colorSpace = THREE.SRGBColorSpace;
  fridge.mesh(
    new THREE.PlaneGeometry(0.716, 0.179),
    new THREE.MeshBasicMaterial({ map: display }),
    -0.755,
    1.157,
    4.682,
  );
  fridge.block(-2.174, 0, 1.639, 1.86);
  fridge.b(-2.174, 0, 0.02, 1.639, 8.435, 1.86, walnut);
  for (const [y, h] of [
    [0.211, 6.376],
    [6.617, 1.823],
  ])
    rounded(fridge, -2.174, 0.943, y, 1.61, h, 0.104, lacquer, 0.015);
  fridge.b(-1.548, 1.008, 2.64, 0.03, 2.35, 0.056, bronze);
  for (const [u, h] of [
    [0.795, 0.542],
    [1.253, 0.691],
    [1.728, 0.478],
  ]) {
    south.c(u, -0.336, 2.95, 0.202, 0.202, h, china);
    south.c(u, -0.336, 2.95 + h, 0.207, 0.207, 0.054, oak);
  }
  rounded(south, -1.72, -0.635, 2.95, 0.958, 1.353, 0.089, oak, 0.044);
  rounded(south, -1.51, -0.54, 2.95, 0.748, 0.938, 0.078, walnut, 0.038);
  vase(south, -0.948, -0.093, 2.95, 0.286, 0.698, porcelain);
  sprigs(south, -0.948, -0.093, 3.613, 0.88);
  light(...south.p(0, 0.27), 5.11, 9, "#ffe8c8");
  light(...east.p(0, 0.305), 5.13, 8, "#ffe2ba");
  // ---- Study: library wall, executive desk, reading nook ----
  const glowStrip = mat("#ffe2b0", "glow");
  const leather = mat("#6b3d24", "linen");
  const navy = mat("#34495e", "linen");
  const lampGlass = new THREE.MeshStandardMaterial({
    color: 0x2f8f68,
    emissive: 0x1f7a52,
    emissiveIntensity: 0.7,
    roughness: 0.25,
    side: THREE.DoubleSide,
  });
  const lampShade = new THREE.MeshStandardMaterial({
    color: 0xfff0d6,
    emissive: 0xffcf8f,
    emissiveIntensity: 1.0,
    roughness: 0.8,
    side: THREE.DoubleSide,
  });
  const lib = frame(787.5, 699, -pi / 2);
  const L = 5.5,
    bays = 4,
    bw = L / bays;
  rounded(lib, 0, 0.7, 0.08, L, 2.75, 1.4, walnut, 0.03);
  for (let i = 0; i < bays; i++) {
    const c = (i - (bays - 1) / 2) * bw;
    for (const sd of [-1, 1]) {
      const cu = c + sd * bw * 0.25;
      lib.b(cu, 1.405, 0.2, bw / 2 - 0.06, 2.5, 0.03, oak, 0, 0.01);
      for (let g = 0; g < 5; g++) lib.b(cu + (g - 2) * 0.1, 1.425, 0.25, 0.012, 2.4, 0.01, walnut);
      lib.b(c + sd * 0.07, 1.45, 1.3, 0.02, 0.45, 0.02, brass);
    }
  }
  lib.b(0, 0.72, 2.83, L + 0.04, 0.07, 1.46, darkMarble);
  lib.b(0, 0.72, 2.9, L + 0.05, 0.02, 1.47, brass);
  lib.b(0, 0.05, 2.9, L, 5.4, 0.1, walnut);
  for (let i = 0; i <= bays; i++) lib.b(-L / 2 + i * bw, 0.45, 2.9, 0.06, 5.4, 0.9, walnut);
  for (const y of [3.9, 5.0, 6.1, 7.2]) lib.b(0, 0.45, y, L, 0.05, 0.88, oak);
  lib.b(0, 0.45, 8.3, L + 0.06, 0.12, 1.0, walnut);
  lib.b(0, 0.9, 8.27, L - 0.2, 0.025, 0.05, glowStrip);
  // Open bays hold books and objects; the end bays are glass-fronted display cabinets.
  for (const i of [1, 2]) {
    const c = (i - (bays - 1) / 2) * bw;
    for (const y of [2.93, 3.95, 5.05, 6.15, 7.25]) {
      const n = 5;
      for (let k = 0; k < n; k++) {
        const h = 0.59 + 0.092 * ((k * 5 + i + Math.floor(y)) % 4);
        lib.b(
          c - bw / 2 + 0.3 + k * ((bw - 0.4) / n),
          0.45,
          y,
          0.17,
          y > 7 ? Math.min(h, 0.8) : h,
          0.5,
          books[(k + i) % 5],
        );
      }
    }
  }
  for (const i of [0, 3]) {
    const c = (i - (bays - 1) / 2) * bw;
    for (const y of [2.93, 3.95, 5.05, 6.15, 7.25]) {
      const kind = (Math.floor(y) + i) % 4;
      if (kind === 0) bookStack(lib, c, 0.454, y);
      else if (kind === 1) {
        lib.b(c, 0.44, y, 0.56, 0.097, 0.32, travertine);
        lib.mesh(new THREE.TorusGeometry(0.258, 0.056, 8, 32), bronze, c, 0.44, y + 0.407);
      } else vase(lib, c, 0.433, y, 0.231, kind === 2 ? 0.739 : 0.535, kind === 2 ? clay : china);
    }
    lib.b(c, 0.93, 2.95, bw - 0.12, 5.3, 0.02, glass);
    for (const u of [c - bw / 2 + 0.07, c + bw / 2 - 0.07])
      lib.b(u, 0.93, 2.93, 0.04, 5.35, 0.04, brass);
    lib.b(c + (i ? -0.1 : 0.1), 0.96, 5.2, 0.03, 0.9, 0.03, brass);
  }
  for (const [y, w] of [
    [3.88, 2],
    [4.98, 2],
    [6.08, 2],
    [7.18, 2],
  ])
    light(...lib.p(0, 0.6), y - 0.2, 4, "#ffe0b0");
  lib.block(0, 0.7, L, 1.4);
  // Wall desk: the long side sits against the east wall, with the chair pulled up facing it.
  const desk = frame(787.5, 836, -pi / 2);
  desk.b(0, 1.07, 2.45, 5.1, 0.12, 2.1, walnut, 0, 0.04);
  desk.b(0, 1.2, 2.575, 3.6, 0.012, 1.3, leather);
  desk.b(0, 1.07, 2.44, 5.16, 0.025, 2.16, brass);
  desk.b(1.7, 1.0, 0.1, 1.6, 2.34, 1.9, walnut, 0, 0.03);
  for (const y of [0.25, 0.95, 1.65]) {
    desk.b(1.7, 1.97, y, 1.4, 0.6, 0.025, oak);
    desk.b(1.7, 1.99, y + 0.27, 0.5, 0.03, 0.02, brass);
  }
  for (const v of [0.25, 2.0]) desk.c(-2.45, v, 0, 0.045, 0.045, 2.45, brass);
  desk.b(-2.45, 1.1, 0.0, 0.07, 2.4, 1.9, walnut, 0, 0.02);
  // Desktop: monitor against the wall, lamp, books, framed photograph.
  // Leather inlay, slim display on an adjustable stand and a low-profile keyboard.
  rounded(desk, 0, 0.623, 2.587, 0.728, 0.038, 0.482, iron, 0.018);
  rounded(desk, 0, 0.511, 2.615, 0.123, 0.897, 0.109, nickel, 0.029);
  rounded(desk, 0, 0.629, 3.061, 2.359, 1.358, 0.099, lampBlack, 0.041);
  const wallpaper = document.createElement("canvas");
  wallpaper.width = 768;
  wallpaper.height = 432;
  const paint = wallpaper.getContext("2d");
  const sky = paint.createLinearGradient(0, 0, 0, 432);
  sky.addColorStop(0, "#596677");
  sky.addColorStop(0.65, "#ecc5a0");
  sky.addColorStop(1, "#eee3ce");
  paint.fillStyle = sky;
  paint.fillRect(0, 0, 768, 432);
  paint.fillStyle = "#ffe6b6";
  paint.beginPath();
  paint.arc(536, 173, 41, 0, 2 * pi);
  paint.fill();
  for (const [i, col] of ["#958784", "#655f65", "#434756", "#262f3a"].entries()) {
    paint.fillStyle = col;
    paint.beginPath();
    paint.moveTo(0, 432);
    for (let x = 0; x <= 768; x += 2)
      paint.lineTo(
        x,
        217 + 43 * i + 42 * Math.sin(0.006 * x + 2 * i) + 7 * Math.cos(x * 0.048 + i),
      );
    paint.lineTo(768, 432);
    paint.fill();
  }
  const monitor = new THREE.CanvasTexture(wallpaper);
  monitor.colorSpace = THREE.SRGBColorSpace;
  desk.mesh(
    new THREE.PlaneGeometry(2.29, 1.287),
    new THREE.MeshBasicMaterial({ map: monitor }),
    0,
    0.68,
    3.746,
  );
  rounded(desk, 0, 1.497, 2.59, 1.332, 0.044, 0.505, nickel, 0.019);
  for (let row = 0; row < 5; row++)
    for (let i = 0; i < 14; i++) {
      if (row === 4 && i > 4 && i < 10) continue;
      const space = row === 4 && i === 4;
      desk.b(
        (i - 6.5 + (space ? 2.5 : 0)) * 0.092,
        1.32 + row * 0.089,
        2.634,
        space ? 0.542 : 0.081,
        0.026,
        0.079,
        iron,
      );
    }
  desk.e(0.956, 1.538, 2.633, 0.218, 0.124, 0.331, iron, -0.15);
  turned(
    desk,
    -1.309,
    1.413,
    2.589,
    [
      [0, 0],
      [0.116, 0],
      [0.147, 0.298],
      [0.132, 0.298],
      [0.101, 0.046],
      [0, 0.046],
    ],
    china,
  );
  desk.c(-1.309, 1.413, 2.84, 0.131, 0.13, 0.008, walnut);
  desk.mesh(new THREE.TorusGeometry(0.077, 0.018, 8, 22), china, -1.472, 1.413, 2.748);
  desk.c(-2.0, 0.65, 2.58, 0.28, 0.3, 0.05, brass);
  desk.c(-2.0, 0.65, 2.63, 0.03, 0.03, 0.95, brass);
  const shade = desk.mesh(
    new THREE.CylinderGeometry(0.2, 0.34, 0.34, 28, 1, true),
    lampGlass,
    -2.0,
    0.65,
    3.35,
  );
  shade.rotation.y = 0;
  desk.c(-2.0, 0.65, 3.66, 0.2, 0.2, 0.025, brass);
  light(...desk.p(-2.0, 0.9), 3.4, 5, "#ffe0b0");
  bookStack(desk, 1.638, 0.786, 2.575);
  desk.c(2.2, 0.55, 2.575, 0.1, 0.1, 0.28, brass);
  // Wall storage above the desk: two floating shelves and a fluted cabinet, lit from below.
  for (const y of [4.75, 5.95]) {
    desk.b(-0.75, 0.42, y, 3.2, 0.06, 0.8, oak, 0, 0.01);
    desk.b(-0.75, 0.46, y - 0.045, 3.1, 0.018, 0.04, glowStrip);
    for (let k = 0; k < 9; k++) {
      const h = 0.55 + 0.17 * ((k * 5 + Math.floor(y)) % 4);
      desk.b(-2.1 + k * 0.19, 0.4, y + 0.06, 0.16, h, 0.5, books[(k + 1) % 5]);
    }
  }
  vase(desk, 0.55, 0.4, 4.81, 0.14, 0.5, china);
  vase(desk, 0.55, 0.4, 6.01, 0.14, 0.42, clay);
  desk.b(1.75, 0.55, 4.75, 1.8, 2.6, 1.1, walnut, 0, 0.04);
  for (const sd of [-1, 1]) {
    desk.b(1.75 + sd * 0.45, 1.11, 4.85, 0.82, 2.4, 0.02, oak);
    for (let g = 0; g < 4; g++)
      desk.b(1.75 + sd * 0.45 + (g - 1.5) * 0.17, 1.125, 4.9, 0.012, 2.3, 0.01, walnut);
    desk.b(1.75 + sd * 0.1, 1.14, 5.9, 0.03, 0.5, 0.03, brass);
  }
  desk.b(1.75, 0.55, 4.7, 1.7, 0.03, 0.9, glowStrip);
  light(...desk.p(1.75, 0.9), 4.5, 3, "#ffe0b0");
  desk.block(0, 1.07, 5.1, 2.1);
  const task = frame(...desk.p(0, 3), pi / 2);
  task.block(0, 0, 1.54, 1.43);
  contact(task, 0, 0, 0.083, 2.47, 2.34);
  task.c(0, 0, 0.232, 0.066, 0.084, 1.186, nickel);
  for (let i = 0; i < 5; i++) {
    const a = (i * 2 * pi) / 5,
      x = 0.796 * Math.sin(a),
      z = 0.796 * Math.cos(a);
    task.l(0, 0, 0.415, x, z, 0.271, 0.049, iron);
    task.e(x, z, 0.184, 0.192, 0.232, 0.183, lampBlack);
  }
  upholstered(task, 0, 0, 1.531, 1.676, 0.364, 1.575, leather);
  rounded(task, 0, -0.699, 1.453, 1.608, 1.972, 0.228, walnut, 0.107).rotateX(-0.103);
  for (let i = 0; i < 5; i++)
    upholstered(
      task,
      0,
      -0.478 - 0.039 * i,
      1.858 + i * 0.333,
      1.522,
      0.357,
      0.327,
      leather,
      -0.097,
      i,
    );
  for (const sign of [-1, 1]) {
    task.l(sign * 0.753, -0.25, 1.489, sign * 0.805, 0.042, 2.177, 0.035, bronze);
    rounded(task, sign * 0.799, 0.056, 2.176, 0.15, 0.097, 0.922, leather, 0.046);
  }
  rug(frame(688, 790, -pi / 2), 6.4, 4.6, navy);
  // Quiet gallery on the west wall, clear of the doors.
  const studyWest = frame(595.6, 750, pi / 2);
  landscape(studyWest, 1.55, 4.0, 2.9, 2.0, 1);
  landscape(studyWest, -1.55, 4.0, 2.9, 2.0, 0);
  for (const u of [-3.45, 3.45]) {
    studyWest.b(u, 0.08, 5.0, 0.18, 0.4, 0.16, brass, 0, 0.05);
    studyWest.b(u, 0.2, 5.38, 0.14, 0.04, 0.2, glowStrip);
    light(...studyWest.p(u, 0.6), 5.3, 2, "#ffd9a0");
  }
  // North wall: a single framed piece beside the door.
  art(frame(738, 631.5, 0), 0, 0, 3.8, 2.1, 2.8, 1);

  // Bathrooms each use a local wall frame, with fixture fronts facing into the room.
  function wc(f) {
    rounded(f, 0, -0.39, 0.12, 1.23, 1.53, 0.63, china, 0.22);
    f.e(0, 0.16, 0.8, 1.47, 1.14, 2.0, china);
    f.e(0, 0.2, 1.31, 1.44, 0.18, 1.82, china);
    rounded(f, 0, -0.75, 1.34, 1.44, 1.54, 0.47, china, 0.13);
    f.b(0, -0.75, 2.89, 0.26, 0.027, 0.1, steel);
    f.block(0, 0, 1.42, 2.02);
  }
  function vanity(f, w, finish, basin = china) {
    rounded(f, 0, 0, 0.68, w, 1.66, 1.38, finish, 0.055);
    f.b(0, 0.704, 1.52, w - 0.12, 0.035, 0.018, walnut);
    rounded(f, 0, 0, 2.35, w + 0.055, 0.12, 1.45, stone, 0.055);
    f.e(0, 0.03, 2.56, w * 0.7, 0.28, 1.0, basin);
    f.e(0, 0.04, 2.695, w * 0.55, 0.025, 0.7, stone);
    f.c(0, -0.43, 2.46, 0.051, 0.065, 0.64, steel);
    f.l(0, -0.43, 3.07, 0, -0.05, 3.07, 0.044, steel);
    const halo = mat("#ffe0ae", "glow");
    f.b(0, -0.715, 3.3, w * 0.88 + 0.34, 2.82, 0.02, halo);
    f.b(0, 0.0, 0.62, w - 0.2, 0.03, 1.15, halo);
    light(...f.p(0, 0.3), 5.0, 9, "#ffe3bd");
    rounded(f, 0, -0.68, 3.39, w * 0.88, 2.62, 0.11, brass, 0.05);
    rounded(f, 0, -0.611, 3.46, w * 0.88 - 0.13, 2.48, 0.04, mirror, 0.019);
    f.mesh(
      new THREE.PlaneGeometry(w * 0.88 - 0.17, 2.436),
      mirror,
      0,
      -0.586,
      4.7,
    ).userData.mirrorFace = true;
    f.block(0, 0, w, 1.38);
  }
  const showerGlass = mat("#b9d6cf", "glass");
  function shower(f, w, d, finish, side = 1, metal = steel) {
    // A framed front screen returns the glass around the wet zone, leaving a clear entry.
    const fw = w * 0.52,
      fu = side * (w * 0.49 - fw / 2);
    f.b(fu, d * 0.31, 0.06, fw, 6.5, 0.04, showerGlass);
    f.b(fu, d * 0.31, 0.02, fw + 0.06, 0.06, 0.07, brass);
    f.b(fu, d * 0.31, 6.56, fw + 0.06, 0.07, 0.07, brass);
    f.b(fu - side * fw * 0.5, d * 0.31, 0.06, 0.05, 6.55, 0.07, brass);
    f.b(fu + side * fw * 0.5, d * 0.31, 0.06, 0.05, 6.55, 0.07, brass);
    f.c(fu + side * fw * 0.34, d * 0.34, 3.0, 0.02, 0.02, 1.3, brass);
    f.block(fu, d * 0.31, fw, 0.06);
    f.b(side * w * 0.49, -d * 0.1, 0.02, 0.07, 0.06, d * 0.8, brass);
    for (const t of [-0.49, 0.29])
      f.b(side * w * 0.49, d * t - d * 0.1 + d * 0.1, 0.06, 0.06, 6.55, 0.05, brass);
    f.block(side * w * 0.49, -d * 0.1, 0.046, d * 0.78);
    f.b(0, 0, 0.013, w, 0.042, d, finish);
    f.b(0, d * 0.35, 0.059, 0.94, 0.009, 0.13, metal);
    f.b(side * w * 0.49, -d * 0.1, 0.065, 0.046, 6.56, d * 0.78, glass);
    f.b(side * w * 0.49, -d * 0.1, 6.62, 0.068, 0.07, d * 0.78, metal);
    f.c(0, -d * 0.43, 3.1, 0.05, 0.05, 3.79, metal);
    f.l(0, -d * 0.43, 6.86, 0, -d * 0.1, 6.86, 0.05, metal);
    f.c(0, -d * 0.1, 6.69, 0.32, 0.33, 0.12, metal);
    for (const u of [-0.18, 0.18]) f.c(u, -d * 0.43, 3.16, 0.083, 0.085, 0.1, brass);
    // A hand shower on a slim rail, a polished stone threshold and a flush linear drain.
    if (metal === brass) {
      f.l(w * 0.3, -d * 0.485, 3.0, w * 0.3, -d * 0.485, 5.3, 0.016, brass);
      f.b(w * 0.3, -d * 0.45, 3.9, 0.07, 0.1, 0.07, brass, 0, 0.02);
      f.c(w * 0.3, -d * 0.4, 3.45, 0.032, 0.026, 0.55, brass);
      f.c(w * 0.3, -d * 0.4, 4.0, 0.05, 0.03, 0.09, brass);
      f.b(
        side * (w * 0.49 - fw / 2) * 0 + 0,
        d * 0.31,
        0.012,
        w,
        0.06,
        0.16,
        mat("#d8cfbf", "stone"),
      );
      f.b(0, d * 0.28, 0.07, 0.94, 0.006, 0.05, lampBlack);
    }
  }
  // Fit continuous cladding on solid wall sections, with a slim recessed shelf on the wet walls.
  const limestone = mat("#d2c5af", "stone"),
    pebble = mat("#b1b9ae", "stone"),
    chalk = mat("#ded9cc", "stone");
  function tileWall(f, w, h, finish, cols, rows) {
    const grout = mat("#a99f8d");
    f.b(0, 0, 0.035, w, h, 0.036, grout);
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < cols; i++) {
        f.b(
          ((i + 0.5) * w) / cols - w / 2,
          0.031,
          (j * h) / rows + 0.045,
          w / cols - 0.022,
          h / rows - 0.021,
          0.035,
          finish,
        );
      }
  }
  function niche(f, u, height, w, finish) {
    f.b(u, 0.065, height, w, 1.08, 0.05, walnut);
    f.b(u, 0.104, height + 0.12, w - 0.17, 0.87, 0.04, finish);
    for (const side of [-1, 1])
      f.b(u + side * (w / 2 - 0.045), 0.17, height, 0.09, 1.09, 0.21, stone);
    for (const y of [height, height + 1.01]) f.b(u, 0.17, y, w, 0.09, 0.22, stone);
    f.b(u, 0.238, height + 0.976, w - 0.2, 0.032, 0.042, warmStrip);
    for (const side of [-1, 1]) {
      f.c(
        u + side * 0.23,
        0.2,
        height + 0.096,
        0.092,
        0.092,
        side > 0 ? 0.35 : 0.44,
        side > 0 ? china : clay,
      );
      f.c(u + side * 0.23, 0.2, height + (side > 0 ? 0.446 : 0.536), 0.052, 0.052, 0.06, iron);
    }
    light(...f.p(u, 0.28), height + 0.87, 0.61, "#ffe9cd");
  }
  const primaryTile = frame(943, 277);
  tileWall(primaryTile, 4.1, 8.42, limestone, 2, 4);
  niche(primaryTile, 0.67, 3.92, 1.55, darkStone);
  tileWall(frame(992, 311, -pi / 2), 3.12, 8.42, limestone, 2, 4);
  const commonTile = frame(517, 825, pi);
  tileWall(commonTile, 6.15, 8.1, pebble, 3, 4);
  niche(commonTile, 0.62, 4.03, 1.72, slate);
  const greige = mat("#c9bba4", "stone");
  greige.emissive = new THREE.Color(0x30261a); // a warm lift so the tile never reads muddy at night
  const guestTile = frame(984, 870.5, -pi / 2);
  tileWall(guestTile, 6.1, 8.35, greige, 7, 8);
  niche(guestTile, -1.55, 3.78, 1.9, darkStone);
  tileWall(frame(891, 939, pi), 7.78, 4.12, greige, 8, 4);
  tileWall(frame(586, 873, -pi / 2), 3.22, 4.43, pebble, 6, 3);
  const paper = frame(544, 835);
  art(paper, 0, 0, 4.14, 1.77, 2.21, 1);
  wc(frame(883, 395, pi / 2));
  const bath = frame(974, 481, -pi / 2);
  bath.block(0, 0, 2.22, 1.38);
  slab(bath, 0, -0.775, 0.066, 2.967, 8.62, 0.092, quartz);
  rounded(bath, 0, 0, 0.652, 2.22, 1.642, 1.348, walnut, 0.084);
  for (const y of [0.7, 1.481]) {
    rounded(bath, 0, 0.681, y, 2.151, 0.748, 0.068, timber, 0.024);
    bath.b(0, 0.731, y + 0.61, 1.132, 0.023, 0.043, bronze);
  }
  slab(bath, 0, 0, 2.297, 2.304, 0.14, 1.481, travertine, true);
  bath.b(0, 0.21, 0.631, 1.925, 0.025, 0.077, warmStrip);
  const vessel = turned(
    bath,
    0,
    0.062,
    2.437,
    [
      [0, 0],
      [0.324, 0],
      [0.521, 0.084],
      [0.604, 0.248],
      [0.618, 0.363],
      [0.591, 0.383],
      [0.567, 0.366],
      [0.535, 0.225],
      [0.443, 0.108],
      [0.23, 0.059],
      [0, 0.059],
    ],
    china,
    56,
  );
  vessel.scale.x = 1.339;
  bath.c(0, 0.062, 2.498, 0.073, 0.083, 0.018, brass);
  bath.l(0, -0.744, 3.205, 0, 0.074, 3.205, 0.036, brass);
  bath.c(0, 0.074, 3.098, 0.044, 0.044, 0.118, brass);
  for (const x of [-0.37, 0.37]) bath.l(x, -0.735, 3.205, x, -0.563, 3.205, 0.074, brass);
  const oval = new THREE.CircleGeometry(1, 72).scale(1.038, 1.506, 1);
  bath.mesh(oval, mirror, 0, -0.562, 5.13).userData.mirrorFace = true;
  for (const [r, metal, z] of [
    [1.055, brass, -0.565],
    [1.115, warmStrip, -0.652],
  ])
    bath.mesh(new THREE.TorusGeometry(r, 0.024, 8, 72).scale(1, 1.44, 1), metal, 0, z, 5.13);
  light(...bath.p(0, 0.3), 5, 9, "#ffe3bd");
  shower(frame(941, 312), 3.64, 2.84, travertine, -1, brass);
  const rain = frame(941, 312);
  rain.c(0, -0.284, 6.677, 0.479, 0.479, 0.046, brass);
  for (let i = 0; i < 24; i++) {
    const a = i * 2.4,
      r = 0.421 * Math.sqrt(i / 24);
    rain.c(r * Math.sin(a), -0.284 + r * Math.cos(a), 6.659, 0.014, 0.014, 0.018, iron);
  }
  const rail = frame(909, 515, pi);
  rail.l(-1.23, 0.269, 4.031, 1.23, 0.269, 4.031, 0.036, brass);
  for (const side of [-1, 1]) {
    rail.l(side * 1.128, 0, 4.031, side * 1.128, 0.269, 4.031, 0.034, brass);
    rounded(rail, side * 0.551, 0.302, 2.12, 0.935, 1.957, 0.126, ivory, 0.055);
    for (const y of [2.238, 2.314]) rail.b(side * 0.551, 0.367, y, 0.91, 0.028, 0.012, cord);
  }
  wc(frame(556, 730, -pi / 2));
  vanity(frame(568, 653, -pi / 2), 1.98, ash);
  shower(frame(485, 788, pi), 2.78, 2.7, darkStone, -1);
  wc(frame(548, 875, -pi / 2));
  vanity(frame(467, 848), 1.52, mat("#798578"));
  wc(frame(885, 904, pi));
  guestBath();
  balconyWall();
  frame(885, 904, pi).b(0, -0.75, 2.92, 0.3, 0.03, 0.12, brass);
  shower(frame(949, 869.5, -pi / 2), 4.9, 2.79, mat("#b3a68f", "stone"), -1, brass);
  // Guest bedroom balcony-side wall: a lit rounded mirror over a floating walnut dresser with a pouf,
  // two short shelves, a mountain painting with a brass light, a long floating console and the split AC.
  function balconyWall() {
    const F = frame(800, 530.7, 0); // u runs east along the wall, v runs out into the room
    const glowLine = mat("#ffb860", "glow");
    const addMat = (a = 1) =>
      new THREE.MeshBasicMaterial({
        map: glowTexture(THREE, "255,175,85"),
        transparent: true,
        opacity: a,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
    const wood = mat("#935c34", "walnut"),
      woodDark = mat("#7a4a2a", "walnut");
    const amber = new THREE.MeshStandardMaterial({
      color: 0xb8742a,
      roughness: 0.12,
      metalness: 0.1,
      transparent: true,
      opacity: 0.88,
    });
    const clear = new THREE.MeshStandardMaterial({
      color: 0xdfe9e6,
      roughness: 0.05,
      metalness: 0.1,
      transparent: true,
      opacity: 0.4,
    });
    const bloom = mat("#fff6ee", "linen"),
      twig = mat("#4a3a2a");
    const lamp = new THREE.MeshStandardMaterial({
      color: 0xfff0d6,
      emissive: 0xffcf8f,
      emissiveIntensity: 1.2,
      roughness: 0.8,
    });
    const knightMat = mat("#1a1816", "metal");
    const glassMir = new THREE.MeshStandardMaterial({
      color: 0xd2dcda,
      metalness: 0.5,
      roughness: 0.04,
      emissive: 0x39413f,
      emissiveIntensity: 0.9,
    });
    const rr = (w, h, r, d) => {
      const sh = new THREE.Shape(),
        x = -w / 2,
        y = -h / 2;
      sh.moveTo(x + r, y);
      sh.lineTo(x + w - r, y);
      sh.quadraticCurveTo(x + w, y, x + w, y + r);
      sh.lineTo(x + w, y + h - r);
      sh.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      sh.lineTo(x + r, y + h);
      sh.quadraticCurveTo(x, y + h, x, y + h - r);
      sh.lineTo(x, y + r);
      sh.quadraticCurveTo(x, y, x + r, y);
      return new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: false, curveSegments: 16 });
    };
    const lg = new THREE.SphereGeometry(0.5, 12, 8);
    const lf = (u, v, y, len, rx, ry, rz, m) => {
      const o = F.mesh(lg, m, u, v, y);
      o.rotation.order = "YXZ";
      o.rotation.set(rx, o.rotation.y + ry, rz);
      o.scale.set(len, len * 0.1, len * 0.72);
    };
    const r2 = (i) => ((i * 9301 + 49297) % 233280) / 233280;
    const bush = (u, v, y, n, spread, h) => {
      for (let i = 0; i < n; i++) {
        const a = r2(i + u * 7) * 6.28,
          r = 0.02 + r2(i + 3) * spread;
        lf(
          u + Math.cos(a) * r,
          v + Math.sin(a) * r * 0.8,
          y + r2(i + 7) * h,
          0.2 + r2(i + 11) * 0.12,
          (r2(i + 2) - 0.5) * 1.2,
          r2(i + 5) * 6.28,
          r2(i + 9) - 0.5,
          i % 2 ? leaf : leafLight,
        );
      }
    };
    const vine = (u, v, yTop, len) => {
      F.l(u, v, yTop, u, v, yTop - len, 0.01, leaf);
      for (let k = 0; k < Math.round(len / 0.16); k++)
        lf(
          u + (k % 2 ? 0.08 : -0.08),
          v + 0.02,
          yTop - 0.1 - k * 0.16,
          0.2,
          1.2,
          k,
          k % 2 ? 0.7 : -0.7,
          k % 2 ? leaf : leafLight,
        );
    };
    // Cove light at the ceiling and a soft wash down the cream wall.
    F.b(5.1, 0.04, 9.3, 10.2, 0.03, 0.04, glowLine);
    F.b(5.1, 0.02, 7.6, 10.4, 1.8, 0.002, addMat(0.5));

    // --- mirror (rounded, backlit) over the dresser ---
    const mu = 1.65;
    F.b(mu, 0.012, 2.0, 3.2, 5.6, 0.002, addMat(0.6));
    F.mesh(rr(1.9, 4.6, 0.46, 0.03), glowLine, mu, 0.04, 5.35);
    F.mesh(rr(1.76, 4.46, 0.42, 0.03), brass, mu, 0.06, 5.35);
    F.mesh(rr(1.7, 4.4, 0.4, 0.03), glassMir, mu, 0.075, 5.35).userData.mirrorFace = true;

    // --- floating dresser with underglow ---
    const dep = 1.05,
      dy = 2.05;
    rounded(F, mu, 0.03 + dep / 2, dy, 3.0, 0.66, dep, wood, 0.1);
    F.b(mu, 0.03 + dep + 0.002, dy + 0.06, 1.42, 0.5, 0.02, woodDark);
    F.b(mu - 1.5 + 0.12 + 0.74, 0.03 + dep + 0.002, dy + 0.06, 1.42, 0.5, 0.02, woodDark);
    F.b(mu, 0.03 + dep / 2, dy - 0.03, 2.8, 0.02, dep - 0.2, glowLine);
    F.b(mu, 0.012, 0.85, 4.0, 1.15, 0.002, addMat(0.75));
    const dTop = dy + 0.66;
    // Tray with two perfume bottles, blossom vase, mushroom lamp.
    F.b(mu - 0.35, 0.5, dTop, 0.9, 0.025, 0.4, brass, 0, 0.01);
    for (const [bu, bh] of [
      [-0.55, 0.3],
      [-0.25, 0.24],
    ]) {
      F.b(mu + bu, 0.5, dTop + 0.025, 0.14, bh, 0.1, amber, 0, 0.03);
      F.c(mu + bu, 0.5, dTop + 0.025 + bh, 0.03, 0.03, 0.07, brass);
    }
    F.c(mu - 1.15, 0.5, dTop, 0.12, 0.1, 0.5, clear);
    for (let i = 0; i < 7; i++) {
      const a = i * 0.95,
        tu = mu - 1.15 + Math.cos(a) * 0.18 * (1 + i * 0.08),
        tv = 0.5 + Math.sin(a) * 0.1;
      const ty = dTop + 1.0 + (i % 3) * 0.2;
      F.l(mu - 1.15, 0.5, dTop + 0.35, tu, tv, ty, 0.006, twig);
      F.e(tu, tv, ty, 0.09, 0.09, 0.09, bloom);
    }
    F.c(mu + 1.0, 0.5, dTop, 0.1, 0.1, 0.04, brass);
    F.c(mu + 1.0, 0.5, dTop + 0.04, 0.035, 0.035, 0.36, brass);
    F.mesh(
      new THREE.SphereGeometry(0.24, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2),
      lamp,
      mu + 1.0,
      0.5,
      dTop + 0.4,
    );
    halo(F, mu + 1.0, 0.5, dTop + 0.5, 1.6);
    // Boucle pouf with a brass base.
    const pu = mu,
      pv = 0.74; // tucked well under the dresser so the walkway stays clear
    F.c(pu, pv, 0.0, 0.7, 0.7, 0.12, brass);
    const prof = [];
    for (let i = 0; i <= 12; i++) {
      const t = ((i / 12) * Math.PI) / 2;
      prof.push(new THREE.Vector2(0.01 + Math.sin(t) * 0.8, 0.14 + (1 - Math.cos(t)) * 0.12));
    }
    for (let i = 1; i <= 8; i++) prof.push(new THREE.Vector2(0.81, 0.26 + i * 0.1));
    for (let i = 1; i <= 12; i++) {
      const t = ((i / 12) * Math.PI) / 2;
      prof.push(new THREE.Vector2(0.81 * Math.cos(t) + 0.01, 1.06 + Math.sin(t) * 0.14));
    }
    const pouf = F.mesh(new THREE.LatheGeometry(prof, 64), mat("#e8dfcf", "linen"), pu, pv, 0.0);
    pouf.scale.set(0.86, 0.98, 0.86);
    F.block(pu, pv, 1.45, 1.45);
    F.block(mu, 0.55, 3.0, 1.1);
    // Pothos trailing down the wall edge.
    vine(0.18, 0.1, 9.4, 4.4);
    vine(0.38, 0.1, 9.4, 2.4);
    vine(0.1, 0.1, 9.4, 3.2);

    // --- two short lit shelves ---
    const su = 4.95;
    for (const y of [5.75, 4.35]) {
      F.b(su, 0.31, y, 2.4, 0.1, 0.62, wood, 0, 0.02);
      F.b(su, 0.5, y - 0.012, 2.2, 0.012, 0.04, glowLine);
      F.b(su, 0.012, y - 0.8, 2.8, 0.8, 0.002, addMat(0.6));
    }
    const t1 = 5.85,
      t2 = 4.45;
    F.c(su - 0.85, 0.31, t1, 0.17, 0.13, 0.28, clay);
    bush(su - 0.85, 0.31, t1 + 0.3, 30, 0.2, 0.36);
    for (let k = 0; k < 6; k++)
      F.b(su - 0.15 + k * 0.1, 0.3, t1, 0.085, 0.5 + 0.06 * (k % 3), 0.34, books[k % 5]);
    F.c(su + 0.75, 0.3, t1, 0.12, 0.11, 0.3, amber);
    F.e(su + 0.75, 0.3, t1 + 0.14, 0.1, 0.12, 0.1, mat("#ffcf8f", "glow"));
    halo(F, su + 0.75, 0.3, t1 + 0.16, 1.1);
    vine(su - 1.0, 0.45, t1 - 0.02, 1.5);
    for (let k = 0; k < 5; k++)
      F.b(su - 0.85 + k * 0.1, 0.3, t2, 0.085, 0.45 + 0.07 * (k % 3), 0.34, books[(k + 2) % 5]);
    // Globe on a stand and a chess knight.
    F.c(su + 0.1, 0.3, t2, 0.1, 0.12, 0.05, brass);
    F.c(su + 0.1, 0.3, t2 + 0.05, 0.015, 0.015, 0.26, brass);
    F.mesh(
      new THREE.SphereGeometry(0.2, 40, 28),
      new THREE.MeshStandardMaterial({ map: globeTexture(THREE), roughness: 0.4, metalness: 0.25 }),
      su + 0.1,
      0.3,
      t2 + 0.5,
    );
    const ku = su + 0.8;
    F.c(ku, 0.3, t2, 0.1, 0.11, 0.05, knightMat);
    F.c(ku, 0.3, t2 + 0.05, 0.05, 0.095, 0.22, knightMat);
    F.l(ku, 0.3, t2 + 0.27, ku + 0.03, 0.3, t2 + 0.46, 0.05, knightMat);
    F.e(ku + 0.06, 0.3, t2 + 0.5, 0.09, 0.11, 0.1, knightMat);
    F.l(ku + 0.04, 0.3, t2 + 0.49, ku + 0.2, 0.3, t2 + 0.44, 0.034, knightMat);

    // --- painting with a brass picture light ---
    const au = 8.0;
    landscape(F, au, 3.95, 3.3, 2.15, 1);
    F.b(au, 0.045, 6.5, 2.0, 0.035, 0.035, brass, 0, 0.01);
    F.b(au, 0.07, 6.42, 0.3, 0.14, 0.14, brass, 0, 0.02);
    F.b(au, 0.012, 6.1, 3.6, 1.0, 0.002, addMat(0.45));

    // --- long floating console ---
    const cu = 7.7,
      cw = 4.5,
      cd = 1.05,
      cy = 1.2;
    rounded(F, cu, 0.03 + cd / 2, cy, cw, 1.2, cd, wood, 0.12);
    for (let i = 0; i < 3; i++)
      F.b(
        cu - cw / 2 + 0.12 + (i + 0.5) * ((cw - 0.24) / 3),
        0.03 + cd + 0.002,
        cy + 0.1,
        (cw - 0.24) / 3 - 0.06,
        1.0,
        0.02,
        woodDark,
      );
    F.b(cu, 0.03 + cd / 2, cy - 0.03, cw - 0.3, 0.02, cd - 0.2, glowLine);
    F.b(cu, 0.012, 0.15, cw + 1.2, 1.1, 0.002, addMat(0.8));
    const cT = cy + 1.2;
    F.c(cu + 1.2, 0.5, cT, 0.1, 0.08, 0.3, china);
    F.c(cu + 1.2, 0.5, cT + 0.3, 0.05, 0.08, 0.16, china);
    for (let i = 0; i < 4; i++) {
      const a = i * 1.7,
        tu = cu + 1.2 + Math.cos(a) * 0.2,
        tv = 0.5 + Math.sin(a) * 0.1;
      F.l(cu + 1.2, 0.5, cT + 0.46, tu, tv, cT + 0.95 + (i % 2) * 0.2, 0.005, twig);
      lf(tu, tv, cT + 0.95 + (i % 2) * 0.2, 0.16, 0.2, a, 0.4, i % 2 ? leaf : leafLight);
    }
    bush(cu + 1.2, 0.5, cT + 0.5, 14, 0.14, 0.4);
    F.c(cu + 0.55, 0.5, cT, 0.1, 0.09, 0.2, amber);
    F.e(cu + 0.55, 0.5, cT + 0.1, 0.07, 0.1, 0.07, mat("#ffcf8f", "glow"));
    halo(F, cu + 0.55, 0.5, cT + 0.12, 0.9);
    F.block(cu, 0.55, cw, 1.1);
    light(...F.p(mu, 1.3), 5.6, 12, "#ffd9a6");
    light(...F.p(7.0, 1.4), 5.4, 10, "#ffe0b0");
  }
  // Guest bathroom: warm greige tile wainscot, a backlit rounded mirror, a floating walnut vanity,
  // two lit shelves with a small still life, and brass fittings beside the toilet.
  function guestBath() {
    const S = frame(891, 939, pi); // u runs west, v runs out from the south wall
    const glowLine = mat("#ffb860", "glow");
    const addMat = (rgb, a = 1) =>
      new THREE.MeshBasicMaterial({
        map: glowTexture(THREE, rgb),
        transparent: true,
        opacity: a,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
    const amber = new THREE.MeshStandardMaterial({
      color: 0x6b3a14,
      roughness: 0.2,
      metalness: 0.1,
      emissive: 0x3a1a05,
      emissiveIntensity: 0.35,
    });
    const towel = mat("#ece3d3", "linen");
    // Light along the wainscot cap and a wash up the wall above it.
    S.b(0, 0.06, 4.12, 7.7, 0.03, 0.04, glowLine);
    S.b(0, 0.03, 4.18, 7.7, 2.2, 0.002, addMat("255,170,80", 0.55));
    // --- vanity (world frame as before, pulled back to the tile) ---
    const v = frame(823, 918, pi);
    const w = 1.79;
    rounded(v, 0, -0.2, 0.95, w, 1.4, 1.3, walnut, 0.05);
    for (const y of [0.98, 1.68]) {
      v.b(0, 0.455, y, w - 0.12, 0.02, 0.02, mat("#2c1a10", "walnut"));
      v.b(0, 0.48, y + 0.5, w * 0.55, 0.035, 0.03, brass, 0, 0.012);
    }
    v.b(0, -0.2, 0.9, w - 0.1, 0.02, 1.2, glowLine);
    v.b(0, -0.2, 0.04, w + 0.9, 0.002, 2.2, addMat("255,170,80", 0.65));
    rounded(v, 0, -0.2, 2.35, w + 0.08, 0.13, 1.4, mat("#e9e0cf", "stone"), 0.05);
    v.e(0, -0.1, 2.67, w * 0.62, 0.34, 1.0, china);
    v.e(0, -0.1, 2.83, w * 0.5, 0.04, 0.78, mat("#d9d3c6", "ceramic"));
    v.c(0, -0.62, 2.48, 0.04, 0.045, 0.78, brass);
    v.l(0, -0.62, 3.26, 0, -0.34, 3.2, 0.032, brass);
    // Items on the counter: blossom vase, an amber bottle on a small tray.
    v.c(0.7, -0.55, 2.48, 0.02, 0.02, 0.02, brass);
    v.c(0.74, -0.55, 2.48, 0.06, 0.07, 0.4, lampBlack);
    for (let i = 0; i < 5; i++) {
      const a = i * 1.3;
      v.l(
        0.74,
        -0.55,
        2.86,
        0.74 + Math.cos(a) * 0.22,
        -0.55 + Math.sin(a) * 0.1,
        3.3 + (i % 3) * 0.14,
        0.006,
        mat("#3b2c20"),
      );
      v.e(
        0.74 + Math.cos(a) * 0.22,
        -0.55 + Math.sin(a) * 0.1,
        3.32 + (i % 3) * 0.14,
        0.08,
        0.08,
        0.08,
        mat("#fff6ee", "linen"),
      );
    }
    v.c(0.55, -0.3, 2.48, 0.06, 0.06, 0.26, amber);
    v.c(0.55, -0.3, 2.74, 0.016, 0.016, 0.08, brass);
    // Woven mat on the green floor.
    rounded(v, 0, 0.9, 0.012, 2.1, 0.03, 1.1, mat("#cbbba2", "linen"), 0.02);
    // Rounded-rectangle mirror with a glowing rim.
    const mu = 2.83;
    const mirrorBox = new THREE.MeshStandardMaterial({
      color: 0xd2dcda,
      metalness: 0.5,
      roughness: 0.05,
      emissive: 0x39413f,
      emissiveIntensity: 0.9,
    });
    const rr = (w, h, r, d) => {
      const sh = new THREE.Shape(),
        x = -w / 2,
        y = -h / 2;
      sh.moveTo(x + r, y);
      sh.lineTo(x + w - r, y);
      sh.quadraticCurveTo(x + w, y, x + w, y + r);
      sh.lineTo(x + w, y + h - r);
      sh.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      sh.lineTo(x + r, y + h);
      sh.quadraticCurveTo(x, y + h, x, y + h - r);
      sh.lineTo(x, y + r);
      sh.quadraticCurveTo(x, y, x + r, y);
      return new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: false, curveSegments: 10 });
    };
    S.mesh(rr(1.72, 2.7, 0.34, 0.03), glowLine, mu, 0.04, 4.95);
    S.mesh(rr(1.54, 2.54, 0.3, 0.03), brass, mu, 0.06, 4.95);
    S.mesh(rr(1.46, 2.46, 0.27, 0.03), mirrorBox, mu, 0.075, 4.95).userData.mirrorFace = true;
    S.b(mu, 0.02, 3.2, 3.0, 3.6, 0.002, addMat("255,185,100", 0.5));
    // --- two walnut shelves above the toilet ---
    const sc = 0.35;
    for (const y of [5.35, 4.45]) {
      S.b(sc, 0.37, y, 2.5, 0.12, 0.72, walnut, 0, 0.025);
      S.b(sc, 0.66, y - 0.01, 2.3, 0.012, 0.04, glowLine);
      S.b(sc, 0.03, y - 0.7, 2.7, 0.7, 0.002, addMat("255,150,60", 0.7));
    }
    const top1 = 5.47,
      top2 = 4.57;
    // Pothos with a vine trailing down the shelf end.
    const px = -0.55;
    S.c(px, 0.4, top1, 0.17, 0.13, 0.26, china);
    const lg = new THREE.SphereGeometry(0.5, 10, 6);
    const lf2 = (u, vv, y, len, rx, ry, rz, m) => {
      const o = S.mesh(lg, m, u, vv, y);
      o.rotation.order = "YXZ";
      o.rotation.set(rx, o.rotation.y + ry, rz);
      o.scale.set(len, len * 0.1, len * 0.72);
    };
    const r2 = (i) => ((i * 9301 + 49297) % 233280) / 233280;
    for (let i = 0; i < 26; i++) {
      const a = r2(i) * 6.28,
        r = 0.03 + r2(i + 3) * 0.18;
      lf2(
        px + Math.cos(a) * r,
        0.4 + Math.sin(a) * r * 0.8,
        top1 + 0.3 + r2(i + 7) * 0.32,
        0.2 + r2(i + 11) * 0.12,
        (r2(i + 2) - 0.5) * 1.2,
        r2(i + 5) * 6.28,
        r2(i + 9) - 0.5,
        i % 2 ? leaf : leafLight,
      );
    }
    for (const [vu, vv, len] of [
      [px - 0.35, 0.55, 1.5],
      [px - 0.2, 0.65, 0.9],
    ]) {
      S.l(px, 0.4, top1 + 0.3, vu, vv, top1 - 0.03, 0.009, leaf);
      S.l(vu, vv, top1 - 0.03, vu, vv, top1 - 0.03 - len, 0.009, leaf);
      for (let k = 0; k < Math.round(len / 0.14); k++)
        lf2(
          vu + (k % 2 ? 0.07 : -0.07),
          vv + 0.02,
          top1 - 0.1 - k * 0.14,
          0.17,
          1.2,
          k,
          k % 2 ? 0.7 : -0.7,
          k % 2 ? leaf : leafLight,
        );
    }
    // Reed diffuser, framed mountain print.
    S.c(0.35, 0.4, top1, 0.05, 0.06, 0.24, lampBlack);
    for (let i = 0; i < 5; i++)
      S.l(
        0.35,
        0.4,
        top1 + 0.24,
        0.35 + (i - 2) * 0.05,
        0.4 + (i % 2 ? 0.03 : -0.03),
        top1 + 0.78,
        0.004,
        mat("#5a4a3a"),
      );
    landscape(frame(...S.p(1.0, 0.18), pi), 0, top1, 0.62, 0.82, 1);
    // Lower shelf: folded towels, amber pump bottles, a candle lantern.
    for (let i = 0; i < 3; i++)
      S.b(-0.55, 0.38, top2 + i * 0.1, 0.62 - i * 0.02, 0.1, 0.4, towel, (i - 1) * 0.05, 0.03);
    for (const bu of [0.15, 0.48]) {
      S.c(bu, 0.4, top2, 0.06, 0.06, 0.4, amber);
      S.c(bu, 0.4, top2 + 0.4, 0.018, 0.018, 0.1, brass);
      S.b(bu, 0.44, top2 + 0.15, 0.1, 0.16, 0.01, mat("#efe6d2", "linen"));
    }
    S.c(1.1, 0.4, top2, 0.11, 0.1, 0.22, amber);
    S.e(1.1, 0.4, top2 + 0.11, 0.1, 0.12, 0.1, mat("#ffcf8f", "glow"));
    halo(S, 1.1, 0.4, top2 + 0.12, 1.2);
    // Brass fittings by the toilet: health faucet and paper holder.
    S.b(1.28, 0.06, 2.55, 0.08, 0.15, 0.08, brass, 0, 0.02);
    S.l(1.28, 0.09, 2.52, 1.35, 0.1, 1.0, 0.012, brass);
    S.b(-0.9, 0.08, 2.4, 0.04, 0.04, 0.22, brass);
    S.c(-0.9, 0.16, 2.3, 0.07, 0.07, 0.3, mat("#f4efe4", "linen"));
    light(...S.p(0.4, 1.0), 6.0, 10, "#ffe0b0");
    v.block(0, -0.1, w, 1.2);
  }
  // ---- Standing lamps and plants for the drawing and dining areas ----
  const shadeGlow = new THREE.MeshStandardMaterial({
    color: 0xfff0d6,
    emissive: 0xffcf8f,
    emissiveIntensity: 1.0,
    roughness: 0.85,
    side: THREE.DoubleSide,
  });
  // Pleated linen with a diffusing liner and rolled metal edges.
  function readingLamp(x, z, h, small = false) {
    const f = frame(x, z, small ? Math.atan2(56, 57) : 0),
      r = small ? 0.432 : 0.602;
    f.c(0, 0, 0.018, r * 0.73, r * 0.79, 0.089, bronze);
    turned(
      f,
      0,
      0,
      0.105,
      [
        [0, 0],
        [r * 0.55, 0],
        [r * 0.5, 0.085],
        [r * 0.23, h * 0.27],
        [0.071, h * 0.29],
        [0, h * 0.29],
      ],
      travertine,
    );
    f.c(0, 0, 0.105 + h * 0.28, 0.036, 0.036, h * 0.72 - 0.63, brass);
    const pleat = ivory.clone();
    pleat.side = THREE.DoubleSide;
    pleat.emissive.set(0xffc581);
    pleat.emissiveIntensity = 0.37;
    surface(
      f,
      112,
      3,
      (t, v) => {
        const a = t * 2 * pi,
          d = r * (1 - 0.284 * v) + 0.019 * Math.cos(56 * a);
        return [d * Math.cos(a), h - 1 + v, d * Math.sin(a)];
      },
      pleat,
    );
    for (const v of [0, 1]) {
      const radius = r * (1 - 0.284 * v);
      f.mesh(
        new THREE.TorusGeometry(radius, 0.014, 6, 56).rotateX(pi / 2),
        bronze,
        0,
        0,
        h - 1 + v,
      );
      f.c(0, 0, h - 0.986 + 0.949 * v, radius - 0.024, radius - 0.024, 0.018, shadeGlow);
    }
    f.block(0, 0, 1.1, small ? 0.8 : 1.1);
    light(x, z, h - 0.53, 14, "#ffdeb1");
  }
  readingLamp(44, 383, 5.16, true);
  readingLamp(40, 602, 5.54);
  readingLamp(430, 752, 5.54);
  plant(frame(428, 636), 0, 0, 1.15);
  const ficus = frame(262, 377);
  ficus.block(0, 0, 0.88 * 1.1, 0.88 * 1.1);
  pot(ficus, 0, 0, 0, 0.517, 0.88, stone);
  const green = leaf.clone();
  green.side = THREE.DoubleSide;
  for (let j = 0; j < 18; j++) {
    const a = j * 2.4,
      x = 0.37 * Math.sin(a),
      z = 0.37 * Math.cos(a),
      y = 0.98 + j * 0.117;
    ficus.l(0, 0, 0.82, x, z, y, 0.014, walnut);
    surface(
      ficus,
      6,
      14,
      (u, t) => {
        const w = (u - 0.5) * 0.39 * Math.sin(t * pi) ** 0.71;
        return [
          x * (1 + t) + w * Math.cos(a),
          y + 0.36 * Math.sin(2.6 * t) - 0.34 * Math.abs(w),
          z * (1 + t) - w * Math.sin(a),
        ];
      },
      green,
    );
  }

  // ---- Balconies: warm teak, woven rugs, slatted screens, lanterns, planters ----
  const weave = mat("#c9b08a", "linen"),
    weaveBand = mat("#8a5a3a", "linen"),
    planterStone = mat("#5c5147", "stone"),
    warmPanel = new THREE.MeshStandardMaterial({
      color: 0xf2d9b0,
      emissive: 0xffb866,
      emissiveIntensity: 0.55,
      roughness: 0.9,
    });
  function balconyRug(f, w, d) {
    f.b(0, 0, 0.03, w, 0.02, d, weave, 0, 0.01);
    for (const sd of [-1, 1]) f.b(0, sd * (d / 2 - 0.2), 0.05, w - 0.1, 0.01, 0.1, weaveBand);
    for (const sd of [-1, 1]) f.b(sd * (w / 2 - 0.2), 0, 0.05, 0.1, 0.01, d - 0.1, weaveBand);
  }
  function slatScreen(f, w, h, y = 0.5) {
    f.b(0, 0, y, w, h, 0.03, warmPanel);
    const n = Math.floor(w / 0.22);
    for (let i = 0; i < n; i++)
      f.b(-w / 2 + 0.11 + i * 0.22, 0.06, y, 0.09, h, 0.07, i % 2 ? walnut : oak);
    for (const yy of [y - 0.04, y + h]) f.b(0, 0.05, yy, w + 0.1, 0.06, 0.1, brass);
  }
  function lantern(f, u, v) {
    f.c(u, v, 0.02, 0.26, 0.28, 0.05, brass);
    f.mesh(new THREE.CylinderGeometry(0.17, 0.2, 0.95, 18, 1, true), shadeGlow, u, v, 0.55);
    for (let k = 0; k < 4; k++) {
      const a = (k * pi) / 2 + pi / 4;
      f.l(
        u + Math.cos(a) * 0.2,
        v + Math.sin(a) * 0.2,
        0.06,
        u + Math.cos(a) * 0.17,
        v + Math.sin(a) * 0.17,
        1.05,
        0.012,
        brass,
      );
    }
    f.c(u, v, 1.02, 0.22, 0.05, 0.1, brass);
    light(...f.p(u, v), 0.9, 5, "#ffcf8a");
  }
  function planter(f, u, v, len, lush = false) {
    f.b(u, v, 0.03, len, 0.75, 0.6, planterStone, 0, 0.04);
    f.block(u, v, len, 0.6);
    f.b(u, v, 0.77, len - 0.08, 0.04, 0.5, soil);
    if (lush) return borderPlanting(f, len, makeSeeded(728));
    const n = Math.floor(len / 0.5);
    for (let i = 0; i < n; i++) {
      const x = u - len / 2 + 0.3 + i * ((len - 0.6) / Math.max(1, n - 1));
      f.e(x, v, 1.15 + 0.15 * (i % 3), 0.42, 0.55 + 0.12 * (i % 3), 0.38, i % 2 ? leaf : leafLight);
      f.e(x + 0.1, v + 0.06, 1.0, 0.3, 0.38, 0.28, i % 2 ? leafLight : leaf);
    }
  }
  function ropeChair(f, side) {
    const q = frame(...f.p(side * 1.22, 0), side * 0.4);
    for (const i of [-1, 1])
      for (const j of [-1, 1]) {
        q.l(i * 0.73, j * 0.67, 0.058, i * 0.6, j * 0.5, 1.16, 0.062, oak);
        q.c(i * 0.73, j * 0.67, 0.05, 0.061, 0.056, 0.052, brass);
      }
    rounded(q, 0, 0, 1.07, 1.66, 0.18, 1.59, oak, 0.082);
    upholstered(q, 0, 0.042, 1.415, 1.58, 0.418, 1.47, velvet);
    scatter(q, 0, -0.458, 2.063, 1.392, 1.04, 0.392, ivory, 0, -0.173);
    const rail = (t, h) => {
      const a = (t - 0.5) * 4.36;
      return [
        (0.775 + 0.109 * h) * Math.sin(a),
        1.17 + h * (1.09 + 0.35 * Math.cos(a)),
        -(0.7 + 0.115 * h) * Math.cos(a),
      ];
    };
    for (const h of [0, 1])
      piping(
        q,
        Array.from({ length: 35 }, (_, i) => rail(i / 34, h)),
        0.052,
        oak,
      );
    // Two opposed diagonal cord runs form the open lattice.
    for (let i = 0; i <= 36; i++) {
      const [x, y, z] = rail(i / 36, 0);
      for (const delta of [-3, 3]) {
        if (i + delta < 0 || i + delta > 36) continue;
        const [X, Y, Z] = rail((i + delta) / 36, 1);
        q.l(x, z, y, X, Z, Y, 0.014, delta < 0 ? cord : taupe);
      }
      if (i % 9 === 0) {
        const [X, Y, Z] = rail(i / 36, 1);
        q.l(x, z, y, X, Z, Y, 0.043, timber);
        q.e(X, Z, Y, 0.109, 0.109, 0.109, timber);
      }
    }
    q.block(0, 0, 1.54, 1.43);
  }
  function terrace(x, z, angle, scale = 1, woven = false) {
    const f = frame(x, z, angle);
    if (woven) {
      ropeChair(f, -1);
      ropeChair(f, 1);
    } else {
      chair(f, -1.22, 0, -0.4, ivory);
      chair(f, 1.22, 0, 0.4, taupe);
    }
    if (woven) {
      turned(
        f,
        0,
        0.76,
        0.051,
        [
          [0, 0],
          [0.43, 0],
          [0.44, 0.08],
          [0.25, 0.44],
          [0.215, 0.8],
          [0.353, 1.049],
          [0, 1.049],
        ],
        travertine,
      );
      f.c(0, 0.76, 1.1, 0.432, 0.432, 0.044, bronze);
      turned(
        f,
        0,
        0.76,
        1.144,
        [
          [0, 0],
          [0.515, 0],
          [0.602, 0.045],
          [0.602, 0.097],
          [0.57, 0.116],
          [0, 0.116],
        ],
        timber,
      );
    } else {
      f.c(0, 0.76, 0.03, 0.09, 0.39, 1.13, brass);
      f.c(0, 0.76, 1.16, 0.54, 0.5, 0.1, stone);
    }
    vase(f, 0, 0.76, 1.26, 0.14, 0.27, clay);
    if (!woven) plant(f, -2.28, -0.9, scale);
    else {
      f.block(-2.28, -0.9, 0.88 * scale, 0.88 * scale);
      pot(f, -2.28, -0.9, 0, 0.47 * scale, 0.8 * scale, stone);
      const foliage = [leaf.clone(), leafLight.clone(), mat("#334828").clone()];
      for (const m of foliage) m.side = THREE.DoubleSide;
      for (let i = 0; i < 16; i++) {
        const a = i * 2.4,
          r = 0.16 + 0.024 * i,
          height = 2.98 - 0.097 * i;
        const x = -2.28 + r * Math.cos(a),
          z = -0.9 + r * Math.sin(a);
        f.l(-2.28, -0.9, 0.89, x, z, height, 0.014, leaf);
        surface(
          f,
          6,
          14,
          (u, t) => {
            const width = (2 * u - 1) * 0.205 * Math.sin(pi * t) ** 0.72;
            const reach = t * (0.41 + 0.02 * i);
            return [
              x + reach * Math.cos(a) - width * Math.sin(a),
              height + 0.74 * t - 0.58 * t * t + 0.32 * Math.sin(pi * t) - 0.4 * Math.abs(width),
              z + reach * Math.sin(a) + width * Math.cos(a),
            ];
          },
          foliage[i % 3],
        );
      }
    }
  }
  terrace(168, 264, 0, 1.22, true);
  terrace(631, 109, pi, 1.0);
  const sageBalcony = frame(458, 163, pi / 2);
  chair(sageBalcony, 0, 0, -0.15, sage);
  plant(sageBalcony, -1.32, -1.0, 0.93);
  const eastBalcony = frame(1121, 439, pi);
  chair(eastBalcony, 0, 0, -0.43, taupe);
  plant(eastBalcony, -0.89, 0.1, 0.74);
  // Living balcony
  const screen = frame(279.5, 276, -pi / 2);
  for (const y of [0.37, 3.55, 6.63]) screen.b(0, 0, y, 5.59, 0.094, 0.084, bronze);
  for (let i = -13; i <= 13; i++)
    screen.b(i * 0.205, 0.102, 0.291, 0.104, 6.48, 0.149, timber, 0.32, 0.019);
  for (const u of [-1.673, 1.673]) {
    screen.b(u, 0.212, 3.6, 0.229, 1.633, 0.103, bronze);
    screen.c(u, 0.362, 3.74, 0.106, 0.106, 1.333, shadeGlow);
    for (const y of [3.65, 5.07]) screen.c(u, 0.362, y, 0.119, 0.119, 0.096, bronze);
  }
  balconyRug(frame(168, 268), 6.6, 4.4);
  planter(frame(170, 207, 0), 0, 0, 6.4, true);
  const patio = frame(168, 264);
  contact(patio, 0, 0.76, 0.065, 1.42, 1.34);
  for (const side of [-1, 1]) {
    const seat = frame(...patio.p(side * 1.22, 0), side * 0.4);
    contact(seat, 0, 0, 0.065, 2.65, 2.45);
    for (const x of [-0.71, 0.71])
      for (const z of [-0.68, 0.68]) contact(seat, x, z, 0.068, 0.43, 0.39);
    scatter(
      seat,
      0.05 * side,
      -0.105,
      1.899,
      1.08,
      0.579,
      0.296,
      side < 0 ? moss : saddle,
      -0.09 * side,
      -0.21,
    );
  }
  for (const [x, z] of deckLanterns) lantern(frame(x, z), 0, 0);
  // Sage bedroom balcony
  balconyRug(frame(458, 160), 4.4, 3.4);
  planter(frame(470, 61, 0), 0, 0, 4.6);
  lantern(frame(512, 215), 0, 0);
  lantern(frame(430, 215), 0, 0);
  // Primary bedroom balcony
  balconyRug(frame(631, 112), 6.2, 3.6);
  planter(frame(632, 61, 0), 0, 0, 6.6);
  lantern(frame(556, 150), 0, 0);
  lantern(frame(712, 150), 0, 0);
  // Guest balcony
  slatScreen(frame(1001.5, 462, pi / 2), 3.8, 6.2);
  balconyRug(frame(1104, 462), 3.4, 3.2);
  planter(frame(1090, 415, 0), 0, 0, 3.6);
  lantern(frame(1138, 508), 0, 0);
  const laundry = frame(556, 994, pi);
  laundry.b(0, 0, 0.06, 2.24, 2.83, 2.08, china, 0, 0.13);
  laundry.e(0, 1.04, 1.35, 1.47, 1.47, 0.11, steel);
  laundry.e(0, 1.11, 1.35, 1.16, 1.16, 0.08, black);
  laundry.b(0, 1.065, 2.46, 1.86, 0.22, 0.05, steel);
  laundry.block(0, 0, 2.24, 2.08);
  const utility = frame(660, 970, pi);
  utility.b(0, 0, 0.12, 2.61, 2.45, 0.99, ash, 0, 0.035);
  utility.b(0, 0, 2.57, 2.66, 0.12, 1.04, stone);
  utility.block(0, 0, 2.61, 0.99);
  pot(utility, 0.61, 0, 2.69, 0.21, 0.31, clay);
  plant(frame(432, 1044), 0, 0, 0.79);
  // Select architectural switches and skirting-level outlets at occupied walls.
  for (const [x, z, a] of [
    [25.7, 791, pi / 2],
    [465, 518, pi],
    [674, 518, pi],
    [712, 636, 0],
  ]) {
    const f = frame(x, z, a);
    f.b(0, 0.04, 3.47, 0.34, 0.4, 0.06, china, 0, 0.027);
    for (const u of [-0.07, 0.07]) f.b(u, 0.076, 3.56, 0.087, 0.19, 0.011, stone);
  }
}
