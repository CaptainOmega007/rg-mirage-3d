// Original comic-style posters, painted at runtime. Every character, name and logo is invented here.
const INK = "#15121a";

export function comicTexture(THREE, kind, W, H) {
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const c = canvas.getContext("2d");
  let seed = 7 + kind.length * 131;
  const rnd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  c.lineJoin = "round";
  c.lineCap = "round";

  const path = (pts, fill, stroke = INK, lw = 6) => {
    c.beginPath();
    pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.closePath();
    if (fill) {
      c.fillStyle = fill;
      c.fill();
    }
    if (stroke) {
      c.lineWidth = lw;
      c.strokeStyle = stroke;
      c.stroke();
    }
  };
  const circle = (x, y, r, fill, stroke = INK, lw = 6) => {
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    if (fill) {
      c.fillStyle = fill;
      c.fill();
    }
    if (stroke) {
      c.lineWidth = lw;
      c.strokeStyle = stroke;
      c.stroke();
    }
  };
  const rect = (x, y, w, h, fill, stroke = INK, lw = 6) => {
    if (fill) {
      c.fillStyle = fill;
      c.fillRect(x, y, w, h);
    }
    if (stroke) {
      c.lineWidth = lw;
      c.strokeStyle = stroke;
      c.strokeRect(x, y, w, h);
    }
  };
  // Benday dots whose size grows from one edge: the signature newsprint shading.
  const dots = (x, y, w, h, color, step, dir = "down", max = 0.55) => {
    c.save();
    c.beginPath();
    c.rect(x, y, w, h);
    c.clip();
    c.fillStyle = color;
    for (let j = 0, gy = y; gy < y + h + step; gy += step * 0.87, j++)
      for (let gx = x + (j % 2) * step * 0.5; gx < x + w + step; gx += step) {
        const t =
          dir === "down" ? (gy - y) / h : dir === "up" ? 1 - (gy - y) / h : dir === "right" ? (gx - x) / w : 1 - (gx - x) / w;
        const r = step * max * Math.max(0, Math.min(1, t));
        if (r < 0.4) continue;
        c.beginPath();
        c.arc(gx, gy, r, 0, Math.PI * 2);
        c.fill();
      }
    c.restore();
  };
  const rays = (cx, cy, n, a, b) => {
    const R = Math.hypot(W, H);
    for (let i = 0; i < n; i++) {
      c.beginPath();
      c.moveTo(cx, cy);
      c.arc(cx, cy, R, ((i - 0.5) / n) * Math.PI * 2, ((i + 0.5) / n) * Math.PI * 2);
      c.closePath();
      c.fillStyle = i % 2 ? a : b;
      c.fill();
    }
  };
  const burst = (cx, cy, r1, r2, n, fill, rot = 0) => {
    const pts = [];
    for (let i = 0; i < n * 2; i++) {
      const a = rot + (i / (n * 2)) * Math.PI * 2,
        r = i % 2 ? r1 : r2 * (0.88 + rnd() * 0.24);
      pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
    }
    path(pts, fill, INK, 7);
  };
  const text = (s, x, y, size, fill, rot = 0, stroke = INK, align = "center") => {
    c.save();
    c.translate(x, y);
    c.rotate(rot);
    c.font = "italic 900 " + size + "px Impact, 'Arial Black', 'Helvetica Neue', sans-serif";
    c.textAlign = align;
    c.textBaseline = "middle";
    c.lineWidth = size * 0.16;
    c.strokeStyle = stroke;
    c.strokeText(s, 0, 0);
    c.fillStyle = fill;
    c.fillText(s, 0, 0);
    c.restore();
  };
  const small = (s, x, y, size, fill = "#f6ecd2", align = "center") => {
    c.fillStyle = fill;
    c.font = "700 " + size + "px 'Helvetica Neue', Arial, sans-serif";
    c.textAlign = align;
    c.textBaseline = "middle";
    c.fillText(s, x, y);
  };
  const bubble = (x, y, w, h, s, size) => {
    c.beginPath();
    c.ellipse(x, y, w / 2, h / 2, 0, 0, Math.PI * 2);
    c.fillStyle = "#fffdf2";
    c.fill();
    c.lineWidth = 5;
    c.strokeStyle = INK;
    c.stroke();
    path([[x - w * 0.12, y + h * 0.42], [x - w * 0.32, y + h * 0.78], [x + w * 0.04, y + h * 0.46]], "#fffdf2", INK, 5);
    c.fillStyle = "#fffdf2";
    c.fillRect(x - w * 0.1, y + h * 0.38, w * 0.12, h * 0.1);
    c.fillStyle = INK;
    c.font = "italic 900 " + size + "px Impact, 'Arial Black', sans-serif";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText(s, x, y);
  };
  const frameOut = () => {
    c.lineWidth = 16;
    c.strokeStyle = "#f6ecd2";
    c.strokeRect(8, 8, W - 16, H - 16);
    c.lineWidth = 5;
    c.strokeStyle = INK;
    c.strokeRect(17, 17, W - 34, H - 34);
  };

  // A caped hero seen from the front, built from flat shapes so it reads at poster scale.
  const caped = (cx, by, s, cape, suit, trim) => {
    path([[cx - 0.1 * s, by - 0.78 * s], [cx - 0.46 * s, by - 0.16 * s], [cx - 0.2 * s, by - 0.26 * s], [cx, by - 0.08 * s], [cx + 0.2 * s, by - 0.26 * s], [cx + 0.46 * s, by - 0.16 * s], [cx + 0.1 * s, by - 0.78 * s]], cape, INK, 4);
    path([[cx - 0.11 * s, by - 0.47 * s], [cx - 0.13 * s, by], [cx - 0.02 * s, by], [cx, by - 0.4 * s]], suit, INK, 4);
    path([[cx + 0.11 * s, by - 0.47 * s], [cx + 0.13 * s, by], [cx + 0.02 * s, by], [cx, by - 0.4 * s]], suit, INK, 4);
    path([[cx - 0.17 * s, by - 0.8 * s], [cx + 0.17 * s, by - 0.8 * s], [cx + 0.11 * s, by - 0.44 * s], [cx - 0.11 * s, by - 0.44 * s]], suit, INK, 4);
    path([[cx - 0.17 * s, by - 0.8 * s], [cx - 0.27 * s, by - 0.6 * s], [cx - 0.19 * s, by - 0.5 * s], [cx - 0.1 * s, by - 0.62 * s]], suit, INK, 4);
    path([[cx + 0.17 * s, by - 0.8 * s], [cx + 0.27 * s, by - 0.6 * s], [cx + 0.19 * s, by - 0.5 * s], [cx + 0.1 * s, by - 0.62 * s]], suit, INK, 4);
    rect(cx - 0.12 * s, by - 0.47 * s, 0.24 * s, 0.035 * s, trim, INK, 3);
    circle(cx, by - 0.88 * s, 0.075 * s, "#f0c29a", INK, 4);
    path([[cx - 0.078 * s, by - 0.9 * s], [cx + 0.078 * s, by - 0.9 * s], [cx + 0.07 * s, by - 0.86 * s], [cx - 0.07 * s, by - 0.86 * s]], "#14192f", INK, 3);
  };
  const title = (s, y, size, fill = "#f3cf6a", band = "#14213f") => {
    rect(W * 0.06, y - size * 0.62, W * 0.88, size * 1.24, band, INK, 6);
    text(s, W / 2, y, size, fill);
  };
  if (kind === "guardian") {
    c.fillStyle = "#111c3f";
    c.fillRect(0, 0, W, H);
    rays(W * 0.5, H * 0.8, 20, "#f08a24", "#f7c948");
    const g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "rgba(12,20,56,0.95)");
    g.addColorStop(0.5, "rgba(12,20,56,0.15)");
    g.addColorStop(1, "rgba(12,20,56,0)");
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);
    for (let i = 0; i < 9; i++) {
      const bw = W / 7,
        bh = H * (0.18 + ((i * 37) % 11) / 40);
      rect(i * bw - 12, H - bh, bw + 6, bh, "#0d1633", INK, 4);
      for (let wy = H - bh + 14; wy < H - 10; wy += 22)
        for (let wx = i * bw; wx < i * bw + bw - 14; wx += 20) if (rnd() > 0.7) rect(wx, wy, 7, 9, "#ffd86a", null, 0);
    }
    caped(W * 0.5, H * 0.66, H * 0.4, "#a63a2e", "#1d2f62", "#f3cf6a");
    title("THE GUARDIAN", H * 0.1, W * 0.108);
    small("A STORY OF NIGHT AND LIGHT", W / 2, H * 0.965, W * 0.036, "#f6ecd2");
  } else if (kind === "courage") {
    c.fillStyle = "#c8321f";
    c.fillRect(0, 0, W, H);
    dots(0, 0, W, H, "#7d1c14", 14, "down", 0.6);
    rays(W * 0.5, H * 0.4, 18, "rgba(255,200,90,0)", "rgba(255,200,90,0.22)");
    // Head in three-quarter view: swept hair, a red-edged mask and a set jaw.
    path([[W * 0.22, H * 0.9], [W * 0.26, H * 0.7], [W * 0.4, H * 0.62], [W * 0.62, H * 0.62], [W * 0.76, H * 0.7], [W * 0.8, H * 0.9]], "#1d2f62");
    path([[W * 0.42, H * 0.6], [W * 0.58, H * 0.6], [W * 0.56, H * 0.7], [W * 0.44, H * 0.7]], "#e8b48b");
    path([[W * 0.3, H * 0.32], [W * 0.36, H * 0.2], [W * 0.54, H * 0.14], [W * 0.7, H * 0.22], [W * 0.72, H * 0.5], [W * 0.62, H * 0.62], [W * 0.46, H * 0.64], [W * 0.34, H * 0.52]], "#f0c29a");
    path([[W * 0.28, H * 0.34], [W * 0.34, H * 0.15], [W * 0.56, H * 0.1], [W * 0.74, H * 0.2], [W * 0.7, H * 0.3], [W * 0.56, H * 0.22], [W * 0.4, H * 0.28], [W * 0.34, H * 0.4]], "#1a1420");
    path([[W * 0.31, H * 0.34], [W * 0.72, H * 0.3], [W * 0.72, H * 0.43], [W * 0.5, H * 0.46], [W * 0.34, H * 0.44]], "#14192f");
    path([[W * 0.37, H * 0.36], [W * 0.5, H * 0.35], [W * 0.48, H * 0.4], [W * 0.38, H * 0.41]], "#fff6dc", null);
    path([[W * 0.58, H * 0.34], [W * 0.68, H * 0.33], [W * 0.67, H * 0.39], [W * 0.59, H * 0.4]], "#fff6dc", null);
    path([[W * 0.46, H * 0.5], [W * 0.5, H * 0.56], [W * 0.54, H * 0.5]], "#c98f68", null);
    path([[W * 0.42, H * 0.58], [W * 0.5, H * 0.6], [W * 0.6, H * 0.57]], "#8a2a22", INK, 4);
    burst(W * 0.17, H * 0.2, W * 0.09, W * 0.15, 9, "#f3cf6a", 0.4);
    text("!", W * 0.17, H * 0.2, W * 0.13, "#14213f", -0.1, "#f6ecd2");
    title("COURAGE", H * 0.78, W * 0.17, "#f6ecd2", "rgba(20,33,63,0.92)");
    title("IN ACTION", H * 0.9, W * 0.13, "#f3cf6a", "rgba(20,33,63,0.92)");
  } else if (kind === "speed") {
    c.fillStyle = "#f3c533";
    c.fillRect(0, 0, W, H);
    dots(0, 0, W, H, "#e08f1c", 14, "up", 0.55);
    // Speed lines.
    c.strokeStyle = "rgba(20,33,63,0.55)";
    for (let i = 0; i < 16; i++) {
      c.lineWidth = 2 + rnd() * 4;
      const y = H * (0.15 + rnd() * 0.6);
      c.beginPath();
      c.moveTo(W * (0.5 + rnd() * 0.5), y);
      c.lineTo(W * (0.95 + rnd() * 0.1), y + (rnd() - 0.5) * 20);
      c.stroke();
    }
    for (let i = 0; i < 8; i++) {
      const bw = W / 6,
        bh = H * (0.12 + ((i * 29) % 7) / 40);
      rect(i * bw - 10, H - bh, bw + 6, bh, "#16295f", INK, 4);
    }
    // A sprinter drawn with thick limbs, leaning hard into the run.
    const limb = (pts, w, col) => {
      c.beginPath();
      pts.forEach(([x, y], i) => c[i ? "lineTo" : "moveTo"](W * x, H * y));
      c.lineWidth = w;
      c.strokeStyle = INK;
      c.stroke();
      c.lineWidth = w - 7;
      c.strokeStyle = col;
      c.stroke();
    };
    limb([[0.4, 0.5], [0.3, 0.6], [0.14, 0.62]], W * 0.075, "#1d3f8c");
    limb([[0.5, 0.52], [0.58, 0.64], [0.54, 0.7]], W * 0.075, "#1d3f8c");
    limb([[0.44, 0.34], [0.36, 0.42], [0.22, 0.4]], W * 0.06, "#1d3f8c");
    limb([[0.5, 0.34], [0.64, 0.4], [0.78, 0.34]], W * 0.06, "#1d3f8c");
    path([[W * 0.38, H * 0.3], [W * 0.54, H * 0.32], [W * 0.58, H * 0.52], [W * 0.42, H * 0.54]], "#2a58b8");
    circle(W * 0.5, H * 0.22, W * 0.075, "#f0c29a");
    path([[W * 0.42, H * 0.2], [W * 0.5, H * 0.14], [W * 0.58, H * 0.2], [W * 0.5, H * 0.19]], "#1a1420", INK, 3);
    path([[W * 0.4, H * 0.3], [W * 0.1, H * 0.32], [W * 0.0, H * 0.4], [W * 0.14, H * 0.42], [W * 0.36, H * 0.4]], "#a63a2e");
    text("SPEED", W * 0.5, H * 0.77, W * 0.19, "#14213f", -0.04, "#f6ecd2");
    text("POWER", W * 0.5, H * 0.855, W * 0.16, "#a63a2e", -0.04, "#f6ecd2");
    text("FREEDOM", W * 0.5, H * 0.93, W * 0.115, "#14213f", -0.04, "#f6ecd2");
  } else if (kind === "tomorrow") {
    const g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#3a6fc2");
    g.addColorStop(0.55, "#9ec6e8");
    g.addColorStop(1, "#f6c468");
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);
    circle(W * 0.5, H * 0.58, W * 0.3, "#fbe3a0", INK, 6);
    dots(W * 0.2, H * 0.3, W * 0.6, H * 0.5, "#e6b45a", 12, "down", 0.5);
    for (const [x, y, r] of [[0.2, 0.42, 0.12], [0.8, 0.48, 0.13]]) {
      circle(W * x, H * y, W * r, "#fff7e8", INK, 4);
      circle(W * (x + r * 0.9), H * (y + 0.02), W * r * 0.8, "#fff7e8", INK, 4);
    }
    path([[0, H * 0.82], [W * 0.3, H * 0.74], [W * 0.5, H * 0.7], [W * 0.75, H * 0.76], [W, H * 0.82], [W, H], [0, H]], "#16295f");
    for (let i = 0; i < 7; i++) {
      const bw = W / 9,
        bh = H * (0.06 + ((i * 17) % 5) / 40);
      rect(W * 0.1 + i * bw, H * 0.78 - bh * 0.3, bw - 4, bh, "#0e1a40", INK, 3);
    }
    caped(W * 0.5, H * 0.74, H * 0.4, "#c8321f", "#1d2f62", "#f3cf6a");
    title("A BOLDER", H * 0.09, W * 0.115, "#f6ecd2");
    title("TOMORROW", H * 0.19, W * 0.125, "#f3cf6a");
    small("EVERY DAWN NEEDS A HERO", W / 2, H * 0.965, W * 0.034, "#f6ecd2");
  } else if (kind === "heroes") {
    rays(W * 0.5, H * 0.45, 18, "#c8321f", "#f3b32d");
    burst(W * 0.5, H * 0.42, W * 0.36, W * 0.5, 12, "#f6e08a", 0.2);
    // A raised fist in a navy glove.
    const gl = "#1d2f62";
    for (let i = 0; i < 4; i++) {
      const x = W * (0.3 + i * 0.1);
      path([[x, H * 0.24], [x + W * 0.1, H * 0.24], [x + W * 0.1, H * 0.46], [x, H * 0.46]], gl, INK, 5);
      c.beginPath();
      c.arc(x + W * 0.05, H * 0.24, W * 0.05, Math.PI, 0);
      c.fillStyle = gl;
      c.fill();
      c.stroke();
    }
    path([[W * 0.28, H * 0.42], [W * 0.68, H * 0.42], [W * 0.66, H * 0.58], [W * 0.34, H * 0.6]], gl, INK, 5);
    path([[W * 0.26, H * 0.38], [W * 0.38, H * 0.46], [W * 0.36, H * 0.54], [W * 0.22, H * 0.46]], "#2a58b8", INK, 5);
    rect(W * 0.34, H * 0.58, W * 0.32, H * 0.1, "#f3cf6a", INK, 5);
    dots(W * 0.3, H * 0.28, W * 0.4, H * 0.3, "#3f6fd0", 9, "right", 0.5);
    title("HEROES", H * 0.76, W * 0.17, "#f6ecd2", "rgba(20,33,63,0.92)");
    title("AMONG US", H * 0.89, W * 0.14, "#f3cf6a", "rgba(20,33,63,0.92)");
  }
  frameOut();
  // Newsprint grain and a faint fold so the prints read as paper, not screens.
  for (let i = 0; i < 3500; i++) {
    c.fillStyle = "rgba(60,40,20," + (0.015 + rnd() * 0.035) + ")";
    c.fillRect(rnd() * W, rnd() * H, 1 + rnd() * 3, 1 + rnd() * 3);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

// Original hero emblem: a caped figure with a star on its chest inside a warm gold ring. It is
// painted with transparency so it can be lit as an emissive sign.
export function heroEmblemTexture(THREE, S) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = S;
  const c = canvas.getContext("2d");
  const m = S / 2;
  c.lineJoin = "round";
  c.lineCap = "round";
  c.shadowColor = "#ffb84a";
  c.shadowBlur = S * 0.035;
  c.strokeStyle = "#ffe2a0";
  c.lineWidth = S * 0.012;
  c.beginPath();
  c.arc(m, m, S * 0.46, 0, Math.PI * 2);
  c.stroke();
  c.lineWidth = S * 0.004;
  c.beginPath();
  c.arc(m, m, S * 0.43, 0, Math.PI * 2);
  c.stroke();
  // Silhouette (half drawn and mirrored): head, shoulders, wide cape sweeping out, legs.
  const half = [
    [0, -0.35], [0.045, -0.34], [0.065, -0.3], [0.055, -0.26], [0.12, -0.245], [0.17, -0.22], [0.3, -0.1],
    [0.4, 0.06], [0.44, 0.22], [0.34, 0.17], [0.25, 0.27], [0.16, 0.2], [0.1, 0.1], [0.09, 0.35], [0.012, 0.35], [0.012, 0.2], [0, 0.2],
  ];
  const pts = [...half, ...half.slice(1, -1).reverse().map(([x, y]) => [-x, y])];
  const trace = () => {
    c.beginPath();
    pts.forEach(([x, y], i) => c[i ? "lineTo" : "moveTo"](m + x * S, m + y * S));
    c.closePath();
  };
  c.shadowBlur = 0;
  trace();
  c.fillStyle = "#1b2652";
  c.fill();
  c.shadowBlur = S * 0.03;
  c.strokeStyle = "#ffe2a0";
  c.lineWidth = S * 0.011;
  trace();
  c.stroke();
  // Star on the chest with a soft burst.
  c.shadowBlur = S * 0.04;
  c.fillStyle = "#fff0c4";
  c.beginPath();
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 - Math.PI / 2,
      r = i % 2 ? S * 0.02 : S * 0.06;
    c[i ? "lineTo" : "moveTo"](m + Math.cos(a) * r, m - 0.13 * S + Math.sin(a) * r);
  }
  c.closePath();
  c.fill();
  c.shadowBlur = 0;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

