import * as T from "three";
import { dimIndirect } from "./indirect.js";
import { rooms, walls } from "./plan.js";
import {
  setup,
  capture4K,
  camera,
  draw,
  lighting,
  dimFixtures,
  updateLights,
  lightLevels,
  mode,
  quality,
  adapt,
  inside,
  canStand,
  obstacles,
} from "./engine.js";
const $ = (s) => document.querySelector(s),
  all = (s) => [...document.querySelectorAll(s)];
const stage = $("#stage"),
  canvas = $("#world"),
  prefs = $("#prefs"),
  loader = $("#loader");
const coarse = matchMedia("(pointer:coarse)").matches;
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const paths = {
  Dollhouse: "M3 8l9-5 9 5-9 5z M3 8v9l9 5 9-5V8 M12 13v9",
  Plan: "M3 3h18v18H3z M11 3v9h10 M3 15h8v6",
  Walk: "M14 6a2 2 0 1 0 0-4 2 2 0 0 0 0 4 M8 21l4-8-2-3-3 4 M13 8l3 5 4 1 M13 8l-3 4 5 4 2 5",
  Daylight:
    "M12 2v2 M12 20v2 M2 12h2 M20 12h2 M5 5l2 2 M17 17l2 2 M5 19l2-2 M17 7l2-2 M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0",
  "Golden hour": "M2 17h20 M5 20h14 M7 15a5 5 0 0 1 10 0 M12 3v3 M3 8l2 2 M21 8l-2 2",
  Night: "M20 16A9 9 0 0 1 9 4a9 9 0 1 0 11 12",
  settings:
    "M4 7h6m4 0h6M4 17h10m4 0h2 M14 7a2 2 0 1 1-4 0 2 2 0 0 1 4 0 M18 17a2 2 0 1 1-4 0 2 2 0 0 1 4 0",
  full: "M8 3H3v5 M16 3h5v5 M3 16v5h5 M21 16v5h-5",
  spaces: "M4 6h16 M4 12h16 M4 18h10",
  follow: "M12 3l7 17-7-4-7 4z",
  chev: "M6 9l6 6 6-6",
};
function icon(k, size = 17) {
  return (
    '<svg aria-hidden="true" width="' +
    size +
    '" height="' +
    size +
    '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="' +
    paths[k] +
    '"/></svg>'
  );
}
let view = "Dollhouse",
  room = rooms[0],
  phase = "Daylight",
  ready = false,
  renderer = null,
  yaw = 0,
  pitch = -0.04,
  orbit = -0.3,
  angle = 0.96,
  zoom = 1,
  dirty = true,
  frames = 0,
  joyX = 0,
  joyY = 0,
  last = 0,
  avgMs = 16,
  slowFrames = 0,
  follow = false,
  hintTimer = 0;
const keys = new Set(),
  pointers = new Map();

/* Saved preferences (best effort: private windows can refuse storage). */
const store = {
  get() {
    try {
      return JSON.parse(localStorage.getItem("rgm3d") || "{}");
    } catch {
      return {};
    }
  },
  set(patch) {
    try {
      localStorage.setItem("rgm3d", JSON.stringify({ ...store.get(), ...patch }));
    } catch {}
  },
};
const saved = store.get();

const groups = [
  ["Living spaces", ["living", "kitchen", "study", "foyer", "front", "passage"]],
  ["Bedrooms", ["master", "sage", "guest"]],
  ["Bathrooms", ["masterBath", "commonBath", "powder", "guestBath"]],
  ["Balconies & utility", rooms.filter((r) => r.outdoor).map((r) => r.id)],
];
const colors = {
  living: "#d8c7ae",
  master: "#b69f88",
  sage: "#a6b098",
  guest: "#baaa9c",
  study: "#977a5d",
  kitchen: "#c9b89d",
  foyer: "#c2aa8c",
  passage: "#d9d2bf",
};
const shade = (r) => colors[r.id] || (r.outdoor ? "#a9b49b" : "#adbbb3");
const front = { id: "front", name: "Front door", dim: "Exterior view" };
let outside = false,
  turn = 0,
  range = 1;
const foyerRoom = rooms.find((r) => r.id === "foyer");
$("#stepInside").onclick = () => enter(foyerRoom);
for (const [name, ids] of groups) {
  const d = document.createElement("details");
  d.open = name === "Living spaces" || name === "Bedrooms";
  const s = document.createElement("summary");
  s.textContent = name;
  d.append(s);
  for (const id of ids) {
    const r = id === "front" ? front : rooms.find((r) => r.id === id),
      btn = document.createElement("button");
    btn.dataset.room = id;
    btn.innerHTML =
      '<i class="swatch" style="--sw:' +
      shade(r) +
      '"></i><span>' +
      r.name +
      "<small>" +
      r.dim +
      "</small></span>";
    btn.onclick = () => {
      closeDirectory();
      enter(r);
    };
    d.append(btn);
  }
  $("#directory").append(d);
}
for (const b of all("[data-mode]")) {
  b.innerHTML = icon(b.dataset.mode) + b.textContent;
  b.onclick = () => setView(b.dataset.mode);
}
for (const k of ["settings", "full", "spaces"])
  $(k === "spaces" ? "#spacesBtn" : "#" + k).innerHTML = icon(k, k === "spaces" ? 20 : 17);
$("#miniFollow").innerHTML = icon("follow", 15);
$("#bmClose").setAttribute("aria-label", "Close floor plan");
if (!document.fullscreenEnabled) $("#full").hidden = true;

