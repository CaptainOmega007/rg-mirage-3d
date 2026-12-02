// Original noir posters for the guest bedroom feature wall, painted at start-up with gradients,
// layered silhouettes and film grain. There is no text and no logo anywhere in the artwork.

// Seeded random so every load paints the same posters.
function makeRandom(seed) {
  let s = seed >>> 0;
  return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;
}

export function comicTexture(THREE, kind, W, H) {
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const c = canvas.getContext("2d");
  const rnd = makeRandom(31 + kind.length * 977 + kind.charCodeAt(0) * 13);
  c.lineJoin = "round";
  c.lineCap = "round";

  const lin = (x0, y0, x1, y1, stops) => {
    const g = c.createLinearGradient(x0, y0, x1, y1);
    stops.forEach(([t, col]) => g.addColorStop(t, col));
    return g;
  };
  const rad = (x, y, r0, r1, stops) => {
    const g = c.createRadialGradient(x, y, r0, x, y, r1);
    stops.forEach(([t, col]) => g.addColorStop(t, col));
    return g;
  };
  const poly = (pts, fill) => {
    c.beginPath();
    pts.forEach(([x, y], i) => c[i ? "lineTo" : "moveTo"](x, y));
    c.closePath();
    c.fillStyle = fill;
    c.fill();
  };
  const glow = (x, y, r, color, alpha = 1) => {
    c.save();
    c.globalCompositeOperation = "lighter";
    c.globalAlpha = alpha;
    c.fillStyle = rad(x, y, 0, r, [[0, color], [1, "rgba(0,0,0,0)"]]);
    c.fillRect(x - r, y - r, r * 2, r * 2);
    c.restore();
  };
  // A stepped skyscraper with an optional spire and a grid of lit windows.
  const tower = (x, base, w, h, fill, lit, opts = {}) => {
    const { steps = 3, spire = 0, prob = 0.28, wx = 9, wy = 13 } = opts;
    let cw = w,
      cy = base;
    for (let s = 0; s < steps; s++) {
      const sh = (h / steps) * (s === 0 ? 1.25 : 1 - s * 0.12);
      c.fillStyle = fill;
      c.fillRect(x - cw / 2, cy - sh, cw, sh + 1);
      if (lit) {
        for (let yy = cy - sh + 6; yy < cy - 5; yy += wy)
          for (let xx = x - cw / 2 + 5; xx < x + cw / 2 - 5; xx += wx)
            if (rnd() < prob) {
              c.fillStyle = lit;
              c.globalAlpha = 0.55 + rnd() * 0.45;
              c.fillRect(xx, yy, wx * 0.38, wy * 0.45);
              c.globalAlpha = 1;
            }
      }
      cy -= sh;
      cw *= 0.72;
    }
    if (spire) {
      c.fillStyle = fill;
      c.beginPath();
      c.moveTo(x - cw * 0.5, cy + 1);
      c.lineTo(x, cy - spire);
      c.lineTo(x + cw * 0.5, cy + 1);
      c.fill();
    }
  };
  const rain = (n, alpha, len, slant, color = "200,220,235") => {
    c.lineWidth = Math.max(1, W * 0.0018);
    for (let i = 0; i < n; i++) {
      const x = rnd() * (W + 200) - 100,
        y = rnd() * H,
        l = len * (0.5 + rnd());
      c.strokeStyle = "rgba(" + color + "," + (alpha * (0.3 + rnd() * 0.7)).toFixed(3) + ")";
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x - l * slant, y + l);
      c.stroke();
    }
  };

  const paint = {
    // A caped figure on a rooftop ledge, full orange moon and a tall tower behind.
    rooftop() {
      c.fillStyle = lin(0, 0, 0, H, [[0, "#0b1624"], [0.45, "#1d3550"], [0.78, "#3d5a6e"], [1, "#5d7683"]]);
      c.fillRect(0, 0, W, H);
      const mx = W * 0.64,
        my = H * 0.29,
        mr = W * 0.2;
      glow(mx, my, mr * 3.2, "rgba(255,170,90,0.55)", 0.9);
      c.fillStyle = rad(mx - mr * 0.25, my - mr * 0.2, mr * 0.1, mr, [[0, "#ffe2b0"], [0.7, "#f6b86a"], [1, "#e29a52"]]);
      c.beginPath();
      c.arc(mx, my, mr, 0, Math.PI * 2);
      c.fill();
      // Faint maria on the moon.
      c.fillStyle = "rgba(190,110,50,0.22)";
      for (const [dx, dy, r] of [[-0.3, -0.1, 0.22], [0.25, 0.2, 0.3], [0.05, -0.4, 0.14], [-0.15, 0.4, 0.18]]) {
        c.beginPath();
        c.arc(mx + dx * mr, my + dy * mr, r * mr, 0, Math.PI * 2);
        c.fill();
      }
      // Thin cloud bands across the sky.
      for (let i = 0; i < 6; i++) {
        const y = H * (0.12 + i * 0.1 + rnd() * 0.03);
        c.fillStyle = "rgba(20,40,62," + (0.25 + rnd() * 0.3) + ")";
        c.beginPath();
        c.ellipse(W * (0.2 + rnd() * 0.7), y, W * (0.25 + rnd() * 0.25), H * 0.012, 0, 0, Math.PI * 2);
        c.fill();
      }
      // Far skyline, fading into haze.
      for (let i = 0; i < 14; i++) {
        const bw = W * (0.06 + rnd() * 0.05),
          bh = H * (0.1 + rnd() * 0.16);
        c.fillStyle = "#28425a";
        c.globalAlpha = 0.65;
        c.fillRect(W * (0.3 + i * 0.05) - bw / 2, H * 0.86 - bh, bw, bh);
        c.globalAlpha = 1;
      }
      tower(W * 0.82, H * 0.95, W * 0.2, H * 0.42, "#0c1522", "#ffcf7a", { steps: 4, spire: H * 0.1, prob: 0.3 });
      tower(W * 0.62, H * 0.95, W * 0.12, H * 0.26, "#142335", "#ffcf7a", { steps: 3, spire: H * 0.04, prob: 0.2 });
      tower(W * 0.46, H * 0.95, W * 0.1, H * 0.18, "#16283b", "#ffcf7a", { steps: 2, prob: 0.15 });
      // Roof ledge in the foreground.
      poly([[0, H * 0.82], [W * 0.46, H * 0.79], [W * 0.5, H * 0.83], [W * 0.5, H], [0, H]], "#070b12");
      c.fillStyle = "#101823";
      c.fillRect(0, H * 0.8, W * 0.47, H * 0.012);
      // Cape billowing to the left.
      const fx = W * 0.3,
        fy = H * 0.805;
      poly(
        [[fx + W * 0.012, fy - H * 0.3], [fx - W * 0.14, fy - H * 0.24], [fx - W * 0.28, fy - H * 0.09], [fx - W * 0.2, fy - H * 0.13],
         [fx - W * 0.17, fy - H * 0.02], [fx - W * 0.1, fy - H * 0.08], [fx - W * 0.05, fy], [fx + W * 0.03, fy - H * 0.12]],
        "#05080e",
      );
      // Legs, torso, arms, head and ears.
      poly([[fx - W * 0.03, fy - H * 0.13], [fx - W * 0.035, fy], [fx + W * 0.005, fy], [fx + W * 0.012, fy - H * 0.1]], "#070a10");
      poly([[fx + W * 0.012, fy - H * 0.1], [fx + W * 0.02, fy], [fx + W * 0.06, fy], [fx + W * 0.05, fy - H * 0.13]], "#070a10");
      poly([[fx - W * 0.045, fy - H * 0.3], [fx + W * 0.07, fy - H * 0.3], [fx + W * 0.055, fy - H * 0.12], [fx - W * 0.03, fy - H * 0.12]], "#090d15");
      poly([[fx + W * 0.07, fy - H * 0.29], [fx + W * 0.1, fy - H * 0.2], [fx + W * 0.085, fy - H * 0.17], [fx + W * 0.055, fy - H * 0.22]], "#090d15");
      c.fillStyle = "#090d15";
      c.beginPath();
      c.ellipse(fx + W * 0.012, fy - H * 0.325, W * 0.03, H * 0.027, 0, 0, Math.PI * 2);
      c.fill();
      poly([[fx - W * 0.012, fy - H * 0.345], [fx - W * 0.01, fy - H * 0.385], [fx + W * 0.006, fy - H * 0.35]], "#090d15");
      poly([[fx + W * 0.022, fy - H * 0.35], [fx + W * 0.04, fy - H * 0.385], [fx + W * 0.04, fy - H * 0.34]], "#090d15");
      // Moonlit rim on the figure.
      c.strokeStyle = "rgba(255,190,120,0.55)";
      c.lineWidth = W * 0.004;
      c.beginPath();
      c.moveTo(fx + W * 0.07, fy - H * 0.29);
      c.lineTo(fx + W * 0.055, fy - H * 0.12);
      c.stroke();
    },

    // A cowled profile against deep red.
    profile() {
      c.fillStyle = lin(0, 0, W, H, [[0, "#6e1214"], [0.55, "#a8201d"], [1, "#7c1514"]]);
      c.fillRect(0, 0, W, H);
      c.fillStyle = lin(0, 0, W * 0.5, 0, [[0, "rgba(10,12,18,0.85)"], [1, "rgba(10,12,18,0)"]]);
      c.fillRect(0, 0, W * 0.5, H);
      glow(W * 0.78, H * 0.3, W * 0.7, "rgba(255,90,60,0.35)", 1);
      // Cape and shoulders.
      poly([[0, H], [0, H * 0.78], [W * 0.18, H * 0.7], [W * 0.5, H * 0.74], [W * 0.78, H * 0.88], [W, H * 0.86], [W, H]], "#0b0e17");
      poly([[W * 0.3, H * 0.74], [W * 0.5, H * 0.66], [W * 0.62, H * 0.74], [W * 0.5, H * 0.8]], "#151a28");
      // Neck and jaw (lit from the right).
      poly([[W * 0.46, H * 0.62], [W * 0.66, H * 0.6], [W * 0.7, H * 0.72], [W * 0.5, H * 0.76]], "#9b6247");
      // Cowl: back of the head, brow and a pointed ear.
      poly(
        [[W * 0.22, H * 0.6], [W * 0.2, H * 0.3], [W * 0.28, H * 0.16], [W * 0.31, H * 0.07], [W * 0.38, H * 0.13], [W * 0.46, H * 0.15], [W * 0.62, H * 0.16],
         [W * 0.8, H * 0.24], [W * 0.88, H * 0.34], [W * 0.84, H * 0.4], [W * 0.78, H * 0.42], [W * 0.62, H * 0.43], [W * 0.5, H * 0.6]],
        lin(0, 0, W, H * 0.5, [[0, "#1a1f2d"], [0.6, "#2c3345"], [1, "#454e63"]]),
      );
      // Face: nose, lips and chin lit warm from the right.
      poly(
        [[W * 0.84, H * 0.4], [W * 0.88, H * 0.45], [W * 0.84, H * 0.47], [W * 0.86, H * 0.5], [W * 0.82, H * 0.52], [W * 0.84, H * 0.55],
         [W * 0.8, H * 0.58], [W * 0.82, H * 0.62], [W * 0.74, H * 0.68], [W * 0.62, H * 0.66], [W * 0.5, H * 0.6], [W * 0.62, H * 0.43], [W * 0.78, H * 0.42]],
        lin(W * 0.5, 0, W * 0.9, 0, [[0, "#6b3d2c"], [0.6, "#c58a64"], [1, "#e0a679"]]),
      );
      // Eye slit with an orange glint, and a firm mouth line.
      poly([[W * 0.66, H * 0.36], [W * 0.82, H * 0.34], [W * 0.84, H * 0.37], [W * 0.7, H * 0.4]], "#05070c");
      poly([[W * 0.73, H * 0.365], [W * 0.8, H * 0.353], [W * 0.805, H * 0.368], [W * 0.74, H * 0.378]], "#ffd7a0");
      c.strokeStyle = "rgba(60,25,20,0.8)";
      c.lineWidth = W * 0.007;
      c.beginPath();
      c.moveTo(W * 0.8, H * 0.575);
      c.lineTo(W * 0.72, H * 0.585);
      c.stroke();
      // Rim light along the cowl and brow.
      c.strokeStyle = "rgba(255,150,100,0.6)";
      c.lineWidth = W * 0.006;
      c.beginPath();
      c.moveTo(W * 0.62, H * 0.14);
      c.lineTo(W * 0.8, H * 0.24);
      c.lineTo(W * 0.88, H * 0.34);
      c.stroke();
    },

    // A wet street seen down its length, with red windows in the left facade.
    street() {
      const vx = W * 0.56,
        vy = H * 0.5;
      c.fillStyle = lin(0, 0, 0, vy, [[0, "#0a1020"], [0.7, "#1c2a44"], [1, "#e0914a"]]);
      c.fillRect(0, 0, W, H);
      glow(vx, vy, W * 0.5, "rgba(255,150,70,0.8)", 1);
      // Far buildings at the end of the street.
      for (let i = 0; i < 9; i++) {
        const bw = W * (0.03 + rnd() * 0.03),
          bh = H * (0.05 + rnd() * 0.1);
        c.fillStyle = "#3a3646";
        c.fillRect(vx - W * 0.16 + i * W * 0.035, vy - bh, bw, bh);
      }
      // Facades: quads that converge on the vanishing point, with a window grid on each.
      const facade = (x0, left, fill, red) => {
        const sgn = left ? -1 : 1;
        const near = [x0, 0, x0, H * 0.86],
          far = [vx + sgn * W * 0.07, vy - H * 0.2, vx + sgn * W * 0.07, vy + H * 0.04];
        poly([[near[0], near[1]], [far[0], far[1]], [far[2], far[3]], [near[2], near[3]]], fill);
        for (let r = 0; r < 14; r++)
          for (let k = 0; k < 6; k++) {
            const t0 = k / 6 + 0.02,
              t1 = (k + 0.62) / 6;
            const px = (t) => near[0] + (far[0] - near[0]) * t,
              top = (t) => near[1] + (far[1] - near[1]) * t,
              bot = (t) => near[3] + (far[3] - near[3]) * t;
            const row = (t, f) => top(t) + (bot(t) - top(t)) * f;
            const f0 = (r + 0.2) / 14,
              f1 = (r + 0.62) / 14;
            const on = red && rnd() < 0.22,
              warm = rnd() < 0.08;
            const col = on ? "#ff3a2c" : warm ? "#ffb85a" : "rgba(8,12,22,0.9)";
            if (on) glow((px(t0) + px(t1)) / 2, (row(t0, f0) + row(t1, f1)) / 2, W * 0.05, "rgba(255,60,40,0.5)", 0.8);
            poly([[px(t0), row(t0, f0)], [px(t1), row(t1, f0)], [px(t1), row(t1, f1)], [px(t0), row(t0, f1)]], col);
          }
      };
      facade(-W * 0.02, true, "#0b0f1a", true);
      facade(W * 1.02, false, "#10192b", false);
      // Wet road with lamp and window reflections.
      poly([[0, H], [vx - W * 0.07, vy + H * 0.04], [vx + W * 0.07, vy + H * 0.04], [W, H]], lin(0, vy, 0, H, [[0, "#c5733a"], [0.25, "#2a2f45"], [1, "#0b0d16"]]));
      c.globalCompositeOperation = "lighter";
      for (let i = 0; i < 26; i++) {
        const x = vx + (rnd() - 0.5) * W * 0.5 * (0.2 + rnd()),
          y0 = vy + H * 0.05,
          len = H * (0.1 + rnd() * 0.3);
        c.strokeStyle = rnd() < 0.5 ? "rgba(255,70,50," + (0.1 + rnd() * 0.18) + ")" : "rgba(255,170,90," + (0.08 + rnd() * 0.16) + ")";
        c.lineWidth = W * (0.004 + rnd() * 0.01);
        c.beginPath();
        c.moveTo(x, y0);
        c.lineTo(x + (x - vx) * 0.6, y0 + len);
        c.stroke();
      }
      c.globalCompositeOperation = "source-over";
      rain(160, 0.18, H * 0.06, 0.15);
    },

    // The whole city against a huge orange moon.
    skyline() {
      c.fillStyle = lin(0, 0, 0, H, [[0, "#0a1020"], [0.45, "#1d2b4a"], [0.7, "#c9803d"], [1, "#e6a14f"]]);
      c.fillRect(0, 0, W, H);
      const mx = W * 0.56,
        my = H * 0.43,
        mr = W * 0.34;
      glow(mx, my, mr * 2.4, "rgba(255,160,70,0.6)", 1);
      c.fillStyle = rad(mx - mr * 0.2, my - mr * 0.25, mr * 0.1, mr, [[0, "#ffe5b8"], [0.6, "#f7bb6c"], [1, "#e9964a"]]);
      c.beginPath();
      c.arc(mx, my, mr, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = "rgba(185,100,40,0.2)";
      for (const [dx, dy, r] of [[-0.35, -0.1, 0.2], [0.3, 0.15, 0.28], [0.05, -0.45, 0.12], [-0.1, 0.45, 0.16], [0.4, -0.3, 0.1]]) {
        c.beginPath();
        c.arc(mx + dx * mr, my + dy * mr, r * mr, 0, Math.PI * 2);
        c.fill();
      }
      // Mid-ground skyline, lighter with haze, then a black foreground wall of towers.
      for (let i = 0; i < 18; i++) {
        const bw = W * (0.05 + rnd() * 0.05),
          bh = H * (0.12 + rnd() * 0.18);
        c.fillStyle = "#3c3a55";
        c.globalAlpha = 0.75;
        c.fillRect(i * W * 0.058 - bw * 0.3, H * 0.92 - bh, bw, bh);
        c.globalAlpha = 1;
      }
      for (let i = 0; i < 11; i++) {
        const x = W * (0.02 + i * 0.095 + rnd() * 0.03);
        tower(x, H * 1.01, W * (0.07 + rnd() * 0.05), H * (0.14 + rnd() * 0.16), "#090c14", "#ffc873", { steps: 3, spire: rnd() < 0.5 ? H * 0.05 : 0, prob: 0.3, wx: 8, wy: 11 });
      }
      tower(W * 0.55, H * 1.01, W * 0.13, H * 0.3, "#07090f", "#ffc873", { steps: 4, spire: H * 0.12, prob: 0.3, wx: 8, wy: 11 });
      tower(W * 0.34, H * 1.01, W * 0.1, H * 0.24, "#07090f", "#ffc873", { steps: 3, spire: H * 0.05, prob: 0.3, wx: 8, wy: 11 });
      c.fillStyle = lin(0, H * 0.85, 0, H, [[0, "rgba(230,150,70,0)"], [1, "rgba(230,150,70,0.4)"]]);
      c.fillRect(0, H * 0.85, W, H * 0.15);
    },

    // A crow on a wet roof edge, one lit window below.
    crow() {
      c.fillStyle = lin(0, 0, W, H, [[0, "#0c1a26"], [0.5, "#1c3441"], [1, "#0f2029"]]);
      c.fillRect(0, 0, W, H);
      glow(W * 0.2, H * 0.1, W * 0.8, "rgba(120,170,190,0.25)", 1);
      rain(260, 0.2, H * 0.09, 0.32);
      // Building corner at the lower right with a roof edge running up to the left.
      poly([[W * 0.12, H * 0.62], [W, H * 0.4], [W, H], [W * 0.12, H], [W * 0.12, H * 0.8]], "#0a1218");
      poly([[W * 0.12, H * 0.62], [W, H * 0.4], [W, H * 0.44], [W * 0.12, H * 0.67]], "#26343e");
      poly([[W * 0.12, H * 0.67], [W, H * 0.44], [W, H * 0.465], [W * 0.12, H * 0.69]], "#101920");
      // The lit window, with a cross frame and warm spill.
      const wx = W * 0.62,
        wy = H * 0.66,
        ww = W * 0.22,
        wh = H * 0.17;
      glow(wx + ww / 2, wy + wh / 2, W * 0.5, "rgba(255,150,60,0.5)", 1);
      c.fillStyle = lin(0, wy, 0, wy + wh, [[0, "#ffb347"], [1, "#e0701f"]]);
      c.fillRect(wx, wy, ww, wh);
      c.fillStyle = "#0a1218";
      c.fillRect(wx + ww / 2 - 3, wy, 6, wh);
      c.fillRect(wx, wy + wh * 0.5 - 3, ww, 6);
      c.strokeStyle = "#0a1218";
      c.lineWidth = 7;
      c.strokeRect(wx, wy, ww, wh);
      // The crow: body, head, beak, tail and legs, with a cold rim light.
      const bx = W * 0.5,
        by = H * 0.51;
      c.fillStyle = "#04070b";
      c.beginPath();
      c.ellipse(bx, by, W * 0.13, H * 0.05, -0.28, 0, Math.PI * 2);
      c.fill();
      c.beginPath();
      c.ellipse(bx + W * 0.115, by - H * 0.045, W * 0.04, H * 0.03, 0, 0, Math.PI * 2);
      c.fill();
      poly([[bx + W * 0.15, by - H * 0.06], [bx + W * 0.235, by - H * 0.045], [bx + W * 0.15, by - H * 0.03]], "#04070b");
      poly([[bx - W * 0.1, by + H * 0.01], [bx - W * 0.28, by + H * 0.07], [bx - W * 0.3, by + H * 0.055], [bx - W * 0.12, by - H * 0.02]], "#04070b");
      c.strokeStyle = "#04070b";
      c.lineWidth = W * 0.006;
      c.beginPath();
      c.moveTo(bx - W * 0.01, by + H * 0.04);
      c.lineTo(bx - W * 0.015, by + H * 0.07);
      c.moveTo(bx + W * 0.03, by + H * 0.04);
      c.lineTo(bx + W * 0.04, by + H * 0.06);
      c.stroke();
      c.strokeStyle = "rgba(160,200,220,0.5)";
      c.lineWidth = W * 0.004;
      c.beginPath();
      c.ellipse(bx, by, W * 0.13, H * 0.05, -0.28, Math.PI * 1.05, Math.PI * 1.7);
      c.stroke();
      c.fillStyle = "#ffd7a0";
      c.beginPath();
      c.arc(bx + W * 0.125, by - H * 0.05, W * 0.006, 0, Math.PI * 2);
      c.fill();
      rain(80, 0.32, H * 0.05, 0.32);
    },
  };

  // Paint into the framed area, leaving a cream mat around it.
  const m = Math.round(W * 0.03),
    iw = W - m * 2,
    ih = H - m * 2;
  c.fillStyle = "#e9dfca";
  c.fillRect(0, 0, W, H);
  c.save();
  c.translate(m, m);
  c.beginPath();
  c.rect(0, 0, iw, ih);
  c.clip();
  // The painters work in the size of the framed area.
  W = iw;
  H = ih;
  paint[kind]();
  // Film grain and a gentle vignette over the picture.
  for (let i = 0; i < 9000; i++) {
    c.fillStyle = "rgba(" + (rnd() < 0.5 ? "255,240,220" : "0,0,0") + "," + (0.02 + rnd() * 0.04) + ")";
    c.fillRect(rnd() * W, rnd() * H, 1 + rnd() * 1.5, 1 + rnd() * 1.5);
  }
  c.fillStyle = rad(W / 2, H / 2, Math.min(W, H) * 0.35, Math.max(W, H) * 0.75, [[0, "rgba(0,0,0,0)"], [1, "rgba(0,0,0,0.5)"]]);
  c.fillRect(0, 0, W, H);
  c.restore();
  c.strokeStyle = "rgba(40,30,20,0.55)";
  c.lineWidth = 2;
  c.strokeRect(m, m, iw, ih);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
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
