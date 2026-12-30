import { build } from "#compiler";
import { join } from "node:path";

const parts = [];
const iron = { repeat: 4, turn: 90 };
function girder(a, b, width, nearOnly = false, slot = "iron") {
  parts.push({ ...iron, slot, beam: [a, b, width], nearOnly });
}

function deck(low, high, size, slot, opening = 0) {
  if (opening) {
    const strip = (size - opening) / 2;
    const span = size - strip;
    const sections = [low, high].map((z) => [z, span, strip, strip / 2, span / 2]);
    parts.push({ slot, ...iron, sections });
    return;
  }
  parts.push({
    slot,
    sections: [
      [low, size, size],
      [high, size, size],
    ],
  });
}

// Each row gives elevation, distance of a leg's center from each axis and leg width.
/** @type {[number, number, number][]} */
const stations = [
  [0, 53.5, 18],
  [7, 50, 17],
  [28, 41, 14],
  [54, 30, 11],
  [61, 28, 10],
  [85, 21, 8],
  [113, 15, 7],
  [121, 14, 6],
  [145, 10.8, 4.4],
  [177, 8.2, 3.3],
  [213, 6.4, 2.7],
  [246, 5.4, 2.3],
  [276, 4.7, 2.2],
];

function foot() {
  const sections = stations.slice(0, 8).map(([z, d, w]) => [z, w, w, d, d]);
  // The open center of each pier is framed by four rails.
  for (const x of [-1, 1]) {
    for (const y of [-1, 1]) {
      const rail = sections.map(([z, w, , d]) => {
        const b = 0.22 * w,
          edge = (w - b) / 2;
        return [z, b, b, d + x * edge, d + y * edge];
      });
      parts.push({ slot: "iron", ...iron, sections: rail });
    }
  }
  parts.push({
    slot: "stone",
    ...iron,
    sections: [
      [0, 18, 18, 53.5, 53.5],
      [5, 17, 17, 51, 51],
    ],
  });
}

function legBracing([z, d, w], [top, center, breadth]) {
  const outer = d + w * 0.43,
    next = center + breadth * 0.43;
  const inner = d - w * 0.43,
    end = center - breadth * 0.43;
  for (const [a, b] of [
    [inner, next],
    [outer, end],
  ]) {
    girder([a, outer, z], [b, next, top], w / 10, false, "bronze");
    girder([outer, a, z], [next, b, top], w / 10, false, "bronze");
    girder([a, inner, z], [b, end, top], w / 14, true);
    girder([inner, a, z], [end, b, top], w / 14, true);
  }
  girder([inner, outer, z], [outer, outer, z], w / 8);
  girder([outer, inner, z], [outer, outer, z], w / 8);
}

function arches() {
  const point = (i) => {
    const t = (Math.PI * i) / 18;
    const z = 8 + 38 * Math.sin(t);
    return [42 * Math.cos(t), 59 - 0.443 * z, z];
  };
  for (let i = 0; i < 18; i++) {
    const a = point(i),
      b = point(i + 1);
    girder(a, b, 2.4, false, "bronze");
    if (i > 2 && i < 16) girder(a, [a[0], 34, 55], 0.85, true);
  }
}

function shaft() {
  const sections = stations.slice(7).map(([z, d, w]) => [z, w, w, d, d]);
  parts.push({ slot: "iron", ...iron, sections });
  for (let i = 7; i < stations.length - 1; i++) {
    const [z, d] = stations[i],
      [top, end] = stations[i + 1];
    const count = Math.ceil((top - z) / (1.7 * d));
    for (let j = 0; j < count; j++) {
      const a = d + ((end - d) * j) / count,
        b = d + ((end - d) * (j + 1)) / count;
      const low = z + ((top - z) * j) / count,
        high = z + ((top - z) * (j + 1)) / count;
      girder([-a, a, low], [a, a, low], 0.98, true);
      girder([-a, a, low], [b, b, high], 1.25, false, "bronze");
      girder([a, a, low], [-b, b, high], 1, true, "bronze");
    }
  }
}

function platforms() {
  for (const [z, width, opening] of [
    [57, 73, 30],
    [115, 41, 10],
    [276, 18, 0],
  ]) {
    deck(z - 3, z, width, "iron", opening);
    deck(z, z + 3, width - 3, "glass", opening);
    deck(z + 3, z + 4, width, "bronze", opening);
    for (let x = 2 - width / 2; x < width / 2; x += 3) {
      girder([x, width / 2 - 1, z], [x, width / 2 - 1, z + 3], 0.6, true, "trim");
    }
  }
  deck(280, 283, 12, "iron");
  parts.push({
    slot: "bronze",
    sides: 12,
    sections: [
      [283, 12, 12],
      [288, 8, 8],
      [294, 7, 7],
      [300, 3, 3],
    ],
  });
  for (const z of [289, 294, 298]) deck(z, z + 0.9, 10, "trim");
  for (const [lo, hi, size] of [
    [300, 311, 2.6],
    [311, 322, 1.8],
    [322, 330, 1],
  ]) {
    deck(lo, hi, size, "iron");
  }
}

foot();
for (let i = 1; i < 7; i++) legBracing(stations[i], stations[i + 1]);
arches();
shaft();
platforms();

const output = process.argv[2] ?? "demo";
const report = build(
  {
    name: "Eiffel Tower",
    signature: "Four splayed lattice piers, curved open arches and a tapered iron spine.",
    height: 330,
    sources: ["https://www.toureiffel.paris/fr/le-monument/chiffres-cle"],
    estimates: [
      "Height, base width and three platform elevations follow the published dimensions.",
      "All other profiles, bracing, colors and antenna details are stylized estimates.",
    ],
    colors: {
      iron: "#755245",
      bronze: "#BC7245",
      trim: "#FECB79",
      glass: "#324954",
      stone: "#D1B595",
    },
    parts,
  },
  output,
);
console.log("Open", join(output, "front.png"), "to compare the two models.");
for (const [level, model] of Object.entries(report.models)) {
  console.log(level, model.triangles, "triangles,", model.bytes, "bytes");
}