/* Page lock: no pinch zoom, no text or page selection, no long-press callouts. */
for (const ev of ["gesturestart", "gesturechange", "gestureend"])
  document.addEventListener(ev, (e) => e.preventDefault(), { passive: false });
document.addEventListener(
  "touchmove",
  (e) => {
    if (e.touches.length > 1 || e.scale > 1) e.preventDefault();
  },
  { passive: false },
);
document.addEventListener("contextmenu", (e) => e.preventDefault());
document.addEventListener("dragstart", (e) => e.preventDefault());
document.addEventListener("selectstart", (e) => {
  if (!e.target.closest?.("input, textarea")) e.preventDefault();
});

/* Mode switch: a glass pebble slides under the active segment. Position and width are CSS
   transitions (interruptible); the squash-and-stretch is a separate, decorative animation. */
let pillX = null;
function placePill(instant = false) {
  const sw = $(".switch"),
    active = sw.querySelector(".active");
  if (!active) return;
  const pill = sw.querySelector(".pill"),
    x = active.offsetLeft;
  if (instant) pill.style.transition = "none";
  sw.style.setProperty("--x", x + "px");
  sw.style.setProperty("--w", active.offsetWidth + "px");
  if (instant) requestAnimationFrame(() => (pill.style.transition = ""));
  else if (
    pillX !== null &&
    pillX !== x &&
    pill.animate &&
    !matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    const far = Math.min(1, Math.abs(x - pillX) / 160);
    pill.animate(
      [
        { scale: "1 1" },
        {
          scale: 1 + 0.16 * (0.5 + far) + " " + (1 - 0.1 * (0.5 + far)),
          offset: 0.38,
        },
        { scale: "1.02 0.99", offset: 0.72 },
        { scale: "1 1" },
      ],
      { duration: 460, easing: "cubic-bezier(0.23, 1, 0.32, 1)" },
    );
  }
  pillX = x;
}
// Press feedback: the pebble swells slightly under the finger, like a drop of liquid.
for (const b of document.querySelectorAll(".switch button"))
  for (const [ev, on] of [
    ["pointerdown", true],
    ["pointerup", false],
    ["pointerleave", false],
    ["pointercancel", false],
  ])
    b.addEventListener(ev, () =>
      $(".switch").classList.toggle("pressing", on && b.classList.contains("active")),
    );
let miniNameShown = "";
function setMiniName(name) {
  const el = $("#miniName");
  if (!el || name === miniNameShown) return;
  miniNameShown = name;
  el.textContent = name;
  el.classList.remove("swap");
  void el.offsetWidth;
  el.classList.add("swap");
}

