// Coordinates follow the supplied raster, x right and z down; 24 image units per foot.
// Shared floor boundaries meet on wall centre lines. A labelled deck may span two rooms.
const rect = (left, top, right, bottom) => [
  [left, top],
  [right, top],
  [right, bottom],
  [left, bottom],
];

function space(id, name, dim, poly, view, target, outdoor = false) {
  return { id, name, dim, poly, view, target, outdoor };
}

export const rooms = [
  space(
    "living",
    "Living & dining",
    "18′ × 17′",
    [
      [22, 360],
      [283, 360],
      [283, 527],
      [446, 527],
      [446, 771],
      [22, 771],
    ],
    [190, 729],
    [140, 440],
  ),
  space(
    "foyer",
    "Entrance foyer",
    "5′ × 5′3″",
    rect(22, 771, 161, 890),
    [94, 830],
    [288, 612],
  ),
  space(
    "passage",
    "Passage",
    "Open circulation",
    rect(446, 527, 689, 627),
    [635, 577],
    [310, 581],
  ),
  space(
    "master",
    "Primary bedroom",
    "12′ × 14′",
    [
      [565, 189],
      [733, 189],
      [733, 144],
      [848, 144],
      [848, 272],
      [845, 272],
      [845, 527],
      [565, 527],
    ],
    [623, 479],
    [778, 336],
  ),
  space(
    "sage",
    "Sage bedroom",
    "11′ × 12′",
    [
      [283, 192],
      [392, 192],
      [392, 238],
      [565, 238],
      [565, 527],
      [283, 527],
    ],
    [500, 481],
    [351, 361],
  ),
  space(
    "guest",
    "Guest bedroom",
    "13′ × 11′",
    [
      [689, 527],
      [1110, 527],
      [1110, 670],
      [1155, 670],
      [1155, 797],
      [791, 797],
      [791, 627],
      [689, 627],
    ],
    [813, 583],
    [995, 722],
  ),
  space(
    "kitchen",
    "Kitchen",
    "8′ × 12′6″",
    rect(161, 771, 357, 1073),
    [264, 827],
    [222, 1011],
  ),
  space(
    "study",
    "Study",
    "8′ × 10′",
    [
      [592, 627],
      [791, 627],
      [791, 918],
      [705, 918],
      [705, 871],
      [592, 871],
    ],
    [634, 655],
    [770, 830],
  ),
  space(
    "masterBath",
    "Primary ensuite",
    "6′ × 10′",
    rect(845, 272, 998, 520),
    [908, 473],
    [883, 390],
  ),
  space(
    "commonBath",
    "Common bathroom",
    "6′ × 8′3″",
    [
      [446, 627],
      [592, 627],
      [592, 830],
      [436, 830],
      [436, 771],
      [446, 771],
    ],
    [491, 665],
    [546, 733],
  ),
  space(
    "powder",
    "Compact toilet",
    "6′5″ × 3′6″",
    rect(436, 830, 592, 919),
    [471, 899],
    [552, 872],
  ),
  space(
    "guestBath",
    "Guest bathroom",
    "8′3″ × 6′",
    rect(791, 797, 990, 944),
    [842, 845],
    [892, 903],
  ),
  space(
    "livingBal",
    "Living balcony",
    "8′10″ × 7′",
    rect(59, 192, 283, 360),
    [143, 316],
    [210, 217],
    true,
  ),
  space(
    "sageBal",
    "Sage bedroom balcony",
    "6′7″ × 8′",
    [
      [409, 47],
      [531, 47],
      [531, 189],
      [565, 189],
      [565, 238],
      [409, 238],
    ],
    [502, 194],
    [550, 85],
    true,
  ),
  space(
    "masterBal",
    "Primary bedroom balcony",
    "8′5″ × 6′",
    rect(531, 47, 733, 189),
    [617, 159],
    [693, 80],
    true,
  ),
  space(
    "guestBal",
    "Guest balcony",
    "6′ × 5′",
    rect(998, 402, 1156, 527),
    [1060, 474],
    [1131, 425],
    true,
  ),
  space(
    "utility1",
    "Kitchen utility balcony",
    "5′ × 6′10″",
    rect(357, 919, 473, 1077),
    [413, 996],
    [466, 950],
    true,
  ),
  space(
    "utility2",
    "Central utility balcony",
    "6′ × 5′",
    rect(473, 919, 592, 1034),
    [499, 969],
    [561, 996],
    true,
  ),
  space(
    "utility3",
    "Study utility balcony",
    "4′9″ × 5′",
    [
      [592, 871],
      [705, 871],
      [705, 998],
      [592, 998],
    ],
    [638, 932],
    [666, 976],
    true,
  ),
];

