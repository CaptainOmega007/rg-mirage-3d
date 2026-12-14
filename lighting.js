// Plan positions use the supplied tracing in pixels. All heights and sizes are feet.
export function fixtures({ THREE, group, box, cyl, ell, beam, mat, light }) {
  const plaster = mat("#eeeae1");
  const alabaster = mat("#f7f3e9");
  const sage = mat("#a9bba7");
  const oak = mat("#b59873", "oak");
  const walnut = mat("#876954", "walnut");
  const bronze = mat("#86735e", "metal");
  const dark = mat("#433e35", "metal");
  const recess = mat("#64605a");
  const warm = mat("#ffe6ba", "glow");
  const pearl = mat("#fff3d7", "glow");
  const neutral = mat("#fff5df", "glow");

  // Calcite bands wrap around the carved pieces. The same texture also modulates
  // their transmitted glow, so the veins remain visible when the room gets dark.
  const size = 128,
    grains = new Uint8Array(size * size * 4);
  for (let row = 0; row < size; row++) {
    for (let col = 0; col < size; col++) {
      const a = (col * Math.PI * 2) / size,
        v = row / size;
      const field =
        19 * v + 1.5 * Math.sin(a + v * 7) + 0.42 * Math.sin(a * 3 - v * 12);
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
    const ring = piece(
      new THREE.TorusGeometry(radius, gauge, 8, 64),
      material,
      x,
      z,
      y,
    );
    ring.rotation.set(pitch, yaw, 0, "YXZ");
    return ring;
  }

  // Rich, luxurious statement lighting: polished brass with blown-glass globes.
  const gold = new THREE.MeshStandardMaterial({ color: 0xe0b765, metalness: 1, roughness: 0.2 });
  const goldDark = new THREE.MeshStandardMaterial({ color: 0xb98f43, metalness: 1, roughness: 0.3 });
  const orb = new THREE.MeshStandardMaterial({
    color: 0xfff3dc, emissive: 0xffcf8a, emissiveIntensity: 1.5, roughness: 0.12,
  });
  const orbSoft = new THREE.MeshStandardMaterial({
    color: 0xfff0d6, emissive: 0xffc27a, emissiveIntensity: 0.9, roughness: 0.2,
  });
  const orbGeo = new THREE.SphereGeometry(0.5, 14, 10);
  function globe(x, z, y, r, material = orb) {
    const m = piece(orbGeo, material, x, z, y);
    m.scale.setScalar(2 * r);
    return m;
  }
  // A line of brass stems with a glass globe on each, hung to different lengths.
  function drop(x, z, top, bottom, r, material = orb) {
    beam(x, z, top, x, z, bottom + r, 0.011, gold);
    cyl(x, z, bottom + r * 1.7, 0.032, 0.032, r * 0.38, gold);
    globe(x, z, bottom + r, r, material);
  }
  function ringChandelier(x, z, top, tiers) {
    cyl(x, z, top - 0.07, 0.3, 0.3, 0.07, goldDark);
    tiers.forEach(([y, radius, count, tube]) => {
      hoop(x, z, y, radius, tube, gold, Math.PI / 2);
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2 + y,
          px = x + Math.cos(a) * radius * 24,
          pz = z + Math.sin(a) * radius * 24;
        globe(px, pz, y + 0.04, 0.095, orb);
        if (i % 3 === 0)
          beam(x + Math.cos(a) * 0.5 * 24, z + Math.sin(a) * 0.5 * 24, top - 0.07, px, pz, y, 0.008, gold);
        // Slender glass tears hang beneath the lowest ring.
        if (y === tiers[tiers.length - 1][0]) {
          const tear = piece(orbGeo, orbSoft, px, pz, y - 0.34);
          tear.scale.set(0.08, 0.34, 0.08);
          beam(px, pz, y - 0.06, px, pz, y - 0.2, 0.005, gold);
        }
      }
    });
  }
  function luxuryPendants() {
    // Three lathe-turned alabaster bells, each with a spun metal cap.
    box(312,659,9.4,4.3,.095,.28,bronze,0,.04);
    for (const i of [-1,0,1]) {
      const x = 312+i*40, y = 5.76 + Math.abs(i)*.25;
      cable(x,659,y+.56,9.4);
      cyl(x,659,y+.39,.085,.085,.23,brushed);
      turned([[.008,0],[.46,0],[.56,.024],[.585,.064],[.58,.125],
        [.48,.224],[.29,.34],[.16,.379],[.01,.385]],calcite,x,659,y);
      cyl(x,659,y+.38,.101,.17,.069,brushed);
      cyl(x,659,y+.046,.59,.59,.022,brushed);
      ell(x,659,y,.68,.142,.68,pearl);
    }
    light(312,659,5.47,23,"#ffdfb6");
    // Primary bedroom: three-tier ring chandelier above the foot of the bed.
    ringChandelier(694, 356, 9.4, [[8.15, 1.95, 14, 0.028], [7.65, 1.38, 10, 0.026], [7.2, 0.82, 6, 0.024]]);
    light(694, 356, 7.0, 20, "#ffe2b6");
    // Guest bedroom: smaller two-tier ring.
    ringChandelier(937, 661, 9.4, [[8.2, 1.5, 12, 0.026], [7.6, 0.9, 7, 0.024]]);
    light(937, 661, 7.2, 16, "#ffe3bb");
    // Kitchen: three petite globes down the working aisle.
    [850, 915, 980].forEach((zz) => drop(255, zz, 9.42, 6.55, 0.2, orbSoft));
    // Foyer: a gilded lantern.
    cyl(100, 828, 9.4, 0.12, 0.12, 0.08, goldDark);
    beam(100, 828, 9.42, 100, 828, 7.6, 0.01, gold);
    globe(100, 828, 7.35, 0.3, orb);
    hoop(100, 828, 7.35, 0.33, 0.014, gold, Math.PI / 2);
    hoop(100, 828, 7.5, 0.28, 0.012, gold, Math.PI / 2);
    light(100, 828, 7.2, 12, "#ffe1b3");
  }

  function downlight(x, z, y = 9.48, functional = false) {
    cyl(x, z, y - 0.038, 0.18, 0.18, 0.04, bronze);
    cyl(x, z, y - 0.048, 0.135, 0.135, 0.02, functional ? neutral : pearl);
  }

  function cable(x, z, y, mountY = 9.47) {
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

  // The salon's oval plaster island follows the seating group. A mobile chandelier
  // stretches longitudinally beneath it; the dining suspension has its own axis.
  ell(146, 492, 9.48, 7.75, 0.19, 10.0, plaster);
  ell(146, 492, 9.405, 7.54, 0.07, 9.78, warm);
  ell(146, 492, 9.35, 7.46, 0.16, 9.7, alabaster);
  // Brass end ferrules alternate with hand-bent opal segments on each tilted hoop.
  function orbit(x, z, h, radius, pitch, yaw, sections) {
    const rotation = new THREE.Euler(pitch, yaw, 0, "YXZ");
    const point = (a) =>
      new THREE.Vector3(
        Math.cos(a) * radius,
        Math.sin(a) * radius,
        0,
      ).applyEuler(rotation);
    for (let n = 0; n < sections; n++) {
      const step = (Math.PI * 2) / sections,
        start = n * step,
        collar = 0.08;
      for (const [begin, length, tube, material] of [
        [start, step - collar, 0.074, pearl],
        [start + step - collar, collar, 0.081, brushed],
      ]) {
        const geo = new THREE.TorusGeometry(
          radius,
          tube,
          8,
          Math.ceil(length * 18),
          length,
        );
        geo.rotateZ(begin);
        const segment = piece(geo, material, x, z, h);
        segment.rotation.copy(rotation);
      }
    }
    for (const a of [0.6, 2.7, 4.8]) {
      const anchor = point(a);
      const px = x + 24 * anchor.x,
        pz = z + 24 * anchor.z;
      const sx = x + 12 * anchor.x,
        sz = z + 12 * anchor.z;
      beam(sx, sz, 9.26, px, pz, h + anchor.y, 0.012, dark);
      cyl(sx, sz, 9.23, 0.083, 0.083, 0.045, brushed);
    }
  }
  orbit(146, 494, 7.91, 1.64, 1.28, -0.28, 5);
  orbit(155, 489, 7.64, 1.09, 1.95, 0.53, 4);
  light(146, 492, 7.4, 24, "#ffeacb");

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

  // Master suite: layered plaster disc with a fine bronze-line reveal and a timber fan.
  cyl(694, 356, 9.36, 4.03, 4.03, 0.14, plaster);
  cyl(694, 356, 9.31, 3.88, 3.88, 0.06, warm);
  cyl(694, 356, 9.19, 3.82, 3.82, 0.13, alabaster);
  
  for (const z of [254, 422]) {
    cable(828, z, 6.51);
    cyl(828, z, 6.27, 0.095, 0.102, 0.24, brushed);
    turned(
      [
        [0, 0],
        [0.12, 0.025],
        [0.263, 0.14],
        [0.324, 0.3],
        [0.316, 0.46],
        [0.24, 0.6],
        [0.135, 0.71],
        [0.09, 0.79],
        [0.09, 0.82],
        [0, 0.82],
      ],
      calcite,
      828,
      z,
      5.46,
    );
    hoop(828, z, 5.79, 0.323, 0.013, brushed, Math.PI / 2);
    light(828, z, 5.25, 9, "#ffdeaf");
  }
  for (const [x, z] of [
    [620, 241],
    [617, 481],
    [784, 484],
  ])
    downlight(x, z);
  splitAC(748, 513, Math.PI);

  // Sage bedroom: one sculpted, layered POP. Concentric drum tiers step up to a
  // glowing slot, with a brass inlay ring and a ring of recessed spots around it.
  cyl(424, 382, 9.38, 3.95, 3.95, 0.12, plaster);
  cyl(424, 382, 9.33, 3.8, 3.8, 0.06, warm);
  cyl(424, 382, 9.2, 3.55, 3.55, 0.14, sage);
  hoop(424, 382, 9.37, 3.97, 0.02, gold, Math.PI / 2);
  hoop(424, 382, 9.2, 2.55, 0.018, gold, Math.PI / 2);
  cyl(424, 382, 9.14, 2.4, 2.4, 0.08, alabaster);
  cyl(424, 382, 9.1, 2.25, 2.25, 0.03, warm);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.2;
    downlight(424 + Math.cos(a) * 24 * 3.05, 382 + Math.sin(a) * 24 * 3.05, 9.18);
  }
  // A single slim brass ring floats over the foot of the bed.
  hoop(424, 382, 8.2, 1.15, 0.03, gold, Math.PI / 2);
  hoop(424, 382, 8.2, 1.15, 0.012, orb, Math.PI / 2);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    beam(424 + Math.cos(a) * 24 * 1.15, 382 + Math.sin(a) * 24 * 1.15, 9.2, 424 + Math.cos(a) * 24 * 1.15, 382 + Math.sin(a) * 24 * 1.15, 8.2, 0.008, gold);
  }
  light(424, 382, 7.8, 18, "#ffe3b8");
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
      if (rib % 2 === 0)
        hoop(306, z, bottom + t * height, r, 0.01, oak, Math.PI / 2);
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
    cable(x, 775, 6.42);
    cyl(x, 775, 6.16, 0.067, 0.067, 0.26, bronze);
    hoop(x, 775, 5.8, 0.38, 0.043, brushed, 0, 0.28);
    cyl(x, 775, 5.87, 0.048, 0.06, 0.29, brushed);
    ell(x, 775, 5.68, 0.43, 0.46, 0.43, pearl);
    light(x, 775, 5.24, 8, "#ffe6c5");
  }
  for (const [x, z] of [
    [850, 562],
    [1066, 560],
    [840, 737],
  ])
    downlight(x, z);
  splitAC(986, 538.6, 0);

  // Slim task lighting keeps the kitchen, study and sanitary rooms clear at eye level.
  box(255, 915, 9.38, 0.23, 0.12, 7.7, alabaster, 0, 0.04);
  box(255, 915, 9.365, 0.13, 0.03, 7.54, neutral);
  light(253, 923, 8.82, 21, "#fff1de");
  for (const [x, z] of [
    [324, 817],
    [206, 1022],
    [629, 666],
    [631, 808],
  ])
    downlight(x, z, 9.48, true);
  // Study: linear brass pendant over the desk.
  box(718, 836, 7.1, 0.16, 0.09, 4.2, brushed);
  box(718, 836, 7.04, 0.09, 0.022, 4.0, neutral);
  for (const dz of [-40, 40]) beam(718, 836 + dz, 9.42, 718, 836 + dz, 7.2, 0.01, dark);
  light(718, 836, 6.8, 24, "#ffe6c4");
  for (const [x, z] of [
    [490, 573],
    [655, 573],
    [773, 573],
  ])
    downlight(x, z);
  light(628, 574, 8.82, 16, "#ffe9ca");
  // Offset half-moon entry sconce beside the foyer artwork, grazing the stone disc.
  ell(28, 795, 5.61, 0.105, 0.94, 0.94, bronze);
  ell(30, 795, 5.61, 0.14, 0.84, 0.84, calcite);
  ell(32, 790, 5.48, 0.1, 0.67, 0.67, brushed);
  light(104, 808, 8.48, 13, "#ffe8c3");

  for (const [x, z, strength] of [
    [915, 390, 16],
    [514, 728, 14],
    [502, 870, 8],
    [894, 875, 15],
  ]) {
    downlight(x, z, 9.48, true);
    light(x, z, 8.7, strength, "#fff2df");
  }
  for (const [x, z] of [
    [946, 466],
    [479, 772],
    [827, 888],
  ])
    downlight(x, z, 9.48, true);
  // Weather-rated surface lanterns on the masonry beside the balcony openings.
  // The rear utility ledges use compact opal bulkhead lamps.
  for (const [x, wallZ, outward] of [
    [67, 355, -1],
    [414, 235, -1],
    [590, 185, -1],
    [1028, 522, -1],
    [406, 919, 1],
    [471, 920, 1],
    [634, 872, 1],
  ]) {
    const z = wallZ + outward * 2.6;
    box(x, z, 6.19, 0.34, 0.64, 0.15, dark, 0, 0.045);
    const diffuserZ = z + outward * 2;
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
      const steps = 32,
        rows = 5;
      const vertices = [],
        indices = [];
      for (let row = 0; row <= rows; row++) {
        const t = row / rows;
        for (let col = 0; col <= steps; col++) {
          const u = col / steps;
          const wave = Math.sin(u * 8 * Math.PI + 0.12 * t);
          const v = (u - 0.5) * width * (0.87 + 0.13 * t);
          const w = wave * depth + t * t * 0.04;
          vertices.push(
            side ? w : v,
            8.86 - 8.7 * t + 0.026 * t * wave,
            side ? v : w,
          );
          if (col < steps && row < rows) {
            const a = row * (steps + 1) + col,
              b = a + steps + 1;
            indices.push(a, b, a + 1, b, b + 1, a + 1);
          }
        }
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute(
        "position",
        new THREE.Float32BufferAttribute(vertices, 3),
      );
      const uv = [];
      for (let r = 0; r <= rows; r++)
        for (let c = 0; c <= steps; c++) uv.push(c / steps, 1 - r / rows);
      geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
      geo.setIndex(indices);
      geo.computeVertexNormals();
      const cloth = textile.clone();
      cloth.side = THREE.DoubleSide;
      for (const sign of [-1, 1]) {
        const [px, pz] = coordinate(
          sign * (span / 2 - width / 2 - inset),
          inset ? -0.08 : 0.03,
        );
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
