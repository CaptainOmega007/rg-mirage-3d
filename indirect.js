import { rooms, walls } from "./plan.js";
import { bounceMap, daylight } from "./daylight.js";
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
  [836, 269, 836, 407, 4.41, 1, 3.4, 2.65, "master", "headboard"],
  [700, 280, 700, 394, 0.45, -1, 1.65, 0.78, "master"],
  [300, 314, 300, 452, 3.64, 1, 3.4, 2.35, "sage", "headboard"],
  [889, 789, 1074, 789, 4.25, 1, 3.45, 2.5, "guest", "headboard"],
  [600, 621, 675, 621, 8.96, 1, 3, 1.5, "passage", true],
  [178, 984, 178, 1045, 5.23, -1, 2.4, 1.85, "kitchen"],
  [325, 787, 325, 896, 5.23, -1, 3, 2.35, "kitchen"],
  [226, 1051, 335, 1051, 5.23, -1, 2.55, 1.85, "kitchen"],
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
const fixturePower = { value: new T.Vector2() };
let fixtureDim = 1;
export function dimFixturesField(amount) {
  fixtureDim = amount;
  update();
}
function update() {
  const brightness = { Daylight: 0.42, "Golden hour": 0.77, Night: 1 }[mood];
  fixturePower.value.set(brightness * fixtureDim, brightness);
  const level = { Daylight: 0.1, "Golden hour": 0.78, Night: 1.2 }[mood] * dim;
  power.value = level;
  if (strip) {
    strip.color.setRGB(0.18 + level * 0.59, 0.135 + level * 0.27, 0.085 + level * 0.11);
    strip.emissive.setRGB(level * 2.4, level * 1.18, level * 0.44);
  }
}
export function indirectMood(name) {
  daylight.value.set(name === "Night" ? 0x142641 : name === "Golden hour" ? 0xffb06a : 0xfff6e8);
  mood = name;
  update();
}
export function dimIndirect(value) {
  dim = T.MathUtils.clamp(value, 0, 1);
  update();
}
// Use the remaining volume channels for switched fixtures (blue) and
// decorative lamps (alpha). Clip each footprint to its room to limit spill.
function bakeFixtures(data, lamps, inside) {
  const [nx, ny, nz] = RES,
    [sx, sy, sz] = SIZE.map((size, i) => size / RES[i]);
  for (const { pos, intensity, direct, switched } of lamps) {
    if (direct) continue;
    const room = rooms.find((r) => inside(pos.x * 24, pos.z * 24, r.poly));
    if (!room) continue;
    // Ceiling downlights need enough throw to reach the floor at an angle.
    const downlight = switched && pos.y > 8.5;
    const range = downlight ? 14 : Math.max(pos.y + 1.5, 3.5);
    const strength = downlight ? 0.82 : switched ? 0.45 : 0.13;
    const channel = switched ? 2 : 3;
    for (let k = 0; k < nz; k++) {
      const z = (k + 0.5) * sz;
      if (Math.abs(z - pos.z) > range) continue;
      for (let i = 0; i < nx; i++) {
        const x = (i + 0.5) * sx;
        const horizontal = (x - pos.x) ** 2 + (z - pos.z) ** 2;
        if (horizontal >= range * range || !inside(x * 24, z * 24, room.poly)) continue;
        for (let j = 0; j < ny; j++) {
          const dy = (j + 0.5) * sy - pos.y;
          const d2 = horizontal + dy * dy;
          if (d2 >= range * range) continue;
          const roll = 1 - T.MathUtils.smoothstep(Math.sqrt(d2), range * 0.55, range);
          const flux = ((strength * intensity * roll) / (1.3 + d2)) * (dy > 0 ? 0.35 : 1);
          const byte = 4 * (i + nx * (j + ny * k)) + channel;
          data[byte] = Math.min(255, data[byte] + Math.round(100 * flux));
        }
      }
    }
  }
}
export function installRuns({ box, mat, rooms, lamps, inside }) {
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
        slots.push([
          p[0] + ux * 5,
          p[1] + uz * 5,
          q[0] - ux * 5,
          q[1] - uz * 5,
          9.12,
          1,
          3.4,
          2.2,
          c.id,
          true,
        ]);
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
    } else if (cove === true) {
      box(cx, cz, y - 0.23, len + 0.12, 0.22, 0.52, trim, rot, 0.035);
      box(cx, cz, y - 0.025, len, 0.06, 0.38, wood, rot, 0.012);
    }
    // These LEDs are concealed in the joinery. Only their bounced light is visible.
    if (cove !== "headboard") box(cx, cz, y - 0.01, len, 0.024, cove ? 0.095 : 0.053, strip, rot);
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
    const lo = bounds.map(([a], i) => Math.max(0, Math.floor((a * RES[i]) / SIZE[i]))),
      hi = bounds.map(([, b], i) => Math.min(RES[i] - 1, Math.ceil((b * RES[i]) / SIZE[i])));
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
          const amount = (strength * roll * beam) / (0.72 + 0.78 * dist + 0.31 * dist * dist),
            byte = 4 * (i + nx * (j + k * ny)) + (sign > 0 ? 0 : 1);
          data[byte] = Math.min(255, data[byte] + Math.round(amount * 60));
        }
  }
  bakeFixtures(data, lamps, inside);
  const texture = new T.Data3DTexture(data, ...RES);
  texture.minFilter = texture.magFilter = T.LinearFilter;
  texture.needsUpdate = true;
  field.value = texture;
  update();
}
// Horizontal slider on the north edge of the living room, in feet.
const [[left, north], [right]] = rooms.find((r) => r.id === "living").poly;
const opening = walls.find(
  ([x, z, u, v, type]) =>
    type === "slider" && z === north && v === north && x >= left && u <= right,
);
const slider =
  opening &&
  new T.Vector4(
    (opening[0] + opening[2]) / 48,
    (opening[2] - opening[0]) / 48 - 0.13,
    north / 24,
    right / 24 - 0.14,
  );
