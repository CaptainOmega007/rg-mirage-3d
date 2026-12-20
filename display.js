import * as T from "three";
import { glowTexture } from "./comics.js";

const metal = (color, roughness = 0.32, metalness = 0.68) =>
  new T.MeshStandardMaterial({ color, roughness, metalness });
const lit = (color, intensity) =>
  new T.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: intensity });
function relief(shape, depth, bevel) {
  const geo = new T.ExtrudeGeometry(shape, {
    depth,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 3,
    curveSegments: 22,
  });
  geo.translate(0, 0, -depth / 2);
  return geo;
}
function halo(f, x, y, w, h, opacity) {
  f.mesh(
    new T.PlaneGeometry(w, h),
    new T.MeshBasicMaterial({
      map: glowTexture(T, "255,165,72"),
      transparent: true,
      opacity,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
    x,
    0.054,
    y,
  );
}
function crest(f, brass, black) {
  const path = new T.Shape();
  path.moveTo(0, 0.315);
  path.lineTo(0.065, 0.314);
  path.lineTo(0.122, 0.475);
  path.bezierCurveTo(0.107, 0.18, 0.23, 0.115, 0.355, 0.36);
  path.bezierCurveTo(0.64, 0.55, 1.04, 0.55, 1.276, 0.51);
  path.bezierCurveTo(1.052, 0.399, 1.016, 0.194, 1.082, 0.026);
  path.bezierCurveTo(0.82, 0.136, 0.649, 0.003, 0.665, -0.208);
  path.bezierCurveTo(0.393, -0.06, 0.177, -0.21, 0, -0.599);
  path.bezierCurveTo(-0.177, -0.21, -0.393, -0.06, -0.665, -0.208);
  path.bezierCurveTo(-0.649, 0.003, -0.82, 0.136, -1.082, 0.026);
  path.bezierCurveTo(-1.016, 0.194, -1.052, 0.399, -1.276, 0.51);
  path.bezierCurveTo(-1.04, 0.55, -0.64, 0.55, -0.355, 0.36);
  path.bezierCurveTo(-0.23, 0.115, -0.107, 0.18, -0.122, 0.475);
  path.lineTo(-0.065, 0.314);
  path.lineTo(0, 0.315);
  halo(f, 0, 6.91, 3.95, 2.71, 0.64);
  // Three bevels keep the illuminated lip visible around the concave scallops.
  const layer = (geometry, material, u, v, y) =>
    f.mesh(geometry, material, u + 0.04, v, y).scale.set(0.89, 0.95, 1);
  layer(relief(path, 0.035, 0.033), lit(0xffb33d, 2.1), 0, 0.106, 6.92);
  layer(relief(path, 0.037, 0.019), brass, 0, 0.165, 6.92);
  layer(relief(path, 0.025, 0.007), black, 0, 0.203, 6.92);
}
function lunarLamp(f, top, map, brass, black) {
  const x = 2.318,
    z = 0.362,
    y = top + 0.55,
    r = 0.352;
  halo(f, x, y, 1.86, 1.86, 0.68);
  f.c(x, z, top, 0.244, 0.256, 0.048, black);
  f.c(x, z, top + 0.048, 0.237, 0.244, 0.012, brass);
  f.c(x, z, top + 0.06, 0.103, 0.179, 0.046, black);
  f.c(x, z, top + 0.106, 0.068, 0.084, 0.094, brass);
  f.c(x, z, top + 0.182, 0.142, 0.094, 0.044, black);
  const moon = new T.MeshStandardMaterial({
    map,
    emissiveMap: map,
    emissive: 0xffd49b,
    emissiveIntensity: 1.04,
    bumpMap: map,
    bumpScale: 0.019,
    roughness: 0.91,
  });
  f.mesh(new T.SphereGeometry(r, 80, 52), moon, x, z, y).rotateY(-Math.PI / 2);
  f.mesh(new T.TorusGeometry(0.454, 0.013, 10, 96), brass, x, z, y);
  for (const s of [-1, 1]) {
    const a = 0.45;
    f.l(
      x + s * r * 0.98 * Math.cos(a),
      z,
      y + s * r * 0.98 * Math.sin(a),
      x + s * 0.458 * Math.cos(a),
      z,
      y + s * 0.458 * Math.sin(a),
      0.015,
      brass,
    );
    f.e(x + s * 0.454 * Math.cos(a), z, y + s * 0.454 * Math.sin(a), 0.048, 0.048, 0.048, black);
  }
}
export function guestDisplay(f, top, map, brass) {
  const black = metal(0x0e111b, 0.33, 0.52);
  crest(f, brass, black);
  interceptor(f, top, brass, black);
  lunarLamp(f, top, map, brass, black);
}
function interceptor(f, top, brass, black) {
  const x = 0.776,
    z = 0.358,
    base = top + 0.055;
  const paint = metal(0x344050, 0.22, 0.58),
    graphite = metal(0x667382, 0.34),
    rubber = metal(0x111216, 0.87, 0.04),
    glass = metal(0x35556a, 0.095, 0.43),
    head = lit(0xdef6ff, 3),
    red = lit(0xff2310, 1.9);
  f.b(x, z, top, 1.89, 0.055, 0.634, black, 0, 0.019);
  f.b(x, z + 0.317, top + 0.016, 1.83, 0.007, 0.005, brass);
  const mesh = (geo, m, u, v, h) => f.mesh(geo, m, x + u, z + v, base + h);
  const panel = (outline, m, v, depth, bevel = 0.006) =>
    mesh(
      relief(new T.Shape(outline.map(([u, h]) => new T.Vector2(u, h))), depth, bevel),
      m,
      0,
      v,
      0,
    );
  panel(
    [
      [-0.85, 0.097],
      [-0.88, 0.222],
      [-0.68, 0.283],
      [-0.3, 0.26],
      [0.34, 0.209],
      [0.79, 0.163],
      [0.897, 0.091],
      [0.81, 0.063],
      [-0.67, 0.066],
    ],
    paint,
    0,
    0.374,
    0.014,
  );
  panel(
    [
      [-0.39, 0.236],
      [-0.214, 0.381],
      [-0.006, 0.358],
      [0.286, 0.204],
    ],
    glass,
    0,
    0.272,
    0.021,
  );
  panel(
    [
      [-0.45, 0.254],
      [-0.218, 0.406],
      [0.014, 0.379],
      [0.034, 0.362],
      [-0.215, 0.376],
      [-0.37, 0.235],
    ],
    black,
    0,
    0.303,
  );
  // Slatted cooling deck above the exhaust, recessed intake between the hood ribs.
  for (let i = 0; i < 6; i++) {
    const u = -0.714 + i * 0.05;
    f.b(x + u, z, base + 0.295 - 0.004 * i, 0.031, 0.018, 0.243, graphite, 0, 0.005).rotateZ(-0.19);
  }
  panel(
    [
      [0.325, 0.216],
      [0.334, 0.252],
      [0.584, 0.206],
      [0.665, 0.178],
    ],
    black,
    0,
    0.122,
    0.004,
  );
  for (let i = 0; i < 5; i++) {
    f.b(x + 0.36 + i * 0.041, z, base + 0.245 - i * 0.0074, 0.014, 0.008, 0.102, graphite);
  }
  for (const s of [-1, 1]) {
    const side = (outline, m, v, d, b) => panel(outline, m, s * v, d, b);
    // Swept vertical stabilizers, side scoops, armored front fenders.
    side(
      [
        [-0.882, 0.188],
        [-0.926, 0.498],
        [-0.797, 0.466],
        [-0.385, 0.27],
        [-0.14, 0.21],
      ],
      paint,
      0.191,
      0.052,
    );
    side(
      [
        [-0.923, 0.5],
        [-0.797, 0.47],
        [-0.408, 0.287],
        [-0.74, 0.409],
      ],
      graphite,
      0.191,
      0.055,
      0.002,
    );
    side(
      [
        [-0.82, 0.201],
        [-0.735, 0.302],
        [-0.498, 0.323],
        [-0.203, 0.229],
        [-0.286, 0.108],
        [-0.715, 0.104],
      ],
      paint,
      0.205,
      0.092,
    );
    side(
      [
        [-0.356, 0.09],
        [-0.268, 0.243],
        [0.379, 0.171],
        [0.298, 0.092],
      ],
      graphite,
      0.194,
      0.039,
    );
    side(
      [
        [-0.294, 0.108],
        [-0.243, 0.219],
        [0.26, 0.17],
        [-0.078, 0.117],
      ],
      black,
      0.218,
      0.009,
    );
    side(
      [
        [0.202, 0.136],
        [0.45, 0.276],
        [0.631, 0.269],
        [0.856, 0.154],
        [0.875, 0.092],
        [0.571, 0.111],
      ],
      paint,
      0.201,
      0.094,
    );
    side(
      [
        [-0.378, 0.047],
        [0.351, 0.047],
        [0.284, 0.079],
        [-0.29, 0.118],
      ],
      black,
      0.216,
      0.072,
    );
    side(
      [
        [0.691, 0.192],
        [0.822, 0.16],
        [0.86, 0.122],
        [0.772, 0.135],
      ],
      head,
      0.249,
      0.006,
      0.002,
    );
    side(
      [
        [-0.874, 0.211],
        [-0.78, 0.226],
        [-0.796, 0.194],
        [-0.863, 0.183],
      ],
      red,
      0.223,
      0.006,
      0.002,
    );
    // Windscreen surround and twin ice-white running lamps follow the fender rake.
    f.l(
      x + 0.015,
      z + s * 0.142,
      base + 0.374,
      x + 0.3,
      z + s * 0.142,
      base + 0.218,
      0.008,
      graphite,
    );
    f.l(
      x + 0.681,
      z + s * 0.232,
      base + 0.252,
      x + 0.843,
      z + s * 0.232,
      base + 0.162,
      0.009,
      head,
    );
    f.l(x + 0.691, z + s * 0.2, base + 0.246, x + 0.816, z + s * 0.2, base + 0.178, 0.005, head);
    for (let i = 0; i < 5; i++) {
      const u = -0.23 + 0.036 * i;
      f.l(
        x + u,
        z + s * 0.226,
        base + 0.126,
        x + u + 0.022,
        z + s * 0.226,
        base + 0.195 - 0.004 * i,
        0.005,
        graphite,
      );
    }
    f.l(
      x - 0.129,
      z + s * 0.155,
      base + 0.37,
      x - 0.073,
      z + s * 0.155,
      base + 0.225,
      0.009,
      paint,
    );
    f.l(
      x + 0.303,
      z + s * 0.107,
      base + 0.226,
      x + 0.756,
      z + s * 0.066,
      base + 0.17,
      0.009,
      graphite,
    );
    for (const [u, r] of [
      [-0.575, 0.156],
      [0.552, 0.132],
    ]) {
      const disc = (radius, depth, v, m) =>
        mesh(new T.CylinderGeometry(radius, radius, depth, 40), m, u, v * s, r).rotateX(
          Math.PI / 2,
        );
      disc(r, 0.088, 0.247, rubber);
      mesh(new T.TorusGeometry(r * 0.855, r * 0.138, 8, 44), rubber, u, 0.285 * s, r);
      for (const v of [0.24, 0.261])
        mesh(new T.TorusGeometry(r * 0.996, 0.0025, 5, 40), black, u, v * s, r);
      disc(r * 0.692, 0.01, 0.294, black);
      mesh(new T.TorusGeometry(r * 0.641, 0.006, 8, 40), graphite, u, 0.302 * s, r);
      for (let i = 0; i < 10; i++) {
        const a = i * 0.2 * Math.PI;
        f.l(
          x + u,
          z + s * 0.301,
          base + r,
          x + u + 0.61 * r * Math.cos(a),
          z + s * 0.301,
          base + r + 0.61 * r * Math.sin(a),
          0.006,
          graphite,
        );
      }
      disc(0.029, 0.012, 0.305, brass);
      disc(0.017, 0.007, 0.313, black);
    }
    for (let j = 0; j < 3; j++) {
      const v = s * (0.092 + 0.038 * j);
      mesh(new T.CylinderGeometry(0.021, 0.025, 0.18, 14), graphite, -0.766, v, 0.284).rotateZ(
        Math.PI / 2,
      );
    }
  }
  f.b(x + 0.77, z, base + 0.051, 0.285, 0.022, 0.492, black, 0, 0.009);
  for (let i = -4; i <= 4; i++)
    f.b(x + 0.876, z + i * 0.024, base + 0.077, 0.022, 0.055, 0.009, graphite);
  mesh(new T.TorusGeometry(0.079, 0.016, 12, 40), graphite, -0.888, 0, 0.159).rotateY(Math.PI / 2);
  mesh(new T.TorusGeometry(0.049, 0.008, 8, 32), red, -0.891, 0, 0.159).rotateY(Math.PI / 2);
}
