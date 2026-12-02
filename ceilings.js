import { rooms } from "./plan.js";

// Floating-panel ceilings. The structural slab sits at 10 ft. Every interior room
// carries a finished soffit at 9.5 ft; the principal rooms hold that soffit back
// from the walls so a lit slot washes the slab above (a "floating" POP ceiling).
export const SLAB = 10,
  SOFFIT = 9.5,
  TRAY_GAP = 0.85 * 24; // plan units (24 per foot)
export const trayRooms = ["living", "master", "sage", "guest", "study"];

// Merge tiny jogs in the traced outline so the offset stays well behaved.
function simplify(poly) {
  let pts = poly.map((p) => [...p]);
  for (let pass = 0; pass < 3; pass++) {
    const out = [];
    for (const p of pts) {
      const last = out[out.length - 1];
      if (last && Math.hypot(p[0] - last[0], p[1] - last[1]) < 16) {
        // Snap the pair onto one line instead of keeping a 3 px step.
        continue;
      }
      out.push(p);
    }
    pts = out;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i],
        b = pts[(i + 1) % pts.length];
      if (Math.abs(a[0] - b[0]) < 8) a[0] = b[0] = (a[0] + b[0]) / 2;
      if (Math.abs(a[1] - b[1]) < 8) a[1] = b[1] = (a[1] + b[1]) / 2;
    }
    pts = pts.filter((p, i) => {
      const a = pts[(i + pts.length - 1) % pts.length],
        b = pts[(i + 1) % pts.length];
      return Math.abs((p[0] - a[0]) * (b[1] - p[1]) - (p[1] - a[1]) * (b[0] - p[0])) > 1;
    });
  }
  return pts;
}
function area(p) {
  let s = 0;
  for (let i = 0; i < p.length; i++) {
    const a = p[i],
      b = p[(i + 1) % p.length];
    s += a[0] * b[1] - b[0] * a[1];
  }
  return s / 2;
}
export function inset(poly, d) {
  const sign = area(poly) > 0 ? 1 : -1,
    n = poly.length,
    lines = [];
  for (let i = 0; i < n; i++) {
    const a = poly[i],
      b = poly[(i + 1) % n],
      dx = b[0] - a[0],
      dz = b[1] - a[1],
      l = Math.hypot(dx, dz) || 1;
    // Inward normal for the winding sign.
    const nx = (-dz / l) * sign,
      nz = (dx / l) * sign;
    lines.push([a[0] + nx * d, a[1] + nz * d, dx, dz]);
  }
  const out = [];
  for (let i = 0; i < n; i++) {
    const p = lines[(i + n - 1) % n],
      q = lines[i];
    const det = p[2] * q[3] - p[3] * q[2];
    if (Math.abs(det) < 1e-6) {
      out.push([q[0], q[1]]);
      continue;
    }
    const t = ((q[0] - p[0]) * q[3] - (q[1] - p[1]) * q[2]) / det;
    out.push([p[0] + p[2] * t, p[1] + p[3] * t]);
  }
  return out;
}
export const ceilings = rooms
  .filter((r) => !r.outdoor)
  .map((r) => {
    const tray = trayRooms.includes(r.id);
    const base = simplify(r.poly);
    return { id: r.id, tray, outline: base, panel: tray ? inset(base, TRAY_GAP) : r.poly };
  });