/* Plans ------------------------------------------------------------------- */
// One builder draws the full plan, the expanded map and the minimap, so they always agree.
const MAP_BOX = "-10 10 1190 1100";
function planSvg(kind) {
  const mini = kind === "mini",
    labelled = kind !== "mini",
    big = kind === "big",
    nameSize =
      kind === "plan" ? (innerWidth < 720 ? 34 : 22) : kind === "big" && innerWidth < 720 ? 31 : 27,
    phoneBig = kind === "big" && innerWidth < 720,
    short = {
      sageBal: "Sage balcony",
      masterBal: "Primary balcony",
      guestBal: "Guest balcony",
      livingBal: "Living balcony",
      utility1: "Kitchen utility",
      utility2: "Central utility",
      utility3: "Study utility",
      powder: "Toilet",
      masterBath: "Primary ensuite",
      guestBath: "Guest bath",
      commonBath: "Common bath",
      foyer: "Foyer",
    },
    polys = rooms
      .map(
        (r) =>
          "<polygon " +
          (mini
            ? ""
            : 'role="button" tabindex="0" aria-label="' + r.name + '" data-space="' + r.id + '" ') +
          'data-id="' +
          r.id +
          '" points="' +
          r.poly.map((p) => p.join(",")).join(" ") +
          '" fill="' +
          shade(r) +
          '"><title>' +
          r.name +
          " · " +
          r.dim +
          "</title></polygon>",
      )
      .join(""),
    furniture = obstacles
      .map(
        ([a, b, c, d]) =>
          '<rect x="' +
          a.toFixed(0) +
          '" y="' +
          b.toFixed(0) +
          '" width="' +
          (c - a).toFixed(0) +
          '" height="' +
          (d - b).toFixed(0) +
          '" rx="6" fill="#3b3024" fill-opacity=".13" pointer-events="none"/>',
      )
      .join(""),
    lines = walls
      .filter((w) => !["door", "slider"].includes(w[4]))
      .map(
        ([x, z, u, v, t]) =>
          '<path d="M' +
          x +
          " " +
          z +
          " L" +
          u +
          " " +
          v +
          '" stroke="' +
          (t === "rail" ? "#888c7e" : t === "window" ? "#7fa3a8" : "#4a443b") +
          '" stroke-width="' +
          (t === "rail" ? 4 : t === "window" ? 5 : 8) +
          '" stroke-linecap="round" pointer-events="none"/>',
      )
      .join(""),
    doors = walls
      .filter((w) => w[4] === "door")
      .map(
        ([x, z, u, v]) =>
          '<path d="M' +
          x +
          " " +
          z +
          " L" +
          u +
          " " +
          v +
          '" stroke="#b8934a" stroke-width="5" stroke-linecap="round" stroke-opacity=".8" pointer-events="none"/>',
      )
      .join(""),
    names = labelled
      ? rooms
          .filter((r) => !(phoneBig && (r.outdoor || r.id === "powder")))
          .map((r) => {
            const x = r.poly.reduce((a, p) => a + p[0], 0) / r.poly.length,
              z = r.poly.reduce((a, p) => a + p[1], 0) / r.poly.length;
            const size = r.outdoor || short[r.id] ? nameSize * 0.8 : nameSize,
              name = short[r.id] || r.name,
              dim = !phoneBig && (big || kind === "plan") && !r.outdoor && r.id !== "powder";
            return (
              '<g class="lbl" data-cx="' +
              x.toFixed(0) +
              '" data-cz="' +
              z.toFixed(0) +
              '" transform="translate(' +
              x +
              " " +
              z +
              ')" pointer-events="none">' +
              '<text text-anchor="middle" y="' +
              (r.outdoor ? 0 : -2) +
              '" font-size="' +
              size +
              '" font-weight="600" fill="#26312a">' +
              name +
              "</text>" +
              (dim
                ? '<text text-anchor="middle" y="' +
                  size * 0.95 +
                  '" font-size="' +
                  size * 0.72 +
                  '" fill="#4b554c">' +
                  r.dim +
                  "</text>"
                : "") +
              "</g>"
            );
          })
          .join("")
      : "";
  const live =
    kind === "plan"
      ? ""
      : '<defs><radialGradient id="cf-' +
        kind +
        '" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="340"><stop offset="0" stop-color="#2f7d5f" stop-opacity=".85"/><stop offset="1" stop-color="#2f7d5f" stop-opacity="0"/></radialGradient></defs>' +
        '<polyline class="trail" fill="none" stroke="#2f7d5f" stroke-opacity=".38" stroke-width="7" stroke-dasharray="2 16" stroke-linecap="round" stroke-linejoin="round" pointer-events="none"/>' +
        '<path class="cone" fill="url(#cf-' +
        kind +
        ')" pointer-events="none"/><path class="coneEdge" fill="none" stroke="#2f7d5f" stroke-opacity=".55" stroke-width="5" stroke-linecap="round" pointer-events="none"/>' +
        '<circle class="halo" r="54" fill="#2f7d5f" fill-opacity=".2" pointer-events="none"/>' +
        '<circle class="you" r="30" fill="#1d503e" stroke="#fff" stroke-width="13" pointer-events="none"/>';
  return (
    '<svg viewBox="' +
    (kind === "plan" ? "-56 -100 1305 1330" : MAP_BOX) +
    '" data-kind="' +
    kind +
    '" aria-label="Apartment floor plan"><g class="world">' +
    polys +
    furniture +
    lines +
    doors +
    names +
    live +
    "</g></svg>"
  );
}
let trail = [];
function trailPoints() {
  return trail.map((p) => p[0].toFixed(0) + "," + p[1].toFixed(0)).join(" ");
}
function paintMap(svg) {
  if (!svg || !svg.isConnected) return;
  const kind = svg.dataset.kind,
    px = camera.position.x * 24,
    pz = camera.position.z * 24,
    half = Math.atan(Math.tan(T.MathUtils.degToRad(camera.fov) / 2) * camera.aspect),
    heading = Math.atan2(-Math.cos(yaw), -Math.sin(yaw)),
    r = kind === "mini" ? 320 : 360,
    el = (c) => svg.querySelector("." + c);
  const edge = [];
  for (let i = 0; i <= 16; i++) {
    const a = heading - half + (2 * half * i) / 16;
    edge.push((px + Math.cos(a) * r).toFixed(1) + " " + (pz + Math.sin(a) * r).toFixed(1));
  }
  el("cone").setAttribute(
    "d",
    "M" + px.toFixed(1) + " " + pz.toFixed(1) + " L" + edge.join(" L") + " Z",
  );
  el("coneEdge").setAttribute(
    "d",
    "M" + edge[0] + " L" + px.toFixed(1) + " " + pz.toFixed(1) + " L" + edge[16],
  );
  const g = svg.querySelector("radialGradient");
  for (const [k, v] of [
    ["cx", px],
    ["cy", pz],
    ["fx", px],
    ["fy", pz],
  ])
    g.setAttribute(k, v);
  for (const c of ["you", "halo"]) {
    el(c).setAttribute("cx", px);
    el(c).setAttribute("cy", pz);
  }
  el("trail").setAttribute("points", trailPoints());
  const w = svg.querySelector(".world");
  if (kind === "mini" && follow) {
    // Heading-up: the dot sits low in the frame so there is more map ahead of you.
    const rot = ((-Math.PI / 2 - heading) * 180) / Math.PI,
      k = 2.1;
    w.setAttribute(
      "transform",
      "translate(595 " +
        (10 + 1100 * 0.64) +
        ") scale(" +
        k +
        ") rotate(" +
        rot.toFixed(2) +
        ") translate(" +
        -px.toFixed(1) +
        " " +
        -pz.toFixed(1) +
        ")",
    );
    svg.classList.add("follow");
    for (const l of svg.querySelectorAll(".lbl")) {
      l.setAttribute(
        "transform",
        "translate(" + l.dataset.cx + " " + l.dataset.cz + ") rotate(" + (-rot).toFixed(2) + ")",
      );
    }
  } else if (w.hasAttribute("transform")) {
    w.removeAttribute("transform");
    svg.classList.remove("follow");
    for (const l of svg.querySelectorAll(".lbl"))
      l.setAttribute("transform", "translate(" + l.dataset.cx + " " + l.dataset.cz + ")");
  }
}
function highlight(svg) {
  if (!svg) return;
  for (const p of svg.querySelectorAll("polygon[data-id]")) {
    const on = view === "Walk" && p.dataset.id === room.id;
    p.setAttribute("fill", on ? "#9fb893" : shade(rooms.find((r) => r.id === p.dataset.id)));
    p.setAttribute("stroke", on ? "#2f7d5f" : "none");
    p.setAttribute("stroke-width", on ? 9 : 0);
    p.setAttribute("stroke-linejoin", "round");
  }
}
let miniSvg = null,
  bigSvg = null;
