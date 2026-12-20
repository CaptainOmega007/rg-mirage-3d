// Plan positions use the supplied tracing in pixels. All heights and sizes are feet.
export function fixtures({ THREE, group, box, cyl, ell, beam, mat, light: register }) {
  const light = (x, z, y, intensity, color, direct) =>
    register(x, z, y, intensity, color, direct, true);
  const plaster = mat("#eeeae1");
  const alabaster = mat("#f7f3e9");
  const oak = mat("#b59873", "oak");
  const walnut = mat("#876954", "walnut");
  const bronze = mat("#86735e", "metal");
  const dark = mat("#433e35", "metal");
  const recess = mat("#64605a");
  const warm = mat("#ffe6ba", "glow").clone();
  const pearl = mat("#fff3d7", "glow").clone();
  const neutral = mat("#fff5df", "glow").clone();

  // Calcite bands wrap around the carved pieces. The same texture also modulates
  // their transmitted glow, so the veins remain visible when the room gets dark.
  const size = 512,
    grains = new Uint8Array(size * size * 4);
  for (let row = 0; row < size; row++) {
    for (let col = 0; col < size; col++) {
      const a = (col * Math.PI * 2) / size,
        v = row / size;
      const field = 19 * v + 1.5 * Math.sin(a + v * 7) + 0.42 * Math.sin(a * 3 - v * 12);
      const vein = (0.5 + 0.5 * Math.sin(field)) ** 13;
      const cloud = 0.5 + 0.5 * Math.sin(field * 1.8 + 0.7 * Math.cos(a * 2));
      const i = 4 * (row * size + col);
      grains.set(
        [
          249 - 35 * vein - 7 * cloud,
          240 - 43 * vein - 10 * cloud,
          216 - 46 * vein - 12 * cloud,
          255,
        ],
        i,
      );
    }
  }
  const calciteMap = new THREE.DataTexture(grains, size, size);
  calciteMap.colorSpace = THREE.SRGBColorSpace;
  calciteMap.wrapS = THREE.RepeatWrapping;
  calciteMap.magFilter = THREE.LinearFilter;
  calciteMap.minFilter = THREE.LinearMipmapLinearFilter;
  calciteMap.generateMipmaps = true;
  calciteMap.needsUpdate = true;
  const calcite = new THREE.MeshStandardMaterial({
    color: 0xfff7ed,
    map: calciteMap,
    roughness: 0.37,
    emissive: 0xffd5a6,
    emissiveMap: calciteMap,
    emissiveIntensity: 0.32,
  });
  const brushed = mat("#aa8351", "metal");

  function piece(geometry, material, x, z, y) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x / 24, y, z / 24);
    group.add(mesh);
    return mesh;
  }
  function turned(profile, material, x, z, y) {
    const points = profile.map(([r, h]) => new THREE.Vector2(r, h));
    return piece(new THREE.LatheGeometry(points, 40), material, x, z, y);
  }
  function hoop(x, z, y, radius, gauge, material, pitch = 0, yaw = 0) {
    const ring = piece(new THREE.TorusGeometry(radius, gauge, 8, 64), material, x, z, y);
    ring.rotation.set(pitch, yaw, 0, "YXZ");
    return ring;
  }

  // Turned brass collars and ribbed translucent shades share the calcite grain.
  function flute(x, z, y, r, h, count) {
    cyl(x, z, y, r, r, h, calcite);
    for (let i = 0; i < count; i++) {
      const a = (i * 2 * Math.PI) / count;
      cyl(
        x + 24 * r * Math.cos(a),
        z + 24 * r * Math.sin(a),
        y,
        (r * 2.3) / count,
        (r * 2.3) / count,
        h,
        calcite,
      );
    }
    for (const b of [y - 0.028, y + h - 0.012]) cyl(x, z, b, r * 1.115, r * 1.115, 0.041, brushed);
  }
  function luxuryPendants() {
    const bell = calcite.clone();
    bell.emissiveIntensity = 0.84;
    // Three lathe-turned alabaster bells, each with a spun metal cap.
    box(312, 659, 9.4, 4.3, 0.095, 0.28, bronze, 0, 0.04);
    for (const i of [-1, 0, 1]) {
      const x = 312 + i * 40,
        y = 5.76 + Math.abs(i) * 0.25;
      cable(x, 659, y + 0.56, 9.4);
      cyl(x, 659, y + 0.39, 0.085, 0.085, 0.23, brushed);
      turned(
        [
          [0.008, 0],
          [0.46, 0],
          [0.56, 0.024],
          [0.585, 0.064],
          [0.58, 0.125],
          [0.48, 0.224],
          [0.29, 0.34],
          [0.16, 0.379],
          [0.01, 0.385],
        ],
        bell,
        x,
        659,
        y,
      );
      cyl(x, 659, y + 0.38, 0.101, 0.17, 0.069, brushed);
      cyl(x, 659, y + 0.046, 0.59, 0.59, 0.022, brushed);
      ell(x, 659, y - 0.018, 1.036, 0.166, 1.036, pearl);
      light(x, 659, y - 0.24, i === 0 ? 8 : 6, "#ffdfb6", i === 0 ? "dining" : false);
    }
    // Primary: a tapered cascade of carved alabaster drops on a bronze canopy.
    cyl(694, 356, 9.095, 1.19, 1.15, 0.105, bronze);
    cyl(694, 356, 9.071, 1.11, 1.11, 0.025, brushed);
    for (let i = 0; i < 8; i++) {
      const a = (i * 2 * Math.PI) / 7,
        r = i === 7 ? 0 : 21.5;
      const x = 694 + r * Math.cos(a),
        z = 356 + r * Math.sin(a),
        y = 7.62 + 0.39 * Math.cos(a * 2 + 0.28);
      const base = i === 7 ? 6.97 : y;
      beam(x, z, 9.09, x, z, base + 0.79, 0.013, dark);
      cyl(x, z, base + 0.681, 0.08, 0.117, 0.134, brushed);
      turned(
        [
          [0, 0],
          [0.11, 0.019],
          [0.217, 0.115],
          [0.258, 0.25],
          [0.222, 0.418],
          [0.128, 0.61],
          [0.087, 0.7],
          [0, 0.7],
        ],
        calcite,
        x,
        z,
        base,
      );
      hoop(x, z, base + 0.247, 0.26, 0.011, brushed, Math.PI / 2);
    }
    light(694, 356, 6.87, 20, "#ffdfbf", "primary");
    // Guest: a shallow pleated drum suspended on three rigid stays.
    cyl(937, 661, 9.19, 0.38, 0.38, 0.135, brushed);
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI * 2) / 3;
      beam(
        937 + 7 * Math.cos(a),
        661 + 7 * Math.sin(a),
        9.21,
        937 + 33.6 * Math.cos(a),
        661 + 33.6 * Math.sin(a),
        8.462,
        0.019,
        bronze,
      );
    }
    const pleat = mat("#fff1d3", "linen").clone();
    pleat.emissive.set(0xffce90);
    pleat.emissiveIntensity = 0.41;
    const shade = new THREE.CylinderGeometry(1.4, 1.4, 0.61, 160, 1, true),
      pos = shade.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const k = (i % 161) % 2 ? 1.034 : 1;
      pos.setXYZ(i, pos.getX(i) * k, pos.getY(i), pos.getZ(i) * k);
    }
    shade.computeVertexNormals();
    piece(shade, pleat, 937, 661, 8.16);
    for (const y of [7.834, 8.441]) cyl(937, 661, y, 1.457, 1.457, 0.042, bronze);
    cyl(937, 661, 7.817, 1.369, 1.369, 0.027, calcite);
    cyl(937, 661, 7.771, 0.125, 0.091, 0.051, brushed);
    light(937, 661, 7.56, 17, "#ffe3bb", "guest");
    // Shallow stepped alabaster lantern leaves the door sightline clear.
    cyl(97, 828, 9.29, 0.44, 0.44, 0.207, bronze);
    cyl(97, 828, 8.66, 0.042, 0.042, 0.66, brushed);
    turned(
      [
        [0, 0],
        [0.41, 0],
        [0.624, 0.074],
        [0.726, 0.164],
        [0.721, 0.316],
        [0.61, 0.41],
        [0.342, 0.482],
        [0, 0.49],
      ],
      calcite,
      97,
      828,
      8.205,
    );
    cyl(97, 828, 8.417, 0.735, 0.735, 0.032, brushed);
    cyl(97, 828, 8.677, 0.141, 0.225, 0.118, bronze);
    ell(97, 828, 8.213, 0.78, 0.074, 0.78, pearl);
    light(97, 828, 7.74, 19, "#ffe1b3", "foyer");
  }

  function downlight(x, z, y = 9.5, functional = false, strength = 3) {
    light(x, z, y - 0.48, strength, functional ? "#fff2df" : "#ffe3bc");
    cyl(x, z, y - 0.038, 0.18, 0.18, 0.04, bronze);
    cyl(x, z, y - 0.048, 0.135, 0.135, 0.02, functional ? neutral : pearl);
  }

  function cable(x, z, y, mountY = 9.5) {
    cyl(x, z, mountY - 0.05, 0.14, 0.14, 0.05, bronze);
    beam(x, z, mountY, x, z, y, 0.012, dark);
  }

  function fan(x, z, y, radius, wood) {
    cyl(x, z, y + 0.24, 0.055, 0.055, 9.45 - y - 0.24, dark);
    ell(x, z, y + 0.18, 0.65, 0.39, 0.65, bronze);
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI * 2) / 3 + 0.19;
      const length = radius * 0.94;
      const offset = radius * 0.54 * 24;
      ell(
        x + Math.cos(a) * offset,
        z + Math.sin(a) * offset,
        y + 0.1,
        length,
        0.085,
        0.42,
        wood,
        -a + 0.12,
      );
    }
    cyl(x, z, y - 0.025, 0.26, 0.22, 0.14, dark);
  }

  function splitAC(x, z, yaw) {
    const faceX = Math.sin(yaw),
      faceZ = Math.cos(yaw);
    const forward = (feet) => [x + faceX * feet * 24, z + faceZ * feet * 24];
    box(x, z, 7.56, 3.05, 0.88, 0.63, alabaster, yaw, 0.12);
    box(...forward(0.321), 7.7, 2.72, 0.115, 0.035, recess, yaw, 0.015);
    box(...forward(0.343), 7.725, 2.65, 0.035, 0.06, alabaster, yaw);
  }

  // A single stem carries a branching bronze chandelier under the existing soffit.
  cyl(146, 492, 9.18, 0.39, 0.36, 0.32, bronze);
  cyl(146, 492, 7.97, 0.037, 0.037, 1.23, brushed);
  const opal = calcite.clone();
  opal.emissiveIntensity = 0.72;
  for (let i = 0; i < 8; i++) {
    const angle = (i * Math.PI) / 4 + 0.22;
    const reach = i % 2 ? 1.16 : 1.91;
    const x = 146 + 24 * reach * Math.cos(angle),
      z = 492 + 27 * reach * Math.sin(angle);
    const y = i % 2 ? 7.54 : 7.98;
    const joint = i % 2 ? 8.013 : 8.21;
    const mx = 146 + (x - 146) * 0.67,
      mz = 492 + (z - 492) * 0.67;
    beam(146, 492, joint, mx, mz, joint, 0.027, brushed);
    beam(mx, mz, joint, x, z, y + 0.12, 0.026, brushed);
    ell(mx, mz, joint, 0.085, 0.085, 0.085, bronze);
    cyl(x, z, y + 0.057, 0.073, 0.121, 0.12, brushed);
    const shade = ell(x, z, y - 0.093, 0.836, 0.414, 0.658, opal);
    shade.rotation.y = -angle;
  }
  cyl(146, 492, 7.85, 0.111, 0.073, 0.37, bronze);
  ell(146, 492, 7.69, 0.622, 0.422, 0.622, opal);
  light(146, 492, 7.4, 24, "#ffeacb", "salon");
  luxuryPendants();

  splitAC(33, 493, Math.PI / 2); // opposite the TV wall, above the sofa
  for (const [x, z] of [
    [47, 415],
    [251, 410],
    [49, 606],
    [244, 596],
    [410, 690],
    [86, 807],
  ])
    downlight(x, z);

  // Primary suite ceiling medallion.
  cyl(694, 356, 9.36, 4.03, 4.03, 0.14, plaster);
  cyl(694, 356, 9.31, 3.88, 3.88, 0.06, warm);
  cyl(694, 356, 9.19, 3.82, 3.82, 0.13, alabaster);

  for (const z of [254, 422]) {
    cable(822, z, 6.12, 9.5);
    cyl(822, z, 5.91, 0.082, 0.082, 0.225, bronze);
    flute(822, z, 4.58, 0.212, 1.345, 20);
    light(822, z, 4.47, 9, "#ffdeaf");
  }
  for (const [x, z] of [
    [620, 241],
    [617, 481],
    [784, 484],
  ])
    downlight(x, z);
  splitAC(748, 513, Math.PI);

  // Flattened silk lantern with a bentwood spine and fine bamboo ribs.
  cable(424, 382, 8.325);
  cyl(424, 382, 8.223, 0.119, 0.177, 0.142, oak);
  const shadeProfile = [
    [0, 0],
    [0.338, 0],
  ];
  for (let i = 1; i < 33; i++) {
    const t = i / 33,
      r = 0.35 + 0.963 * Math.sin(Math.PI * t) ** 0.67;
    shadeProfile.push([r, t * 0.968]);
    if (i % 2 === 0) hoop(424, 382, 7.276 + t * 0.968, r + 0.002, 0.009, oak, Math.PI / 2);
  }
  shadeProfile.push([0.343, 0.968], [0, 0.968]);
  turned(shadeProfile, calcite, 424, 382, 7.276);
  cyl(424, 382, 7.249, 0.355, 0.351, 0.036, brushed);
  light(424, 382, 7.8, 18, "#ffe3b8", "sage");
  for (const z of [303, 463]) {
    cable(306, z, 6.36);
    cyl(306, z, 6.22, 0.078, 0.094, 0.14, oak);
    const height = 0.78,
      bottom = 5.45;
    const paper = [
      [0, 0],
      [0.13, 0],
    ];
    // Fine horizontal bamboo ribs follow the swell of the paper lantern.
    for (let rib = 1; rib < 12; rib++) {
      const t = rib / 12,
        r = 0.13 + 0.32 * Math.sin(Math.PI * t) ** 0.72;
      paper.push([r + 0.009, t * height - 0.005], [r, t * height + 0.005]);
      if (rib % 2 === 0) hoop(306, z, bottom + t * height, r, 0.01, oak, Math.PI / 2);
    }
    paper.push([0.13, height], [0, height]);
    turned(paper, pearl, 306, z, bottom);
    light(306, z, 5.29, 8, "#ffe4c1");
  }
  for (const [x, z] of [
    [327, 259],
    [509, 482],
  ])
    downlight(x, z);
  splitAC(410, 512, Math.PI);

  // Taupe bedroom: two unequal parallel rafts with a narrow illuminated joint.
  box(933, 671, 9.3, 6.12, 0.2, 6.97, plaster, 0, 0.09);
  box(1027, 685, 9.27, 1.45, 0.23, 5.8, walnut, 0, 0.09);
  box(1008, 685, 9.35, 0.09, 0.025, 5.48, warm);

  for (const x of [901, 1061]) {
    cable(x, 772, 5.69, 9.5);
    cyl(x, 772, 5.462, 0.078, 0.078, 0.238, brushed);
    turned(
      [
        [0, 0],
        [0.45, 0],
        [0.469, 0.039],
        [0.392, 0.156],
        [0.184, 0.41],
        [0.11, 0.461],
        [0, 0.461],
      ],
      bronze,
      x,
      772,
      5.01,
    );
    hoop(x, 772, 5.027, 0.465, 0.018, brushed, Math.PI / 2);
    ell(x, 772, 4.994, 0.631, 0.51, 0.631, calcite);
    light(x, 772, 4.61, 8, "#ffe6c5");
  }
  for (const [x, z] of [
    [850, 562],
    [1066, 560],
    [840, 737],
  ])
    downlight(x, z);
  splitAC(986, 538.6, 0);

  // Slim task lighting keeps the kitchen, study and sanitary rooms clear at eye level.
  box(255, 915, 9.38, 0.23, 0.12, 7.7, bronze, 0, 0.04);
  box(255, 915, 9.365, 0.13, 0.03, 7.54, neutral);
  light(253, 923, 8.82, 21, "#fff1de", "kitchen");
  for (const [x, z] of [
    [324, 817],
    [206, 1022],
    [629, 666],
    [631, 808],
  ])
    downlight(x, z, 9.5, true);
  // Study: linear brass pendant over the desk.
  box(751, 836, 7.1, 0.16, 0.09, 4.2, brushed);
  box(751, 836, 7.08, 0.09, 0.022, 4.0, neutral);
  for (const dz of [-40, 40]) beam(751, 836 + dz, 9.5, 751, 836 + dz, 7.18, 0.01, dark);
  light(751, 836, 6.8, 24, "#ffe6c4", "study");
  for (const x of [490, 655]) downlight(x, 573, 9.5, false, 10);
  downlight(773, 573);
  // Offset half-moon entry sconce beside the foyer artwork, grazing the stone disc.
  ell(28, 795, 5.61, 0.105, 0.94, 0.94, bronze);
  ell(30, 795, 5.61, 0.14, 0.84, 0.84, calcite);
  ell(32, 790, 5.48, 0.1, 0.67, 0.67, brushed);
  light(36, 795, 5.55, 4, "#ffe8c3");

  for (const [x, z, strength] of [
    [915, 390, 16],
    [514, 728, 14],
    [502, 870, 8],
    [894, 875, 15],
  ]) {
    downlight(x, z, 9.5, true, strength);
  }
  for (const [x, z] of [
    [946, 466],
    [479, 772],
    [827, 888],
  ])
    downlight(x, z, 9.5, true);
  // Study utility has glazing on the north edge. Mount on the solid east return.
  box(699.7, 895, 6.19, 0.15, 0.64, 0.34, dark, 0, 0.04);
  box(697.3, 895, 6.28, 0.085, 0.43, 0.22, warm, 0, 0.035);
  light(693, 895, 6.4, 6, "#ffdfb5");
  // Weather-rated surface lanterns on the masonry beside the balcony openings.
  // The rear utility ledges use compact opal bulkhead lamps.
  for (const [x, wallZ, outward] of [
    [67, 360, -1],
    [414, 238, -1],
    [590, 189, -1],
    [1028, 527, -1],
    [406, 919, 1],
    [522, 919, 1],
  ]) {
    const z = wallZ + outward * 5.35;
    box(x, z, 6.19, 0.34, 0.64, 0.15, dark, 0, 0.045);
    const diffuserZ = z + outward * 2.6;
    box(x, diffuserZ, 6.28, 0.22, 0.43, 0.085, warm, 0, 0.035);
    light(x, diffuserZ + outward * 4, 6.4, 6, "#ffdfb5");
  }
}

