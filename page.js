// What gets drawn, in order. One line is one job. The first value is the cursor (0 to 5) that does it.
// box, oval, poly, text, pen and copy are the only kinds of job. Sizes are for a page 1200 wide.
"use strict";
const INK = "#1d1b3a", PAPER = "#fdf8ee", CORAL = "#ff6a4d", TEAL = "#12a397", SUN = "#ffc23d", MIST = "#e6e3f6", GREY = "#5d5a78";
const PAGE = { w: 1200, h: 2330 };
const box = (who, x, y, w, h, fill, r = 0, more) => ({ kind: "box", who, x, y, w, h, fill, r, ...more });
const oval = (who, x, y, w, h, fill, more) => ({ kind: "oval", who, x, y, w, h, fill, ...more });
const poly = (who, points, fill, more) => { const xs = points.map(p => p[0]), ys = points.map(p => p[1]), x = Math.min(...xs), y = Math.min(...ys); return { kind: "poly", who, points, x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y, fill, ...more }; };
const text = (who, x, y, words, size, fill = INK, more) => ({ kind: "text", who, x, y, words, size, fill, weight: 450, ...more });
const pen = (who, points, line, width = 4, more) => ({ kind: "pen", who, points, line, width, ...more });
const copy = (who, of, x, y) => ({ kind: "copy", who, of, x, y });
const big = { weight: 820, narrow: true, lead: .95 }, bold = { weight: 700 };
// A smooth curve through points, as many short lines.
const curve = p => { const out = []; for (let i = 0; i < p.length - 1; i++) { const a = p[i - 1] || p[i], b = p[i], c = p[i + 1], d = p[i + 2] || c; for (let s = 0; s < 14; s++) { const t = s / 14; out.push([0, 1].map(k => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3))); } } out.push(p.at(-1)); return out; };
const ROOM = { x: 650, y: 130, w: 470, h: 560 }, LAMP = { x: 880, y: 330 }, SWITCH = { x: 80, y: 560, w: 268, h: 68 };