function buildMini() {
  $("#miniOpen").innerHTML = planSvg("mini");
  miniSvg = $("#miniOpen svg");
  highlight(miniSvg);
}
function updateMini() {
  if (view !== "Walk") return;
  paintMap(miniSvg);
  if (bigOpen) paintMap(bigSvg);
}
function wirePlan(root) {
  for (const p of root.querySelectorAll("[data-space]")) {
    const go = () => {
      closeBig();
      enter(rooms.find((r) => r.id === p.dataset.space));
    };
    p.onclick = go;
    p.onkeydown = (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        go();
      }
    };
  }
}
function showPlan() {
  const map = $("#map");
  map.innerHTML = planSvg("plan");
  wirePlan(map);
}
let bigOpen = false,
  bigTimer = 0;
function openBig() {
  if (view !== "Walk" || bigOpen) return;
  bigOpen = true;
  clearTimeout(bigTimer);
  $("#bmBody").innerHTML = planSvg("big");
  bigSvg = $("#bmBody svg");
  wirePlan($("#bmBody"));
  highlight(bigSvg);
  $("#bmRoom").textContent = room.name;
  paintMap(bigSvg);
  $("#bigmap").classList.add("open");
  $("#scrim").classList.add("show");
  $("#bmClose").focus({ preventScroll: true });
}
function closeBig(refocus = true) {
  if (!bigOpen) return;
  bigOpen = false;
  $("#bigmap").classList.remove("open");
  $("#scrim").classList.remove("show");
  if (refocus) canvas.focus({ preventScroll: true });
}
$("#miniOpen").onclick = () => openBig();
$("#bmClose").onclick = () => closeBig();
$("#miniFollow").onclick = () => {
  follow = !follow;
  $("#miniFollow").setAttribute("aria-pressed", follow);
  $("#mini").dataset.follow = follow;
  store.set({ follow });
  paintMap(miniSvg);
};
follow = !!saved.follow && coarse === false ? true : follow;
$("#miniFollow").setAttribute("aria-pressed", follow);
$("#mini").dataset.follow = follow;

