import * as T from "three";
import { ceilings, SOFFIT, inset } from "./ceilings.js";

// Sample all concealed runs into a local irradiance volume. Its red and green
// channels carry upward and downward light, respectively. Each material then
// receives the wash according to its world-space position and normal.
const RES = [148, 36, 140],
  SIZE = [49, 11.5, 46.5];
// Endpoints in tracing coordinates, mounting height (ft), direction, throw
// (ft), intensity, receiving room, and whether the run needs a plaster lip.
const runs = [
  [31, 382, 31, 603, 8.95, 1, 4.3, 2.8, "living", true],
  [272, 393, 272, 518, 7.79, 1, 3.1, 2.2, "living", true],
  [267, 395, 267, 515, 0.67, -1, 2.2, 1.65, "living"],
  [437, 644, 437, 745, 8.99, 1, 3.5, 2.4, "living", true],
  [32, 779, 32, 853, 8.98, 1, 3.1, 2, "foyer", true],
  [838, 240, 838, 435, 7.04, 1, 3.4, 2.65, "master"],
  [700, 280, 700, 394, 0.45, -1, 1.65, 0.78, "master"],
  [291, 288, 291, 477, 5.77, 1, 3.4, 2.35, "sage"],
  [889, 789, 1074, 789, 4.25, 1, 3.45, 2.5, "guest"],
  [600, 621, 675, 621, 8.96, 1, 3, 1.5, "passage", true],
  [325, 787, 325, 896, 5.23, -1, 3, 2.35, "kitchen"],
  [226, 1051, 335, 1051, 4.51, -1, 2.55, 1.85, "kitchen"],
  [768, 640, 768, 760, 3.88, -1, 1.5, 1.35, "study"],
  [768, 640, 768, 760, 4.98, -1, 1.5, 1.35, "study"],
  [768, 640, 768, 760, 6.08, -1, 1.5, 1.35, "study"],
  [768, 640, 768, 760, 7.18, -1, 1.5, 1.35, "study"],
  [975, 458, 975, 504, 0.68, -1, 1.45, 1.15, "masterBath"],
  [568, 636, 568, 673, 0.67, -1, 1.4, 1.05, "commonBath"],
  [805, 918, 841, 918, 0.67, -1, 1.4, 1.05, "guestBath"],
];
let dim = 1,
  mood = "Daylight",
  strip;
const power = { value: 0 },
  field = { value: null };
