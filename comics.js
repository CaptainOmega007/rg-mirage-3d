// Painted details for the feature wall in the guest bedroom: the glowing wing emblem and the moon lamp.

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
  texture.anisotropy = 16;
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

// Four dark, sunset-and-landscape motivational posters. All art and lettering are drawn here.
const POSTER_TEXT = [
  ["DISCIPLINE", "CREATES", "FREEDOM"],
  ["PROGRESS", "OVER", "PERFECTION"],
  ["THINK", "DEEPER"],
  ["KEEP", "GOING"],
];
function spaced(c, text, cx, y, gap) {
  const widths = [...text].map((ch) => c.measureText(ch).width);
  const total = widths.reduce((a, b) => a + b, 0) + gap * (text.length - 1);
  let x = cx - total / 2;
  [...text].forEach((ch, i) => {
    c.fillText(ch, x + widths[i] / 2, y);
    x += widths[i] + gap;
  });
}
function ridge(c, W, y0, amp, seed, color, step = 8) {
  const rnd = makeRandom(seed);
  const ph = [rnd() * 6, rnd() * 6, rnd() * 6];
  const Hh = c.canvas.height / c.getTransform().a;
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(0, Hh);
  for (let x = 0; x <= W; x += step) {
    const t = x / W;
    c.lineTo(x, y0 - amp * (0.55 * Math.sin(t * 5 + ph[0]) + 0.3 * Math.sin(t * 11 + ph[1]) + 0.15 * Math.sin(t * 23 + ph[2])));
  }
  c.lineTo(W, Hh);
  c.closePath();
  c.fill();
}
function pines(c, W, baseY, seed, color, n, h) {
  const rnd = makeRandom(seed);
  c.fillStyle = color;
  for (let i = 0; i < n; i++) {
    const x = rnd() * W, hh = h * (0.5 + rnd() * 0.7), w = hh * 0.22;
    c.beginPath();
    c.moveTo(x, baseY - hh);
    c.lineTo(x + w, baseY);
    c.lineTo(x - w, baseY);
    c.closePath();
    c.fill();
  }
}
export function motivationPoster(THREE, index) {
  const W = 480, H = 700;
  const canvas = document.createElement("canvas");
  canvas.width = W * 2;
  canvas.height = H * 2;
  const c = canvas.getContext("2d");
  c.scale(2, 2);
  const rnd = makeRandom(40 + index);
  const sky = c.createLinearGradient(0, 0, 0, H);
  if (index === 0) {
    [[0, "#120c0a"], [0.35, "#2a140c"], [0.58, "#a8420f"], [0.72, "#f0831f"], [1, "#2a1208"]].forEach(([p, col]) => sky.addColorStop(p, col));
  } else if (index === 1) {
    [[0, "#070b1d"], [0.5, "#101c3d"], [0.74, "#2a3558"], [1, "#0a0f20"]].forEach(([p, col]) => sky.addColorStop(p, col));
  } else if (index === 2) {
    [[0, "#0a1318"], [0.45, "#15303a"], [0.66, "#c9692a"], [0.8, "#1a2c33"], [1, "#07100f"]].forEach(([p, col]) => sky.addColorStop(p, col));
  } else {
    [[0, "#0d0b12"], [0.4, "#2c1a1c"], [0.6, "#b4501a"], [0.78, "#f2a03a"], [1, "#160c08"]].forEach(([p, col]) => sky.addColorStop(p, col));
  }
  c.fillStyle = sky;
  c.fillRect(0, 0, W, H);
  // Stars on the night sky.
  if (index === 1 || index === 2) {
    for (let i = 0; i < 70; i++) {
      c.fillStyle = "rgba(255,240,210," + (0.3 + rnd() * 0.6) + ")";
      c.fillRect(rnd() * W, 330 + rnd() * 150 * (index === 1 ? 1.2 : 0.4) - (index === 1 ? 150 : 0), 1.6, 1.6);
    }
  }
  const cx = W / 2;
  if (index === 0) {
    // Low glowing sun between dark mountain layers.
    const g = c.createRadialGradient(cx, 500, 10, cx, 500, 210);
    g.addColorStop(0, "rgba(255,200,110,0.95)");
    g.addColorStop(0.35, "rgba(255,140,40,0.55)");
    g.addColorStop(1, "rgba(255,120,30,0)");
    c.fillStyle = g;
    c.fillRect(0, 280, W, 420);
    c.fillStyle = "#ffcf7a";
    c.beginPath();
    c.arc(cx, 505, 48, 0, Math.PI * 2);
    c.fill();
    ridge(c, W, 540, 90, 3, "#3a1a0e");
    ridge(c, W, 585, 70, 8, "#1c0d08");
    ridge(c, W, 640, 45, 12, "#0a0605");
  } else if (index === 1) {
    // Crescent moon, a far ridge and a dense pine forest.
    c.fillStyle = "rgba(255,228,170,0.12)";
    c.beginPath();
    c.arc(cx, 330, 70, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = "#f0dfb2";
    c.beginPath();
    c.arc(cx, 330, 36, 0, Math.PI * 2);
    c.fill();
    c.globalCompositeOperation = "destination-out";
    c.globalCompositeOperation = "source-over";
    c.fillStyle = "#101c3d";
    c.beginPath();
    c.arc(cx + 14, 322, 33, 0, Math.PI * 2);
    c.fill();
    ridge(c, W, 520, 70, 4, "#1b2748");
    ridge(c, W, 575, 45, 9, "#0e1630");
    pines(c, W, 700, 2, "#05080f", 55, 150);
    pines(c, W, 700, 6, "#080c18", 30, 100);
  } else if (index === 2) {
    // Misty mountains over a still lake with an orange reflection.
    ridge(c, W, 470, 120, 5, "#14272e");
    ridge(c, W, 505, 70, 7, "#0b181d");
    const glow = c.createLinearGradient(0, 470, 0, 560);
    glow.addColorStop(0, "rgba(240,130,50,0.7)");
    glow.addColorStop(1, "rgba(240,130,50,0)");
    c.fillStyle = glow;
    c.fillRect(0, 470, W, 90);
    c.fillStyle = "#0a1519";
    c.fillRect(0, 548, W, H);
    const rg = c.createLinearGradient(0, 548, 0, 700);
    rg.addColorStop(0, "rgba(230,120,45,0.55)");
    rg.addColorStop(1, "rgba(230,120,45,0)");
    c.fillStyle = rg;
    c.fillRect(cx - 70, 548, 140, 150);
    for (let y = 556; y < 700; y += 9) {
      c.fillStyle = "rgba(8,20,24," + (0.35 + rnd() * 0.3) + ")";
      c.fillRect(cx - 90 + rnd() * 40, y, 80 + rnd() * 120, 3);
    }
    pines(c, W, 548, 11, "#050d0f", 40, 110);
    pines(c, W, 700, 14, "#04090a", 22, 170);
  } else {
    // A winding road leading to a glowing horizon.
    const g = c.createRadialGradient(cx, 470, 5, cx, 470, 240);
    g.addColorStop(0, "rgba(255,210,120,0.9)");
    g.addColorStop(0.4, "rgba(255,150,50,0.5)");
    g.addColorStop(1, "rgba(255,120,30,0)");
    c.fillStyle = g;
    c.fillRect(0, 250, W, 450);
    ridge(c, W, 490, 55, 21, "#2a1410");
    c.fillStyle = "#120a07";
    c.fillRect(0, 490, W, H);
    ridge(c, W, 560, 40, 31, "#0d0705");
    // Road: a tapering ribbon that bends toward the light.
    c.fillStyle = "#1a0f0a";
    c.beginPath();
    c.moveTo(cx - 6, 492);
    c.bezierCurveTo(cx + 20, 540, cx - 140, 590, cx - 120, 640);
    c.lineTo(cx - 190, 700);
    c.lineTo(cx + 90, 700);
    c.bezierCurveTo(cx + 40, 640, cx + 90, 580, cx + 10, 492);
    c.closePath();
    c.fill();
    c.strokeStyle = "rgba(255,170,70,0.5)";
    c.lineWidth = 2;
    c.setLineDash([10, 12]);
    c.beginPath();
    c.moveTo(cx, 494);
    c.bezierCurveTo(cx + 30, 540, cx - 100, 595, cx - 70, 700);
    c.stroke();
    c.setLineDash([]);
  }
  // Lettering: warm gold capitals, centred near the top.
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillStyle = "#f0d49a";
  c.shadowColor = "rgba(0,0,0,0.6)";
  c.shadowBlur = 6;
  const lines = POSTER_TEXT[index];
  const size = lines.reduce((m, l) => Math.max(m, l.length), 0) > 9 ? 52 : 66;
  c.font = "600 " + size + "px Georgia, 'Times New Roman', serif";
  const top = index === 1 ? 410 : index === 3 ? 110 : 100;
  lines.forEach((line, i) => spaced(c, line, cx, top + i * (size + 14), size * 0.14));
  c.shadowBlur = 0;
  // A thin inner keyline keeps the print crisp inside its frame.
  c.strokeStyle = "rgba(240,212,154,0.35)";
  c.lineWidth = 2;
  c.strokeRect(22, 22, W - 44, H - 44);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 16;
  return texture;
}

// A globe skin: near-black seas with golden land.
export function globeTexture(THREE) {
  const W = 512, H = 256;
  const canvas = document.createElement("canvas");
  canvas.width = W * 2;
  canvas.height = H * 2;
  const c = canvas.getContext("2d");
  c.scale(2, 2);
  c.fillStyle = "#0c0d12";
  c.fillRect(0, 0, W, H);
  c.fillStyle = "#d7ad55";
  const land = [
    [[70, 60], [130, 40], [190, 55], [210, 100], [170, 130], [150, 190], [120, 150], [90, 100]],
    [[240, 60], [320, 45], [370, 70], [420, 60], [470, 95], [440, 130], [380, 120], [350, 160], [320, 140], [290, 190], [265, 150], [250, 100]],
    [[400, 170], [450, 165], [470, 200], [430, 215]],
  ];
  for (const poly of land) {
    c.beginPath();
    poly.forEach(([x, y], i) => c[i ? "lineTo" : "moveTo"](x, y));
    c.closePath();
    c.fill();
  }
  c.strokeStyle = "rgba(215,173,85,0.25)";
  c.lineWidth = 1;
  for (let x = 0; x <= W; x += W / 12) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke(); }
  for (let y = 0; y <= H; y += H / 6) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