/* Title card ------------------------------------------------------------- */
function titleSwap() {
  if (reduced) return;
  $(".scene-title").animate(
    [
      { opacity: 0, filter: "blur(3px)", transform: "translateY(4px)" },
      { opacity: 1, filter: "blur(0)", transform: "none" },
    ],
    { duration: 240, easing: "cubic-bezier(0.23, 1, 0.32, 1)" },
  );
}
function roomInfo() {
  const walk = view === "Walk";
  const t = walk ? room.name : view === "Plan" ? "Apartment plan" : "Type 3 Residence";
  const sub = walk
    ? room.dim
    : view === "Plan"
      ? "Select a space to explore"
      : "Three bedrooms, a study and open-air terraces";
  const kick = walk
    ? outside
      ? "RESIDENCE ENTRY"
      : "INSIDE THE RESIDENCE"
    : view === "Plan"
      ? "ARCHITECTURAL PLAN"
      : "APARTMENT OVERVIEW";
  if ($("#title").textContent !== t || $("#kicker").textContent !== kick) {
    $("#title").textContent = t;
    $("#sub").textContent = sub;
    $("#kicker").textContent = kick;
    if (ready) titleSwap();
  }
  all("[data-room]").forEach((b) =>
    b.classList.toggle("active", walk && b.dataset.room === room.id),
  );
  if (walk && !outside) {
    if (!miniSvg || !miniSvg.isConnected) buildMini();
    highlight(miniSvg);
    setMiniName(room.name);
    if (bigOpen) {
      highlight(bigSvg);
      $("#bmRoom").textContent = room.name;
    }
    updateMini();
  }
}
function safePoint(r) {
  const [x, z] = r.view;
  for (let rad = 0; rad < 170; rad += 3) {
    for (let i = 0; i < (rad ? 32 : 1); i++) {
      let a = (i * Math.PI) / 16,
        u = x + Math.cos(a) * rad,
        v = z + Math.sin(a) * rad;
      if (inside(u, v, r.poly) && canStand(u, v)) return [u, v];
    }
  }
  return r.view;
}
const eyeHeight = () => 5.25 / (Number($("#scale").value) / 100);
function enter(r) {
  room = r;
  if (!ready) {
    roomInfo();
    $("#title").textContent = r.name;
    $("#sub").textContent = r.dim;
    closeDirectory();
    return;
  }
  const arrivals = {
    master: { view: [593, 482], target: [779, 366] },
    guest: { view: [813, 583], target: [946, 749] },
    sage: { view: [522, 486], target: [346, 389] },
    sageBal: { view: [506, 209], target: [458, 134] },
    masterBal: { view: [579, 161], target: [645, 106] },
    guestBal: { view: [1037, 496], target: [1108, 448] },
  };
  const viewRoom =
    r.id === "kitchen"
      ? { ...r, view: [299, 925], target: [192, 836] }
      : r.id === "foyer"
        ? { ...r, target: [145, 440] }
        : arrivals[r.id]
          ? { ...r, ...arrivals[r.id] }
          : r;
  if (r === front) {
    turn = 0;
    range = 1;
    camera.position.set(97.5 / 24, 4.45, 890 / 24 + 9);
    setView("Walk", true);
    return;
  }
  const [x, z] = safePoint(viewRoom);
  camera.position.set(x / 24, eyeHeight(), z / 24);
  trail = [[x, z]];
  yaw = Math.atan2(x - viewRoom.target[0], z - viewRoom.target[1]);
  pitch =
    {
      foyer: -0.08,
      master: -0.045,
      guest: -0.04,
      sage: -0.052,
      sageBal: -0.635,
      masterBal: -0.601,
      guestBal: -0.644,
      kitchen: -0.24,
      masterBath: -0.31,
      commonBath: -0.54,
      guestBath: -0.53,
      powder: -0.71,
      study: -0.23,
      utility1: -0.55,
      utility2: -0.57,
      utility3: -0.65,
    }[r.id] ?? (r.outdoor ? -0.54 : -0.13);
  setView("Walk", true);
  canvas.animate([{ opacity: 0.45 }, { opacity: 1 }], { duration: 220 });
}
// On phones the hint would crowd the thumbs, so it appears briefly as a floating tip instead.
let coachTimer = 0;
function coach(text) {
  const c = $("#coach");
  c.textContent = text;
  c.classList.add("show");
  clearTimeout(coachTimer);
  coachTimer = setTimeout(() => c.classList.remove("show"), 3800);
}
function showHint(text, fade) {
  const h = $("#hint");
  if (matchMedia("(max-width: 720px), (max-height: 520px) and (orientation: landscape)").matches)
    coach(text);
  h.textContent = text;
  h.classList.remove("fade");
  clearTimeout(hintTimer);
  if (fade) hintTimer = setTimeout(() => h.classList.add("fade"), 8000);
}
function setView(v, positioned = false) {
  if (!ready && v !== "Plan") return;
  if (v === "Walk" && !positioned) {
    enter(room);
    return;
  }
  view = v;
  outside = v === "Walk" && room === front;
  $("#stepInside").hidden = !outside;
  dirty = true;
  keys.clear();
  joyX = joyY = 0;
  closeDirectory();
  closeBig(false);
  document.body.classList.toggle("walk", v === "Walk");
  $("#save4k").hidden = v === "Plan";
  $("#map").style.display = v === "Plan" ? "block" : "none";
  canvas.style.visibility = v === "Plan" ? "hidden" : "visible";
  $("#mini").hidden = outside || v !== "Walk";
  $("#dirToggle").hidden = v !== "Walk";
  if (v !== "Walk") pinDir(false);
  $("#joy").hidden = outside || v !== "Walk" || !coarse;
  $("#compass").hidden = v === "Plan";
  $("#atmos").hidden = v === "Plan";
  if (v === "Plan") showPlan();
  if (ready) mode(v === "Walk", outside);
  all("[data-mode]").forEach((b) => {
    b.classList.toggle("active", b.dataset.mode === v);
    b.setAttribute("aria-pressed", b.dataset.mode === v);
  });
  placePill();
  showHint(
    outside
      ? "Drag sideways to orbit · Drag up to zoom"
      : v === "Walk"
        ? coarse
          ? "Walk pad to move · Drag to look"
          : "WASD to walk · Shift to sprint · Drag to look"
        : v === "Plan"
          ? "Select a room on the plan"
          : coarse
            ? "Drag to orbit · Pinch to zoom"
            : "Drag to orbit · Scroll to zoom",
    v === "Walk",
  );
  roomInfo();
}
function reset() {
  orbit = -0.3;
  angle = 0.96;
  zoom = 1;
  if (view === "Walk") enter(room);
  else setView(ready ? "Dollhouse" : "Plan");
}
$("#compass").onclick = reset;
$("#reset").onclick = () => {
  prefs.close();
  reset();
};

/* Space directory: sidebar on desktop, bottom sheet on phones. */
function openDirectory() {
  document.body.classList.add("directory-open");
  $("#scrim").classList.add("show");
}
function closeDirectory() {
  document.body.classList.remove("directory-open");
  if (!bigOpen) $("#scrim").classList.remove("show");
}
$("#spacesBtn").onclick = () =>
  document.body.classList.contains("directory-open") ? closeDirectory() : openDirectory();
$("#hideDir").onclick = closeDirectory;
$("#scrim").onclick = () => {
  closeDirectory();
  closeBig();
};
(() => {
  // Swipe the sheet down to dismiss: a quick flick is enough, not only a long drag.
  const sheet = $("#spaces");
  let y0 = 0,
    t0 = 0,
    drag = false,
    dy = 0;
  const grip = (e) => e.target.closest("#grab, .asidehead");
  sheet.addEventListener("pointerdown", (e) => {
    if (!grip(e) || innerWidth > 720 || e.target.closest("button")) return;
    drag = true;
    y0 = e.clientY;
    t0 = performance.now();
    dy = 0;
    sheet.setPointerCapture(e.pointerId);
    sheet.classList.add("dragging");
  });
  sheet.addEventListener("pointermove", (e) => {
    if (!drag) return;
    dy = e.clientY - y0;
    sheet.style.transform = "translateY(" + (dy > 0 ? dy : dy * 0.15) + "px)";
  });
  const end = (e) => {
    if (!drag) return;
    drag = false;
    sheet.classList.remove("dragging");
    sheet.style.transform = "";
    const v = dy / Math.max(1, performance.now() - t0);
    if (dy > 110 || v > 0.5) closeDirectory();
  };
  sheet.addEventListener("pointerup", end);
  sheet.addEventListener("pointercancel", end);
})();