// A small round lamp face: a winged star in a ring, for the collector shelf.
export function lampEmblemTexture(THREE, S) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = S;
  const c = canvas.getContext("2d");
  const m = S / 2;
  const g = c.createRadialGradient(m, m, S * 0.05, m, m, S * 0.5);
  g.addColorStop(0, "#fff3c8");
  g.addColorStop(1, "#f6b84a");
  c.fillStyle = g;
  c.beginPath();
  c.arc(m, m, S * 0.48, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = "#14192f";
  for (const sd of [-1, 1]) {
    c.beginPath();
    c.moveTo(m + sd * S * 0.06, m);
    c.quadraticCurveTo(m + sd * S * 0.3, m - S * 0.22, m + sd * S * 0.4, m - S * 0.06);
    c.quadraticCurveTo(m + sd * S * 0.3, m + S * 0.02, m + sd * S * 0.2, m + S * 0.14);
    c.quadraticCurveTo(m + sd * S * 0.14, m + S * 0.04, m + sd * S * 0.06, m + S * 0.12);
    c.closePath();
    c.fill();
  }
  c.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2,
      r = i % 2 ? S * 0.045 : S * 0.12;
    c[i ? "lineTo" : "moveTo"](m + Math.cos(a) * r, m + Math.sin(a) * r);
  }
  c.closePath();
  c.fill();
  c.strokeStyle = "#14192f";
  c.lineWidth = S * 0.025;
  c.beginPath();
  c.arc(m, m, S * 0.46, 0, Math.PI * 2);
  c.stroke();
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