export const shafts = [
  [357, 771, 436, 919],
  [990, 797, 1056, 944],
];

// A run alternates its material and end coordinate. Door intervals stay open
// for walking, and continuous terraces have no railing at the label boundaries.
export const walls = [];
function run(axis, fixed, start, ...sections) {
  for (let i = 0; i < sections.length; i += 2) {
    const type = sections[i],
      end = sections[i + 1];
    walls.push(
      axis === "x"
        ? [start, fixed, end, fixed, type]
        : [fixed, start, fixed, end, type],
    );
    start = end;
  }
}
const h = (z, x, ...pieces) => run("x", z, x, ...pieces);
const v = (x, z, ...pieces) => run("z", x, z, ...pieces);

// West elevation, main entry and balcony
v(22, 360, "wall", 890);
h(890, 22, "wall", 51, "door", 144, "wall", 161);
h(360, 22, "wall", 75, "slider", 267, "wall", 283);
v(59, 192, "rail", 360);
h(192, 59, "rail", 283);
v(283, 192, "wall", 527);

// Sage bedroom, including its recessed fitted wardrobe
h(192, 283, "wall", 392);
v(392, 192, "wall", 238);
h(238, 392, "wall", 422, "slider", 552, "wall", 565);
h(527, 283, "wall", 474, "door", 552, "wall", 565);
v(565, 189, "wall", 527);

// Continuous stepped terrace at the top of the plan
v(409, 47, "rail", 238);
h(47, 409, "rail", 733);
v(733, 47, "rail", 144, "wall", 189);

// Primary suite, ensuite and their door openings
h(189, 565, "wall", 598, "slider", 729, "wall", 733);
h(144, 733, "wall", 848);
v(848, 144, "wall", 272);
v(845, 272, "wall", 449, "door", 517, "wall", 527);
h(527, 565, "wall", 581, "door", 656, "wall", 845);
h(272, 845, "wall", 854, "window", 891, "wall", 998);
v(998, 272, "wall", 357, "window", 402, "wall", 520);
h(520, 845, "wall", 998);
h(527, 845, "wall", 1045, "door", 1108, "wall", 1156);

// East bedroom, balcony and the ensuite around its service shaft
h(402, 998, "wall", 1028, "rail", 1156);
v(1156, 402, "rail", 527);
v(1110, 527, "wall", 544, "window", 665, "wall", 670);
h(670, 1110, "wall", 1155);
v(1155, 670, "wall", 797);
h(797, 791, "wall", 801, "door", 865, "wall", 1155);
v(791, 797, "wall", 944);
h(944, 791, "wall", 1056);
v(990, 797, "shaft", 888, "window", 923, "shaft", 944);
v(1056, 797, "shaft", 944);
v(689, 527, "wall", 537, "door", 615, "wall", 627);

// The passage communicates directly with the living room and foyer
h(627, 446, "wall", 449, "door", 511, "wall", 596, "door", 674, "wall", 791);
v(791, 627, "wall", 797);
v(592, 627, "wall", 919);
v(446, 627, "wall", 771);
v(436, 771, "wall", 781, "window", 824, "wall", 919);
h(830, 436, "wall", 592);
h(919, 436, "wall", 440, "door", 501, "wall", 546, "window", 577, "wall", 592);

// Kitchen has an open entry between the two short wall returns
h(771, 161, "wall", 209);
h(771, 305, "wall", 446);
v(161, 771, "wall", 1073);
h(1073, 161, "wall", 357);
v(357, 771, "shaft", 919, "door", 982, "window", 1017, "wall", 1073);
h(919, 357, "shaft", 436);

// Study glazing and outdoor service terraces
h(871, 592, "wall", 596, "door", 654, "window", 701, "wall", 705);
v(705, 871, "wall", 918);
h(918, 705, "wall", 791);
v(705, 918, "rail", 998);
h(998, 592, "rail", 705);
v(592, 998, "rail", 1034);
h(1034, 473, "rail", 592);
v(473, 1034, "rail", 1077);
h(1077, 357, "rail", 473);
v(357, 1073, "rail", 1077);