/* Settings ------------------------------------------------------------------ */
$("#settings").onclick = () => prefs.showModal();
prefs.addEventListener("click", (e) => {
  if (e.target === prefs) prefs.close();
});
const qualityNotes = {
  Performance: "Lowest resolution and shadows. Best for older phones.",
  Balanced: "Live mirrors and adaptive resolution. Use Performance to disable reflections.",
  Ultra: "Full-size shadows and sharper mirror reflections. Needs a strong GPU.",
};
let chosenQuality = ["Performance", "Balanced", "Ultra"].includes(saved.q) ? saved.q : "Balanced";
function setQuality(q, persist = true) {
  chosenQuality = q;
  all("#qualitySeg button").forEach((b) => b.setAttribute("aria-checked", b.dataset.q === q));
  $("#qualityNote").textContent = qualityNotes[q];
  if (persist) store.set({ q });
  if (ready) quality(q);
  dirty = true;
}
all("#qualitySeg button").forEach((b) => (b.onclick = () => setQuality(b.dataset.q)));
function syncRange(el, out, fmt) {
  const p = ((el.value - el.min) / (el.max - el.min)) * 100;
  el.style.setProperty("--p", p + "%");
  if (out) $(out).textContent = fmt(el.value);
}
const ranges = [
  ["#fixtures", "#fixturePercent", (v) => v + "%", "fixtures"],
  ["#leds", "#ledPercent", (v) => v + "%", "leds"],
  ["#fov", "#fovOut", (v) => v + "°", "fov"],
  ["#scale", "#scaleOut", (v) => v + "%", "scale"],
];
for (const [sel, out, fmt, key] of ranges) {
  const el = $(sel);
  if (saved[key] != null) el.value = saved[key];
  syncRange(el, out, fmt);
  el.addEventListener("input", () => {
    syncRange(el, out, fmt);
    store.set({ [key]: Number(el.value) });
    if (key === "fixtures") dimFixtures(el.value / 100);
    if (key === "leds") dimIndirect(el.value / 100);
    dirty = true;
  });
}
if (saved.fixtures != null) dimFixtures($("#fixtures").value / 100);
if (saved.leds != null) dimIndirect(saved.leds / 100);
$("#full").onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    photo(true);
  }
  dirty = true;
};
function photo(on) {
  document.body.classList.toggle("photo", on);
  $("#restore").hidden = !on;
  dirty = true;
}
$("#photo").onclick = () => {
  prefs.close();
  photo(true);
};
$("#restore").onclick = () => photo(false);
$("#save4k").onclick = () => {
  prefs.close();
  dirty = true;
  const url = capture4K();
  if (!url) {
    showHint("4K unavailable on this device. Use Save view.", true);
    return;
  }
  const a = document.createElement("a");
  a.href = url;
  a.download = "rg-mirage-" + (view === "Walk" ? room.id : "dollhouse") + "-4k.png";
  a.click();
};
$("#save").onclick = () => {
  prefs.close();
  const a = document.createElement("a");
  if (view === "Plan") {
    a.href = URL.createObjectURL(
      new Blob([$("#map").innerHTML.replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" ')], {
        type: "image/svg+xml",
      }),
    );
    a.download = "residence-plan.svg";
  } else {
    dirty = true;
    a.href = canvas.toDataURL();
    a.download = "rg-mirage-" + (view === "Walk" ? room.id : "dollhouse") + ".png";
  }
  a.click();
  if (view === "Plan") setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};

/* Lighting menu ------------------------------------------------------------- */
function setMenu(open) {
  $("#lightMenu").classList.toggle("open", open);
  $("#light").setAttribute("aria-expanded", open);
}
function setLight(s) {
  phase = s;
  $("#light").innerHTML = icon(s) + s + '<span class="chev">' + icon("chev", 14) + "</span>";
  document.body.classList.toggle("night", s === "Night");
  if (ready) lighting(s);
  setMenu(false);
  all("[data-phase]").forEach((b) => b.classList.toggle("active", b.dataset.phase === s));
  dirty = true;
}
for (const p of ["Daylight", "Golden hour", "Night"]) {
  const b = document.createElement("button");
  b.innerHTML = icon(p, 16) + p;
  b.dataset.phase = p;
  b.setAttribute("role", "menuitem");
  b.onclick = () => setLight(p);
  $("#lightMenu").append(b);
}
$("#light").onclick = () => setMenu(!$("#lightMenu").classList.contains("open"));
document.addEventListener("pointerdown", (e) => {
  if (!e.target.closest("#atmos")) setMenu(false);
});
setLight("Daylight");