export function curtains({ THREE, group, mat, beam }) {
  const linen = mat("#dbd1be", "linen");
  const rail = mat("#8c7b63", "metal");
  const gauze = mat("#eee9de", "linen");

  // A continuous, double-sided pleated sheet. The hem widens gently below the rail.
  // Geometry is shared by left/right panels of each opening.
  function drape(x, z, span, alongZ = false) {
    const side = alongZ ? 1 : 0;
    const coordinate = (distance, offset) => [
      x / 24 + (side ? offset : distance),
      z / 24 + (side ? distance : offset),
    ];
    const [x1, z1] = coordinate(-span / 2, 0);
    const [x2, z2] = coordinate(span / 2, 0);
    beam(x1 * 24, z1 * 24, 8.91, x2 * 24, z2 * 24, 8.91, 0.033, rail);
    const panelWidth = Math.min(span * 0.14, 0.96);
    for (const [width, depth, textile, inset] of [
      [panelWidth, 0.082, linen, 0],
      [panelWidth * 0.64, 0.045, gauze, panelWidth * 0.8],
    ]) {
      const steps = 40,
        rows = 10;
      const vertices = [],
        indices = [];
      for (let row = 0; row <= rows; row++) {
        const t = row / rows;
        for (let col = 0; col <= steps; col++) {
          const u = col / steps;
          const wave = Math.sin(u * 8 * Math.PI + 0.26 * t + 0.095 * Math.sin(9 * t + u * 4));
          const v = (u - 0.5) * width * (0.87 + 0.13 * t);
          const w = wave * depth + t * t * 0.04;
          vertices.push(side ? w : v, 8.86 - 8.7 * t + 0.026 * t * wave, side ? v : w);
          if (col < steps && row < rows) {
            const a = row * (steps + 1) + col,
              b = a + steps + 1;
            indices.push(a, b, a + 1, b, b + 1, a + 1);
          }
        }
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
      const uv = [];
      for (let r = 0; r <= rows; r++)
        for (let c = 0; c <= steps; c++) uv.push(c / steps, 1 - r / rows);
      geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
      geo.setIndex(indices);
      geo.computeVertexNormals();
      const cloth = textile.clone();
      cloth.side = THREE.DoubleSide;
      if (inset) {
        cloth.transparent = true;
        cloth.opacity = 0.52;
        cloth.depthWrite = false;
        cloth.forceSinglePass = true;
      }
      for (const key of ["map", "normalMap"])
        if (cloth[key]) {
          cloth[key] = cloth[key].clone();
          cloth[key].repeat.set(width * 0.68, 4.5);
          cloth[key].needsUpdate = true;
        }
      for (const sign of [-1, 1]) {
        const [px, pz] = coordinate(sign * (span / 2 - width / 2 - inset), inset ? -0.08 : 0.03);
        const mesh = new THREE.Mesh(geo, cloth);
        mesh.position.set(px, 0, pz);
        mesh.receiveShadow = true;
        group.add(mesh);
      }
    }
  }
  drape(170, 369, 7.67);
  drape(486, 245, 5.33);
  drape(668, 199, 5.65);
  drape(1098, 603, 4.55, true);
}
