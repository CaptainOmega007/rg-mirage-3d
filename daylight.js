import * as T from "three";
import { walls } from "./plan.js";

// Bake a plan-space approximation of diffuse skylight once at startup.
// Trace visibility to glazing, then scatter the first hit's light a second
// time. Closed walls stop each path. Doors remain open as in the tour.
export const bounceMap = { value: null };
export const daylight = { value: new T.Color() };
export function bakeDaylight() {
  const width = 200,
    height = 192,
    step = 6,
    count = width * height;
  const cells = new Uint8Array(count),
    rays = 24;
  const field = new Uint8Array(count * 4);
  for (const [x, z, X, Z, type] of walls) {
    if (type === "door" || type === "rail") continue;
    for (let j = Math.round(z / step); j <= Math.round(Z / step); j++)
      for (let i = Math.round(x / step); i <= Math.round(X / step); i++)
        cells[i + j * width] = type === "window" || type === "slider" ? 2 : 1;
  }
  const hits = new Int32Array(count * rays).fill(-1);
  const direct = new Float32Array(count);
  for (let a = 0; a < rays; a++) {
    const dx = Math.cos(((a + 0.5) * 2 * Math.PI) / rays),
      dz = Math.sin(((a + 0.5) * 2 * Math.PI) / rays);
    for (let k = 0; k < count; k++) {
      if (cells[k]) continue;
      let x = (k % width) + 0.5,
        z = Math.floor(k / width) + 0.5,
        last = k;
      for (let t = 1; t <= 66; t++) {
        x += dx;
        z += dz;
        if (x < 0 || x >= width || z < 0 || z >= height) break;
        const hit = Math.floor(x) + width * Math.floor(z);
        if (cells[hit]) {
          if (cells[hit] === 2) direct[k] += 1 / (1 + (t * t) / 720) / rays;
          else hits[k * rays + a] = last;
          if (t <= 6) field[k * 4 + 1] += Math.round((7 - t) * 1.7);
          break;
        }
        last = hit;
      }
    }
  }
  for (let k = 0; k < count; k++) {
    let energy = direct[k];
    for (let a = 0; a < rays; a++) {
      const hit = hits[k * rays + a];
      if (hit >= 0) energy += (direct[hit] * 0.62) / rays;
    }
    field[k * 4] = Math.min(255, Math.round(energy * 465));
    if (cells[k]) field[k * 4 + 1] = 145;
    if (cells[k] === 2) field[k * 4] = 195;
    field[k * 4 + 3] = 255;
  }
  const map = new T.DataTexture(field, width, height);
  map.minFilter = map.magFilter = T.LinearFilter;
  map.needsUpdate = true;
  bounceMap.value = map;
}