/* Looking and orbiting --------------------------------------------------------- */
canvas.onpointerdown = (e) => {
  canvas.focus({ preventScroll: true });
  canvas.setPointerCapture(e.pointerId);
  pointers.set(e.pointerId, [e.clientX, e.clientY]);
  setMenu(false);
};
canvas.onpointermove = (e) => {
  const prev = pointers.get(e.pointerId);
  if (!prev) return;
  const dx = e.clientX - prev[0],
    dy = e.clientY - prev[1];
  if (pointers.size === 2 && view === "Dollhouse") {
    const q = [...pointers.entries()].find(([k]) => k !== e.pointerId)[1];
    zoom = T.MathUtils.clamp(
      (zoom * Math.hypot(q[0] - prev[0], q[1] - prev[1])) /
        Math.max(1, Math.hypot(q[0] - e.clientX, q[1] - e.clientY)),
      0.45,
      2,
    );
  } else if (view === "Walk") {
    const k = coarse ? 0.0052 : 0.004;
    if (outside) {
      turn = T.MathUtils.clamp(turn - dx * k, -0.46, 0.46);
      range = T.MathUtils.clamp(range + dy * 0.003, 0.47, 1.15);
    } else {
      yaw -= dx * k;
      locate();
      pitch = T.MathUtils.clamp(pitch - dy * k, -1.28, 1.4);
    }
  } else {
    orbit -= dx * 0.007;
    angle = T.MathUtils.clamp(angle + dy * 0.005, 0.28, 1.52);
  }
  pointers.set(e.pointerId, [e.clientX, e.clientY]);
  dirty = true;
};
canvas.onlostpointercapture = (e) => pointers.delete(e.pointerId);
canvas.onwheel = (e) => {
  if (view === "Dollhouse") {
    e.preventDefault();
    zoom = T.MathUtils.clamp(zoom * Math.exp(e.deltaY * 0.001), 0.45, 2);
    dirty = true;
  }
};
const joy = $("#joy"),
  knob = joy.querySelector("i");
