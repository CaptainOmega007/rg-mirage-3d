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

  if (kind === "star") {
    rays(W / 2, H * 0.52, 22, "#f3cf6a", "#dca93c");
    dots(0, H * 0.55, W, H * 0.45, "#27468a", 15, "down", 0.6);
    // Skyline.
    for (let i = 0; i < 9; i++) {
      const bw = W / 8,
        bh = H * (0.12 + ((i * 37) % 11) / 55);
      rect(i * bw - 10, H - bh, bw + 4, bh, "#101c3d", INK, 4);
    }
    // Cape, legs, torso, arm, head.
    path([[W * 0.5, H * 0.38], [W * 0.1, H * 0.62], [W * 0.2, H * 0.7], [W * 0.05, H * 0.82], [W * 0.5, H * 0.66]], "#8f2a3a");
    path([[W * 0.5, H * 0.38], [W * 0.88, H * 0.58], [W * 0.78, H * 0.68], [W * 0.95, H * 0.8], [W * 0.5, H * 0.66]], "#6e1f2c");
    path([[W * 0.42, H * 0.62], [W * 0.38, H * 0.9], [W * 0.46, H * 0.92], [W * 0.5, H * 0.7]], "#1f55a8");
    path([[W * 0.5, H * 0.7], [W * 0.54, H * 0.92], [W * 0.62, H * 0.9], [W * 0.58, H * 0.62]], "#1f55a8");
    path([[W * 0.36, H * 0.4], [W * 0.64, H * 0.4], [W * 0.6, H * 0.66], [W * 0.4, H * 0.66]], "#2a6fd1");
    path([[W * 0.6, H * 0.42], [W * 0.86, H * 0.2], [W * 0.92, H * 0.26], [W * 0.66, H * 0.5]], "#2a6fd1");
    circle(W * 0.9, H * 0.22, 20, "#2d4f9a");
    path([[W * 0.5, H * 0.46], [W * 0.53, H * 0.52], [W * 0.59, H * 0.52], [W * 0.54, H * 0.56], [W * 0.56, H * 0.62], [W * 0.5, H * 0.58], [W * 0.44, H * 0.62], [W * 0.46, H * 0.56], [W * 0.41, H * 0.52], [W * 0.47, H * 0.52]], "#ffd23f", INK, 4);
    circle(W * 0.5, H * 0.32, W * 0.1, "#f2c9a0");
    path([[W * 0.4, H * 0.3], [W * 0.6, H * 0.3], [W * 0.59, H * 0.34], [W * 0.41, H * 0.34]], "#1b2b5e", INK, 4);
    path([[W * 0.43, H * 0.31], [W * 0.48, H * 0.31], [W * 0.46, H * 0.335], [W * 0.43, H * 0.33]], "#fff", null);
    path([[W * 0.52, H * 0.31], [W * 0.57, H * 0.31], [W * 0.57, H * 0.33], [W * 0.54, H * 0.335]], "#fff", null);
    c.beginPath();
    c.arc(W * 0.5, H * 0.305, W * 0.105, Math.PI * 1.02, Math.PI * 1.98);
    c.lineTo(W * 0.5, H * 0.3);
    c.closePath();
    c.fillStyle = "#2b1d12";
    c.fill();
    c.lineWidth = 5;
    c.strokeStyle = INK;
    c.stroke();
    burst(W * 0.24, H * 0.25, W * 0.11, W * 0.18, 11, "#8ff0ff", 0.2);
    text("ZOOM!", W * 0.24, H * 0.25, W * 0.12, "#10224d", -0.18, "#f6ecd2");
    rect(W * 0.07, H * 0.04, W * 0.86, H * 0.1, "#14275a", INK, 7);
    text("STARLINE", W / 2, H * 0.09, W * 0.14, "#f3cf6a");
    small("ISSUE No. 1  ·  THE LIGHT NEVER SETS", W / 2, H * 0.965, W * 0.036, "#f6ecd2");
  } else if (kind === "fox") {
    c.fillStyle = "#12294f";
    c.fillRect(0, 0, W, H);
    dots(0, 0, W, H, "#2c58a8", 14, "up", 0.55);
    circle(W * 0.5, H * 0.46, W * 0.44, "#e0b24a", INK, 8);
    // Flames.
    for (let i = 0; i < 7; i++) {
      const x = W * (0.08 + i * 0.14),
        top = H * (0.72 + ((i * 53) % 7) / 60);
      path([[x - 34, H], [x - 16, top + 40], [x, top], [x + 12, top + 50], [x + 30, top + 20], [x + 40, H]], i % 2 ? "#ff7a1a" : "#ff4b2b", INK, 5);
    }
    path([[W * 0.2, H * 0.12], [W * 0.38, H * 0.3], [W * 0.18, H * 0.38]], "#e8651b");
    path([[W * 0.8, H * 0.12], [W * 0.62, H * 0.3], [W * 0.82, H * 0.38]], "#e8651b");
    path([[W * 0.23, H * 0.17], [W * 0.33, H * 0.28], [W * 0.22, H * 0.32]], "#2a1a22", null);
    path([[W * 0.77, H * 0.17], [W * 0.67, H * 0.28], [W * 0.78, H * 0.32]], "#2a1a22", null);
    path([[W * 0.18, H * 0.34], [W * 0.5, H * 0.26], [W * 0.82, H * 0.34], [W * 0.74, H * 0.58], [W * 0.5, H * 0.74], [W * 0.26, H * 0.58]], "#e8651b");
    path([[W * 0.26, H * 0.5], [W * 0.5, H * 0.74], [W * 0.74, H * 0.5], [W * 0.62, H * 0.56], [W * 0.5, H * 0.52], [W * 0.38, H * 0.56]], "#fff4e0");
    path([[W * 0.28, H * 0.37], [W * 0.46, H * 0.4], [W * 0.4, H * 0.46], [W * 0.26, H * 0.43]], "#1c1420");
    path([[W * 0.72, H * 0.37], [W * 0.54, H * 0.4], [W * 0.6, H * 0.46], [W * 0.74, H * 0.43]], "#1c1420");
    path([[W * 0.31, H * 0.395], [W * 0.4, H * 0.41], [W * 0.37, H * 0.43], [W * 0.31, H * 0.42]], "#ffe36e", null);
    path([[W * 0.69, H * 0.395], [W * 0.6, H * 0.41], [W * 0.63, H * 0.43], [W * 0.69, H * 0.42]], "#ffe36e", null);
    path([[W * 0.46, H * 0.62], [W * 0.54, H * 0.62], [W * 0.5, H * 0.67]], "#1c1420");
    rect(W * 0.08, H * 0.04, W * 0.84, H * 0.1, "#14275a", INK, 7);
    text("FOXFIRE", W / 2, H * 0.09, W * 0.15, "#f6ecd2");
    bubble(W * 0.72, H * 0.215, W * 0.4, H * 0.1, "TOO SLOW!", W * 0.06);
    small("BURNS BRIGHT. NEVER BURNS OUT.", W / 2, H * 0.965, W * 0.038, "#ffe9c4");
  } else if (kind === "volt") {
    c.fillStyle = "#16286b";
    c.fillRect(0, 0, W, H);
    dots(0, 0, W, H, "#3f6fd0", 15, "down", 0.62);
    rays(W * 0.5, H * 0.5, 16, "rgba(255,255,255,0.0)", "rgba(255,210,70,0.28)");
    // Lightning.
    path([[W * 0.58, H * 0.1], [W * 0.2, H * 0.52], [W * 0.46, H * 0.52], [W * 0.3, H * 0.9], [W * 0.82, H * 0.4], [W * 0.54, H * 0.4], [W * 0.72, H * 0.1]], "#f3cf6a", INK, 9);
    path([[W * 0.58, H * 0.14], [W * 0.3, H * 0.5], [W * 0.5, H * 0.5]], "#fff6a8", null);
    // Hero head in goggles.
    circle(W * 0.52, H * 0.5, W * 0.18, "#f0c29a");
    c.beginPath();
    c.arc(W * 0.52, H * 0.46, W * 0.185, Math.PI, 0);
    c.lineTo(W * 0.52 + W * 0.185, H * 0.5);
    c.lineTo(W * 0.52 - W * 0.185, H * 0.5);
    c.closePath();
    c.fillStyle = "#1c2c78";
    c.fill();
    c.lineWidth = 6;
    c.strokeStyle = INK;
    c.stroke();
    rect(W * 0.34, H * 0.47, W * 0.36, H * 0.065, "#1c1420", INK, 5);
    circle(W * 0.44, H * 0.502, W * 0.052, "#3ae0ff", INK, 5);
    circle(W * 0.6, H * 0.502, W * 0.052, "#3ae0ff", INK, 5);
    path([[W * 0.46, H * 0.6], [W * 0.58, H * 0.6], [W * 0.54, H * 0.63], [W * 0.5, H * 0.63]], "#fff", INK, 4);
    burst(W * 0.8, H * 0.78, W * 0.1, W * 0.18, 10, "#3ae0ff", 0.4);
    text("ZAP!", W * 0.8, H * 0.78, W * 0.11, "#1c1420", 0.15, "#fff");
    rect(W * 0.07, H * 0.04, W * 0.86, H * 0.1, "#14275a", INK, 7);
    text("VOLTAGE", W / 2, H * 0.09, W * 0.14, "#8ff0ff", 0, INK);
    small("CHARGED FOR JUSTICE  ·  VOL. 2", W / 2, H * 0.965, W * 0.036, "#f6ecd2");
  } else if (kind === "cosmo") {
    c.fillStyle = "#f6ecd2";
    c.fillRect(0, 0, W, H);
    const gut = 14,
      top = H * 0.2,
      pw = (W - gut * 4) / 3;
    const panel = (i, draw) => {
      const x = gut + i * (pw + gut),
        y = top,
        h = H - top - gut;
      c.save();
      c.beginPath();
      c.rect(x, y, pw, h);
      c.clip();
      draw(x, y, pw, h);
      c.restore();
      c.lineWidth = 6;
      c.strokeStyle = INK;
      c.strokeRect(x, y, pw, h);
    };
    panel(0, (x, y, w, h) => {
      c.fillStyle = "#0d1b4c";
      c.fillRect(x, y, w, h);
      for (let i = 0; i < 26; i++) circle(x + rnd() * w, y + rnd() * h, 1 + rnd() * 2.5, "#fff6c9", null);
      circle(x + w * 0.74, y + h * 0.32, w * 0.2, "#e5703a");
      dots(x + w * 0.54, y + h * 0.12, w * 0.4, h * 0.4, "#9c3a24", 9, "right", 0.5);
      path([[x + w * 0.12, y + h * 0.72], [x + w * 0.4, y + h * 0.66], [x + w * 0.52, y + h * 0.76], [x + w * 0.4, y + h * 0.88], [x + w * 0.1, y + h * 0.84]], "#f2f2f2");
      path([[x + w * 0.4, y + h * 0.66], [x + w * 0.58, y + h * 0.75], [x + w * 0.4, y + h * 0.86]], "#e5482f");
      path([[x + w * 0.1, y + h * 0.72], [x - 20, y + h * 0.66], [x - 20, y + h * 0.9], [x + w * 0.1, y + h * 0.84]], "#ffb02e", INK, 4);
    });
    panel(1, (x, y, w, h) => {
      c.fillStyle = "#2a4c8a";
      c.fillRect(x, y, w, h);
      dots(x, y, w, h, "#16295f", 11, "down", 0.6);
      circle(x + w * 0.5, y + h * 0.56, w * 0.36, "#d9eef5", INK, 7);
      circle(x + w * 0.5, y + h * 0.58, w * 0.26, "#f0c29a", INK, 5);
      rect(x + w * 0.3, y + h * 0.5, w * 0.4, h * 0.05, "#1c1420", INK, 4);
      circle(x + w * 0.4, y + h * 0.527, w * 0.045, "#fff", null);
      circle(x + w * 0.6, y + h * 0.527, w * 0.045, "#fff", null);
      path([[x + w * 0.42, y + h * 0.68], [x + w * 0.58, y + h * 0.68], [x + w * 0.5, y + h * 0.75]], "#fff", INK, 4);
      bubble(x + w * 0.5, y + h * 0.14, w * 0.86, h * 0.2, "LET'S GO!", w * 0.15);
    });
    panel(2, (x, y, w, h) => {
      c.fillStyle = "#18a09a";
      c.fillRect(x, y, w, h);
      rays(x + w / 2, y + h * 0.5, 14, "#18a09a", "#7fe6d4");
      burst(x + w / 2, y + h / 2, w * 0.28, w * 0.5, 12, "#ffe03a", 0.1);
      text("WHOOSH!", x + w / 2, y + h / 2, w * 0.2, "#16295f", -0.2, "#f6ecd2");
    });
    rect(gut, gut, W - gut * 2, top - gut * 2, "#14275a", INK, 7);
    text("COSMO KID", W * 0.36, top * 0.5, H * 0.13, "#f3cf6a");
    small("ADVENTURES BEYOND", W * 0.95, top * 0.4, H * 0.042, "#fff4d6", "right");
    small("THE BLUE  ·  No. 7", W * 0.95, top * 0.62, H * 0.042, "#fff4d6", "right");
  } else if (kind === "alley") {
    const g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#0c1a40");
    g.addColorStop(0.6, "#2f55a6");
    g.addColorStop(1, "#e3ae62");
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);
    dots(0, 0, W, H * 0.6, "#3f6fd0", 12, "up", 0.5);
    circle(W * 0.72, H * 0.42, H * 0.3, "#f6e2a6", INK, 6);
    dots(W * 0.72 - H * 0.3, H * 0.12, H * 0.6, H * 0.6, "#d8aa4a", 10, "right", 0.5);
    // Skyline.
    for (let i = 0; i < 16; i++) {
      const bw = W / 14,
        bh = H * (0.28 + ((i * 29) % 9) / 24);
      rect(i * bw - 12, H - bh, bw + 6, bh, "#150c2b", INK, 4);
      for (let wy = H - bh + 14; wy < H - 14; wy += 20)
        for (let wx = i * bw - 4; wx < i * bw + bw - 14; wx += 18)
          if (rnd() > 0.55) rect(wx, wy, 8, 10, rnd() > 0.5 ? "#ffd86a" : "#8ff0ff", null, 0);
    }
    // Cat on the rooftop: arched back, long tail, glowing eyes.
    c.beginPath();
    c.moveTo(W * 0.4, H * 0.72);
    c.quadraticCurveTo(W * 0.5, H * 0.6, W * 0.45, H * 0.46);
    c.lineWidth = 10;
    c.strokeStyle = "#0b0715";
    c.stroke();
    c.beginPath();
    c.ellipse(W * 0.26, H * 0.66, W * 0.12, H * 0.09, 0, 0, Math.PI * 2);
    c.fillStyle = "#0b0715";
    c.fill();
    for (const x of [0.17, 0.22, 0.31, 0.35]) rect(W * x, H * 0.7, W * 0.018, H * 0.07, "#0b0715", null, 0);
    circle(W * 0.15, H * 0.57, H * 0.065, "#0b0715", null);
    path([[W * 0.115, H * 0.55], [W * 0.12, H * 0.46], [W * 0.15, H * 0.52]], "#0b0715", null);
    path([[W * 0.155, H * 0.52], [W * 0.185, H * 0.46], [W * 0.19, H * 0.55]], "#0b0715", null);
    circle(W * 0.133, H * 0.57, 6, "#ffe03a", null);
    circle(W * 0.17, H * 0.57, 6, "#ffe03a", null);
    bubble(W * 0.3, H * 0.34, W * 0.26, H * 0.2, "MEOW?", H * 0.08);
    rect(W * 0.03, H * 0.04, W * 0.38, H * 0.18, "#0c1a40", INK, 7);
    text("NEON ALLEY", W * 0.22, H * 0.13, H * 0.1, "#3ae0ff");
    burst(W * 0.9, H * 0.18, H * 0.1, H * 0.17, 10, "#f3cf6a", 0.3);
    text("BLAM!", W * 0.9, H * 0.18, H * 0.075, "#14275a", -0.2, "#f6ecd2");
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

