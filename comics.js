// Painted details for the feature wall in Guest bedroom: the glowing wing emblem and the moon lamp.

// Seeded random so every load paints the same posters.
function makeRandom(seed) {
  let s = seed >>> 0;
  return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;
}

// A large bat-wing emblem of my own drawing: a dark body with scalloped wings and a warm glowing
// edge. It is painted with transparency so it can be lit as an emissive sign.
export function wingEmblemTexture(THREE, W, H) {
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const c = canvas.getContext("2d");
  const cx = W / 2,
    cy = H * 0.5,
    sx = W * 0.47,
    sy = H * 0.9;
  const half = [
    [0, -0.27], [0.03, -0.37], [0.06, -0.29], [0.09, -0.28], [0.12, -0.22], [0.24, -0.27], [0.45, -0.27], [0.7, -0.2],
    [0.98, -0.04], [0.88, 0.0], [0.82, 0.1], [0.72, 0.03], [0.66, 0.2], [0.55, 0.1], [0.45, 0.3], [0.34, 0.14],
    [0.22, 0.32], [0.12, 0.12], [0.07, 0.2], [0, 0.4],
  ];
  const pts = [...half, ...half.slice(1, -1).reverse().map(([x, y]) => [-x, y])];
  const trace = () => {
    c.beginPath();
    pts.forEach(([x, y], i) => c[i ? "lineTo" : "moveTo"](cx + x * sx, cy + y * sy));
    c.closePath();
  };
  c.lineJoin = "round";
  // Body fill with a faint top-to-bottom sheen.
  trace();
  const g = c.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, "#161b27");
  g.addColorStop(1, "#06080d");
  c.fillStyle = g;
  c.fill();
  // Warm neon edge: a wide soft pass and a bright thin pass.
  c.shadowColor = "#ff9a3c";
  c.shadowBlur = W * 0.035;
  c.strokeStyle = "#ffb560";
  c.lineWidth = W * 0.006;
  trace();
  c.stroke();
  c.shadowBlur = W * 0.008;
  c.strokeStyle = "#ffe0b0";
  c.lineWidth = W * 0.0026;
  trace();
  c.stroke();
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

// A moon for the shelf lamp: pale cream with soft craters.
export function moonTexture(THREE, S) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = S;
  const c = canvas.getContext("2d");
  const rnd = makeRandom(5);
  const g = c.createLinearGradient(0, 0, S, S);
  g.addColorStop(0, "#fff0c8");
  g.addColorStop(1, "#e9cd96");
  c.fillStyle = g;
  c.fillRect(0, 0, S, S);
  for (let i = 0; i < 70; i++) {
    const r = S * (0.01 + rnd() * rnd() * 0.09),
      x = rnd() * S,
      y = rnd() * S;
    c.fillStyle = "rgba(150,110,60," + (0.08 + rnd() * 0.18) + ")";
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = "rgba(255,245,220,0.25)";
    c.lineWidth = 1.5;
    c.beginPath();
    c.arc(x - r * 0.1, y - r * 0.1, r, 0, Math.PI * 2);
    c.stroke();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function glowTexture(THREE, rgb = "255,196,110") {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const x = c.getContext("2d"),
    g = x.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, "rgba(" + rgb + ",0.55)");
  g.addColorStop(0.45, "rgba(" + rgb + ",0.2)");
  g.addColorStop(1, "rgba(" + rgb + ",0)");
  x.fillStyle = g;
  x.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(c);
}