function stick(e) {
  const b = joy.getBoundingClientRect(),
    t = b.width * 0.3;
  let dx = e.clientX - (b.left + b.width / 2),
    dy = e.clientY - (b.top + b.height / 2);
  const m = Math.hypot(dx, dy);
  if (m > t) {
    dx *= t / m;
    dy *= t / m;
  }
  joyX = dx / t;
  joyY = dy / t;
  if (Math.hypot(joyX, joyY) < 0.14) joyX = joyY = 0;
  knob.style.transform = "translate(" + dx + "px," + dy + "px)";
}
joy.onpointerdown = (e) => {
  joy.setPointerCapture(e.pointerId);
  joy.classList.add("active");
  stick(e);
};
joy.onpointermove = (e) => {
  if (joy.hasPointerCapture(e.pointerId)) stick(e);
};
joy.onlostpointercapture = () => {
  joyX = joyY = 0;
  joy.classList.remove("active");
  knob.style.transform = "";
};
window.onkeydown = (e) => {
  if (e.key === "Escape") {
    photo(false);
    setMenu(false);
    closeDirectory();
    closeBig();
  }
  if (prefs.open || e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.code === "KeyM" && view === "Walk") {
    bigOpen ? closeBig() : openBig();
    return;
  }
  if (view !== "Walk" || bigOpen) return;
  if (
    [
      "KeyW",
      "KeyS",
      "KeyA",
      "KeyD",
      "ArrowUp",
      "ArrowDown",
      "ArrowLeft",
      "ArrowRight",
      "ShiftLeft",
      "ShiftRight",
    ].includes(e.code)
  ) {
    e.preventDefault();
    keys.add(e.code);
  }
};
window.onkeyup = (e) => keys.delete(e.code);
function pinDir(on = !document.body.classList.contains("dir-pinned")) {
  document.body.classList.toggle("dir-pinned", on);
  $("#dirToggle").setAttribute("aria-pressed", on);
  dirty = true;
}
$("#dirToggle").onclick = () => pinDir();
window.addEventListener("keydown", (e) => {
  if (e.code === "KeyR" && view === "Walk" && !prefs.open && !e.metaKey && !e.ctrlKey) pinDir();
});
window.onblur = () => {
  keys.clear();
  joyX = joyY = 0;
};
let resizeTimer = 0;
new ResizeObserver(() => {
  dirty = true;
  placePill(true);
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => {
    if (view === "Plan") showPlan();
  }, 180);
}).observe(stage);
// The room label follows where you stand, but in a doorway or the passage it names the room you are looking into.
function locate() {
  const p = camera.position;
  let r = rooms.find((r) => inside(p.x * 24, p.z * 24, r.poly));
  if (r && r.id === "passage") {
    const ax = p.x * 24 - Math.sin(yaw) * 34,
      az = p.z * 24 - Math.cos(yaw) * 34,
      a = rooms.find((q) => !q.outdoor && inside(ax, az, q.poly));
    if (a) r = a;
  }
  if (r && r !== room) {
    room = r;
    roomInfo();
  }
}
function frame(now) {
  requestAnimationFrame(frame);
  const raw = now - last;
  let dt = Math.min(0.045, raw / 1000);
  last = now;
  if (!ready || view === "Plan" || document.hidden) return;
  let x =
      joyX +
      Number(keys.has("KeyD") || keys.has("ArrowRight")) -
      Number(keys.has("KeyA") || keys.has("ArrowLeft")),
    z =
      joyY +
      Number(keys.has("KeyS") || keys.has("ArrowDown")) -
      Number(keys.has("KeyW") || keys.has("ArrowUp"));
  if (view === "Walk" && !outside && (x || z)) {
    const sprint =
        keys.has("ShiftLeft") || keys.has("ShiftRight")
          ? 1.9
          : Math.hypot(joyX, joyY) > 0.95
            ? 1.6
            : 1,
      f = (dt * 4.4 * sprint) / Math.max(1, Math.hypot(x, z)),
      dx = (x * Math.cos(yaw) + z * Math.sin(yaw)) * f,
      dz = (-x * Math.sin(yaw) + z * Math.cos(yaw)) * f,
      p = camera.position;
    if (canStand((p.x + dx) * 24, p.z * 24)) p.x += dx;
    if (canStand(p.x * 24, (p.z + dz) * 24)) p.z += dz;
    const t = trail[trail.length - 1];
    if (!t || Math.hypot(p.x * 24 - t[0], p.z * 24 - t[1]) > 36) {
      trail.push([p.x * 24, p.z * 24]);
      if (trail.length > 70) trail.shift();
    }
    locate();
    dirty = true;
    // Adaptive resolution keeps walking smooth on modest GPUs and phones.
    avgMs = avgMs * 0.9 + Math.min(raw, 100) * 0.1;
    if (++slowFrames >= 40) {
      slowFrames = 0;
      adapt(avgMs);
    }
  }
  // Proximity lighting settles every frame; a render is only needed while a fade is running.
  if (view === "Walk" && updateLights(dt)) dirty = true;
  if (!dirty) return;
  dirty = false;
  const w = stage.clientWidth,
    h = stage.clientHeight;
  camera.aspect = w / h;
  if (outside) {
    const d = T.MathUtils.clamp(5.94 / camera.aspect, 7.8, 13) * range;
    camera.fov = 69;
    camera.position.set(97.5 / 24 + Math.sin(turn) * d, 4.42, 890 / 24 + Math.cos(turn) * d);
    camera.lookAt(97.5 / 24, 3.91, 890 / 24);
  } else if (view === "Walk") {
    camera.fov = Number($("#fov").value);
    camera.position.y = eyeHeight();
    camera.rotation.order = "YXZ";
    camera.rotation.set(pitch, yaw, 0, "YXZ");
  } else {
    camera.fov = 32;
    const d = Math.max(104, 104 / camera.aspect) * zoom,
      target = new T.Vector3(24, 0.4, 23.3);
    camera.position.set(
      target.x + d * Math.cos(angle) * Math.sin(orbit),
      target.y + d * Math.sin(angle),
      target.z + d * Math.cos(angle) * Math.cos(orbit),
    );
    camera.lookAt(target);
    $("#compass b").style.transform = "rotate(" + orbit + "rad)";
  }
  camera.updateProjectionMatrix();
  updateMini();
  draw(w, h);
  frames++;
}
try {
  renderer = await setup(canvas, (v, msg) => {
    loader.querySelector("progress").value = v;
    loader.querySelector("p").textContent = msg;
  });
  ready = true;
  setQuality(chosenQuality, false);
  const [roomId, atmosphere] = location.hash.slice(1).split("/");
  const startRoom =
    roomId === "front"
      ? front
      : roomId === "sageVanity"
        ? rooms.find((r) => r.id === "sage")
        : roomId === "entry" || roomId === "gallery" || roomId === "dining"
          ? rooms.find((r) => r.id === "living")
          : rooms.find((r) => r.id === (roomId === "noir" ? "guest" : roomId));
  if (startRoom) {
    enter(startRoom);
    if (roomId === "sageVanity" && canStand(478, 453)) {
      camera.position.set(478 / 24, eyeHeight(), 453 / 24);
      trail = [[478, 453]];
      yaw = Math.atan2(478 - 549, 453 - 365);
      pitch = -0.201;
    }
    if (roomId === "noir" && canStand(966, 608)) {
      camera.position.set(966 / 24, eyeHeight(), 608 / 24);
      trail = [[966, 608]];
      yaw = Math.atan2(966 - 795, 608 - 707);
      pitch = 0.037;
    }
    if (roomId === "dining" && canStand(179, 725)) {
      camera.position.set(179 / 24, eyeHeight(), 725 / 24);
      trail = [[179, 725]];
      yaw = Math.atan2(179 - 312, 725 - 659);
      pitch = -0.085;
    }
    if (roomId === "gallery" && canStand(184, 711)) {
      camera.position.set(184 / 24, eyeHeight(), 711 / 24);
      trail = [[184, 711]];
      yaw = Math.atan2(184 - 30, 711 - 744);
      pitch = -0.244;
    }
    if (roomId === "entry" && canStand(118, 684)) {
      camera.position.set(118 / 24, eyeHeight(), 684 / 24);
      trail = [[118, 684]];
      yaw = Math.atan2(118 - 87, 684 - 890);
      pitch = -0.172;
    }
    setLight({ day: "Daylight", evening: "Golden hour", night: "Night" }[atmosphere] || "Daylight");
  } else setView("Dollhouse");
  requestAnimationFrame(frame);
} catch (e) {
  console.error(e);
  setView("Plan");
  $("#hint").textContent = "2D viewing mode · Select a space for its dimensions";
  all("[data-mode]")
    .filter((b) => b.dataset.mode !== "Plan")
    .forEach((b) => (b.disabled = true));
}
placePill(true);
if (document.fonts?.ready) document.fonts.ready.then(() => placePill(true));
loader.classList.add("done");
setTimeout(() => (loader.hidden = true), 340);
if (import.meta.env.DEV)
  window.residenceQA = {
    enter,
    setView,
    setLight,
    rooms,
    camera,
    inside,
    canStand,
    safePoint,
    openBig,
    closeBig,
    stats: () => ({
      frames,
      draws: renderer?.info.render.calls,
      triangles: renderer?.info.render.triangles,
      ready,
    }),
    nudge: (a, p) => {
      yaw += a;
      pitch += p;
      dirty = true;
    },
    lights: lightLevels,
    tick: (dt) => updateLights(dt),
    grab: () => {
      const w = stage.clientWidth,
        h = stage.clientHeight;
      draw(w, h);
      return renderer.domElement.toDataURL();
    },
    render: () => (dirty = true),
    setPose: (x, z, tx, tz, p = -0.1) => {
      camera.position.set(x / 24, eyeHeight(), z / 24);
      yaw = Math.atan2(x - tx, z - tz);
      pitch = p;
      dirty = true;
    },
  };