// Original bat emblem: a faceted silhouette of my own drawing inside a neon oval. Painted with
// transparency so it can be lit as an emissive sign.
export function batEmblemTexture(THREE, W, H) {
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const c = canvas.getContext("2d");
  const cx = W / 2,
    cy = H / 2,
    sx = W * 0.405,
    sy = H * 0.4;
  const half = [
    [0, 0.3], [0.07, 0.35], [0.13, 0.66], [0.23, 0.36], [0.52, 0.47], [0.97, 0.6], [0.8, 0.3],
    [0.86, 0.02], [0.62, 0.12], [0.64, -0.2], [0.4, -0.06], [0.38, -0.38], [0.2, -0.14], [0, -0.5],
  ];
  const pts = [...half, ...half.slice(1, -1).reverse().map(([x, y]) => [-x, y])];
  const trace = () => {
    c.beginPath();
    pts.forEach(([x, y], i) => c[i ? "lineTo" : "moveTo"](cx + x * sx, cy - y * sy));
    c.closePath();
  };
  // Soft halo and oval ring.
  c.lineJoin = "round";
  c.shadowColor = "#7fe9ff";
  c.shadowBlur = W * 0.03;
  c.strokeStyle = "#bff6ff";
  c.lineWidth = W * 0.008;
  c.beginPath();
  c.ellipse(cx, cy, W * 0.47, H * 0.46, 0, 0, Math.PI * 2);
  c.stroke();
  c.lineWidth = W * 0.0035;
  c.beginPath();
  c.ellipse(cx, cy, W * 0.445, H * 0.435, 0, 0, Math.PI * 2);
  c.stroke();
  // Silhouette: deep navy body with a bright neon edge.
  c.shadowBlur = 0;
  trace();
  c.fillStyle = "#0a1330";
  c.fill();
  c.shadowColor = "#7fe9ff";
  c.shadowBlur = W * 0.04;
  c.strokeStyle = "#d8fbff";
  c.lineWidth = W * 0.012;
  trace();
  c.stroke();
  c.shadowBlur = 0;
  // Gold eye slits.
  c.fillStyle = "#f3cf6a";
  for (const sd of [-1, 1]) {
    c.beginPath();
    c.moveTo(cx + sd * 0.03 * sx, cy - 0.26 * sy);
    c.lineTo(cx + sd * 0.11 * sx, cy - 0.3 * sy);
    c.lineTo(cx + sd * 0.1 * sx, cy - 0.24 * sy);
    c.closePath();
    c.fill();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}
export function glowTexture(THREE) {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const x = c.getContext("2d"),
    g = x.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, "rgba(127,233,255,0.55)");
  g.addColorStop(0.45, "rgba(80,170,255,0.2)");
  g.addColorStop(1, "rgba(60,120,255,0)");
  x.fillStyle = g;
  x.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(c);
}