const PARTS = [
  [ // sheet and top bar
    box(0, 0, 0, 1200, PAGE.h, PAPER, 0, { far: true }),
    oval(1, 80, 32, 34, 34, CORAL), text(2, 126, 30, "Nook", 30, INK, bold),
    text(3, 640, 36, "How it works", 18), text(4, 790, 36, "Evenings", 18), text(5, 910, 36, "Rooms", 18),
    box(1, 1000, 26, 120, 46, INK, 23), text(2, 1026, 37, "Get one", 18, "#fff", bold),
  ],
  [ // first screen
    box(0, ROOM.x, ROOM.y, ROOM.w, ROOM.h, "#4a4782", 26, { lit: "#ffd9a0" }),
    text(1, 80, 152, "The room\nnotices\nyou", 106, INK, big),
    box(4, 700, 190, 130, 170, "#14122e", 8, { lit: "#2a3570" }), pen(5, [[765, 190], [765, 360]], "#7d79b8", 5), pen(5, [[700, 275], [830, 275]], "#7d79b8", 5),
    pen(3, [[LAMP.x, 130], [LAMP.x, 262]], INK, 5),
    poly(3, [[840, 262], [920, 262], [962, LAMP.y], [798, LAMP.y]], CORAL),
    box(0, 650, 600, 470, 90, "#35326b", 0, { lit: "#c9824f", base: 26 }),
    box(4, 770, 510, 230, 18, "#8d5a43", 6, { lit: "#a5623f" }), pen(5, [[795, 528], [785, 640]], "#8d5a43", 10), pen(5, [[975, 528], [985, 640]], "#8d5a43", 10),
    box(0, 905, 462, 54, 48, TEAL, 8), pen(3, curve([[932, 462], [922, 425], [895, 405]]), "#3fbf8f", 9), pen(3, curve([[932, 462], [938, 415], [968, 392]]), "#3fbf8f", 9), pen(3, [[932, 462], [932, 398]], "#3fbf8f", 9),
    oval(4, 1044, 186, 40, 40, SUN), pen(5, curve([[1034, 246], [1064, 258], [1094, 246]]), SUN, 5), pen(5, curve([[1022, 266], [1064, 282], [1106, 266]]), SUN, 5),
    text(2, 80, 482, "Nook sees you walk in and\nturns on the lights and the fan.", 24, GREY, { lead: 1.4 }),
    box(1, SWITCH.x, SWITCH.y, SWITCH.w, SWITCH.h, CORAL, 34, { press: true }), text(2, 114, 579, "Turn on the lights", 23, INK, bold),
  ],
  [ // three parts
    box(0, 0, 770, 1200, 560, INK),
    text(1, 80, 830, "Three parts, no app", 76, "#fff", big),
    box(4, 80, 950, 330, 310, "#2d2a58", 22, { name: "card" }), copy(5, "card", 435, 950), copy(3, "card", 790, 950),
    pen(0, curve([[116, 1030], [142, 990], [168, 1030], [194, 990], [220, 1030]]), SUN, 8),
    text(1, 116, 1080, "Movement", 30, "#fff", bold), text(2, 116, 1130, "A small sensor sees that\nsomeone is there.", 20, "#cfcdea", { lead: 1.45 }),
    oval(4, 471, 988, 46, 46, SUN), pen(4, [[494, 970], [494, 976]], SUN, 6), pen(4, [[535, 1011], [541, 1011]], SUN, 6), pen(4, [[447, 1011], [453, 1011]], SUN, 6), pen(4, [[494, 1046], [494, 1052]], SUN, 6),
    text(5, 471, 1080, "Light", 30, "#fff", bold), text(5, 471, 1130, "Another one checks if\nit’s dark enough.", 20, "#cfcdea", { lead: 1.45 }),
    box(3, 826, 988, 62, 46, SUN, 8), pen(3, [[838, 988], [838, 976]], SUN, 6), pen(3, [[857, 988], [857, 976]], SUN, 6), pen(3, [[876, 988], [876, 976]], SUN, 6),
    text(0, 826, 1080, "ESP32", 30, "#fff", bold), text(0, 826, 1130, "A chip the size of a stamp\nmakes the choice.", 20, "#cfcdea", { lead: 1.45 }),
  ],
  [ // an evening
    text(2, 80, 1400, "An evening\nwith Nook", 92, INK, big),
    text(3, 80, 1600, "Lights follow you, and go off\nwhen the room is empty.", 24, GREY, { lead: 1.4 }),
    box(0, 560, 1400, 560, 400, MIST, 26),
    pen(4, [[610, 1730], [1070, 1730]], INK, 4), pen(5, [[610, 1650], [1070, 1650]], "#c5c0e6", 2), pen(4, [[610, 1570], [1070, 1570]], "#c5c0e6", 2), pen(5, [[610, 1490], [1070, 1490]], "#c5c0e6", 2),
    pen(1, curve([[610, 1724], [680, 1716], [730, 1600], [790, 1500], [870, 1486], [930, 1520], [960, 1690], [1000, 1722], [1070, 1726]]), CORAL, 9),
    oval(0, 777, 1490, 26, 26, INK), text(2, 700, 1440, "You come home", 19, INK, bold), oval(3, 948, 1682, 26, 26, INK), text(5, 968, 1640, "You leave", 19, INK, bold),
    text(4, 604, 1748, "6 pm", 18, GREY), text(3, 818, 1748, "9 pm", 18, GREY), text(5, 1020, 1748, "12 am", 18, GREY),
  ],
  [ // last band
    box(0, 0, 1880, 1200, 450, SUN),
    text(1, 80, 1950, "Walk in.\nIt’s ready.", 130, INK, big),
    box(4, 800, 2010, 270, 76, INK, 38), text(2, 853, 2031, "Get your Nook", 24, "#fff", bold),
    pen(5, curve([[620, 2150], [690, 2190], [760, 2170], [830, 2110]]), INK, 6), pen(5, [[800, 2112], [832, 2108], [836, 2140]], INK, 6),
    pen(0, [[80, 2250], [1120, 2250]], INK, 2), text(3, 80, 2270, "Nook is a made-up product", 18), text(2, 940, 2270, "Drawn by six hands", 18),
  ],
];