function update() {
  const level = { Daylight: 0.1, "Golden hour": 0.78, Night: 1.2 }[mood] * dim;
  power.value = level;
  if (strip) {
    strip.color.setRGB(
      0.18 + level * 0.59,
      0.135 + level * 0.27,
      0.085 + level * 0.11,
    );
    strip.emissive.setRGB(level * 2.4, level * 1.18, level * 0.44);
  }
}
export function indirectMood(name) {
  mood = name;
  update();
}
export function dimIndirect(value) {
  dim = T.MathUtils.clamp(value, 0, 1);
  update();
}
export function installRuns({ box, mat, rooms }) {
  strip = new T.MeshStandardMaterial({ roughness: 0.71 });
  const wood = mat("#b29473", "oak"),
    trim = mat("#e8ddc9", "plaster");
  const [nx, ny, nz] = RES,
    data = new Uint8Array(nx * ny * nz * 4);
  // Perimeter slots of the floating soffits, one run per panel edge.
  const slots = [];
  for (const c of ceilings)
    if (c.tray)
      c.panel.forEach((p, i) => {
        const q = c.panel[(i + 1) % c.panel.length];
        if (Math.hypot(q[0] - p[0], q[1] - p[1]) > 10)
          slots.push([p[0], p[1], q[0], q[1], SOFFIT + 0.15, 1, 3.6, 2.6, c.id, "tray"]);
      });
  // Bathrooms: a concealed LED ledge runs around the ceiling line of each room.
  for (const c of ceilings)
    if (["masterBath", "commonBath", "powder", "guestBath"].includes(c.id)) {
      const ring = inset(c.outline, 13);
      ring.forEach((p, i) => {
        const q = ring[(i + 1) % ring.length],
          len = Math.hypot(q[0] - p[0], q[1] - p[1]);
        if (len < 44) return;
        const ux = (q[0] - p[0]) / len,
          uz = (q[1] - p[1]) / len;
        slots.push([p[0] + ux * 5, p[1] + uz * 5, q[0] - ux * 5, q[1] - uz * 5, 9.12, 1, 3.4, 2.2, c.id, true]);
      });
    }
  for (const [xp, zp, up, vp, y, sign, range, strength, room, cove] of [...runs, ...slots]) {
    const [x, z, u, v] = [xp, zp, up, vp].map((p) => p / 24),
      cx = (xp + up) / 2,
      cz = (zp + vp) / 2;
    const len = Math.hypot(u - x, v - z),
      rot = x !== u ? 0 : Math.PI / 2;
    if (cove === "tray") {
      box(cx, cz, y - 0.15, len + 0.1, 0.15, 0.12, trim, rot);
    } else if (cove) {
      box(cx, cz, y - 0.23, len + 0.12, 0.22, 0.52, trim, rot, 0.035);
      box(cx, cz, y - 0.025, len, 0.06, 0.38, wood, rot, 0.012);
    }
    box(cx, cz, y - 0.01, len, 0.024, cove ? 0.095 : 0.053, strip, rot);
    const poly = rooms.find((r) => r.id === room).poly,
      rx = poly.map((p) => p[0] / 24),
      rz = poly.map((p) => p[1] / 24);
    const bounds = [
      [
        Math.max(Math.min(...rx) - 0.2, Math.min(x, u) - range),
        Math.min(Math.max(...rx) + 0.2, Math.max(x, u) + range),
      ],
      [Math.max(0, y - range), Math.min(11, y + range)],
      [
        Math.max(Math.min(...rz) - 0.2, Math.min(z, v) - range),
        Math.min(Math.max(...rz) + 0.2, Math.max(z, v) + range),
      ],
    ];
    const lo = bounds.map(([a], i) =>
        Math.max(0, Math.floor((a * RES[i]) / SIZE[i])),
      ),
      hi = bounds.map(([, b], i) =>
        Math.min(RES[i] - 1, Math.ceil((b * RES[i]) / SIZE[i])),
      );
    for (let k = lo[2]; k <= hi[2]; k++)
      for (let j = lo[1]; j <= hi[1]; j++)
        for (let i = lo[0]; i <= hi[0]; i++) {
          const X = ((i + 0.5) * SIZE[0]) / nx,
            Z = ((k + 0.5) * SIZE[2]) / nz,
            Y = ((j + 0.5) * SIZE[1]) / ny;
          const dx = X - T.MathUtils.clamp(X, Math.min(x, u), Math.max(x, u)),
            dz = Z - T.MathUtils.clamp(Z, Math.min(z, v), Math.max(z, v));
          const dy = Y - y,
            h = dy * sign,
            dist = Math.hypot(dx, dy, dz);
          if (dist >= range || h < -0.36) continue;
          const roll = 1 - T.MathUtils.smoothstep(dist, range * 0.58, range),
            beam = T.MathUtils.clamp(0.36 + h / (0.35 + dist), 0, 1);
          const amount =
              (strength * roll * beam) /
              (0.72 + 0.78 * dist + 0.31 * dist * dist),
            byte = 4 * (i + nx * (j + k * ny)) + (sign > 0 ? 0 : 1);
          data[byte] = Math.min(255, data[byte] + Math.round(amount * 60));
        }
  }
  const texture = new T.Data3DTexture(data, ...RES);
  texture.minFilter = texture.magFilter = T.LinearFilter;
  texture.needsUpdate = true;
  field.value = texture;
  update();
}
export function receiveIndirect(material) {
  if (
    !material.isMeshStandardMaterial ||
    material === strip ||
    material.transparent ||
    material.userData.indirect
  )
    return;
  material.userData.indirect = true;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.ledField = field;
    shader.uniforms.ledPower = power;
    shader.vertexShader =
      "varying vec3 ledPosition;\n" +
      shader.vertexShader.replace(
        "#include <project_vertex>",
        "#include <project_vertex>\n ledPosition = (modelMatrix * vec4(transformed, 1.)).xyz;",
      );
    shader.fragmentShader =
      "varying vec3 ledPosition;\nuniform highp sampler3D ledField;\nuniform float ledPower;\n" +
      shader.fragmentShader.replace(
        "#include <opaque_fragment>",
        `
    vec2 ledIrradiance = texture(ledField, ledPosition / vec3(49.,11.5,46.5)).rg * 4.25;
    vec3 ledNormal = inverseTransformDirection(normal, viewMatrix);
    float ledFacing = dot(ledIrradiance, vec2(.69-.30*ledNormal.y, .69+.30*ledNormal.y));
    outgoingLight += diffuseColor.rgb * (1.-metalnessFactor) * vec3(1.,.55,.245) * ledFacing * ledPower;
    #include <opaque_fragment>`,
      );
  };
  material.customProgramCacheKey = () => "residence-led-volume-v1";
}