const stoneReflection = `
    // Soft image of the living slider on the polished stone. Intersect
    // the reflected viewing ray with the fixed glazing plane in feet.
    if (ledPosition.y < .025 && ledPosition.z > slider.z &&
        ledPosition.x < slider.w && cameraPosition.z > ledPosition.z && cameraPosition.y < 10.) {
      vec3 bounceRay = reflect(normalize(ledPosition-cameraPosition),ledNormal);
      float path = (ledPosition.z-slider.z)/max(.001,-bounceRay.z);
      vec2 hit = ledPosition.xy + bounceRay.xy*path;
      float blur = .17 + .28*path*roughnessFactor;
      vec2 edge = abs(hit-vec2(slider.x,4.04))-vec2(slider.y,3.94);
      float pane = 1.-smoothstep(-blur,blur,max(edge.x,edge.y));
      float fresnel = .035+.31*pow(1.-clamp(bounceRay.y,0.,1.),4.);
      outgoingLight += skyTint * pane * fresnel * 1.7 * (1.-roughnessFactor);
    }
`;
export function receiveIndirect(material) {
  const stone = !!(slider && material.userData.livingStone);
  if (
    !material.isMeshStandardMaterial ||
    material === strip ||
    material.transparent ||
    material.userData.indirect
  )
    return;
  material.userData.indirect = true;
  material.onBeforeCompile = (shader) => {
    if (stone) shader.uniforms.slider = { value: slider };
    shader.uniforms.planBounce = bounceMap;
    shader.uniforms.skyTint = daylight;
    shader.uniforms.ledField = field;
    shader.uniforms.ledPower = power;
    shader.uniforms.fixturePower = fixturePower;
    shader.vertexShader =
      "varying vec3 ledPosition;\n" +
      shader.vertexShader.replace(
        "#include <project_vertex>",
        "#include <project_vertex>\n ledPosition = (modelMatrix * vec4(transformed, 1.)).xyz;",
      );
    shader.fragmentShader =
      (stone ? "uniform vec4 slider;\n" : "") +
      "varying vec3 ledPosition;\nuniform highp sampler3D ledField;\nuniform vec2 fixturePower; uniform float ledPower; uniform sampler2D planBounce; uniform vec3 skyTint;\n" +
      shader.fragmentShader.replace(
        "#include <opaque_fragment>",
        `
    vec4 lightField = texture(ledField, ledPosition / vec3(49.,11.5,46.5));
    vec2 ledIrradiance = lightField.rg * 4.25;
    vec3 ledNormal = inverseTransformDirection(normal, viewMatrix);
    float ledFacing = dot(ledIrradiance, vec2(.69-.30*ledNormal.y, .69+.30*ledNormal.y));
    outgoingLight += diffuseColor.rgb * (1.-metalnessFactor) * vec3(1.,.55,.245) * ledFacing * ledPower;
    outgoingLight += diffuseColor.rgb * (1.-metalnessFactor) * vec3(1.,.73,.46)
      * dot(lightField.ba, fixturePower) * 2.55 * (.72+.28*ledNormal.y);
    vec2 bounce = texture2D(planBounce, ledPosition.xz / vec2(50.,48.)).rg;
    float nearEdge = 1. - smoothstep(0.,1.6,min(ledPosition.y,9.55-ledPosition.y));
    outgoingLight += diffuseColor.rgb * (1.-metalnessFactor) * skyTint * bounce.r * (.34-.095*ledNormal.y);
    outgoingLight *= 1. - bounce.g * (.09+.47*nearEdge);
    ${stone ? stoneReflection : ""}
    #include <opaque_fragment>`,
      );
  };
  material.customProgramCacheKey = () => (stone ? "residence-stone-v4" : "residence-led-volume-v4");
}
