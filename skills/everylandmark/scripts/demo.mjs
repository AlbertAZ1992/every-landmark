import { build } from "#compiler";
import { join } from "node:path";

const parts = [];
const colors = {
  ivory: "#FFF0CE",
  red: "#D64431",
  bronze: "#264753",
  glass: "#FFBF55",
  copper: "#54978E",
  stone: "#A49689",
  shade: "#3C6875",
};

function cylinder(slot, low, high, base, top = base) {
  parts.push({
    slot,
    sides: 32,
    sections: [
      [low, base, base],
      [high, top, top],
    ],
  });
}

function tower() {
  cylinder("stone", 0, 1.2, 12.4, 12);
  cylinder("bronze", 1.2, 1.7, 11.7);
  for (let i = 0; i < 5; i++) {
    const width = 11 - i;
    cylinder(i % 2 ? "red" : "ivory", 1.7 + i * 5, 6.7 + i * 5, width, width - 1);
    const x = width / 2 - 0.22;
    parts.push({
      slot: "shade",
      nearOnly: true,
      repeat: 4,
      turn: 90,
      sections: [
        [3.3 + i * 5, 0.38, 0.84, x, 0],
        [5 + i * 5, 0.38, 0.84, x - 0.17, 0],
      ],
    });
  }
  cylinder("bronze", 26.7, 28, 6, 9.8);
  cylinder("copper", 28, 28.5, 10.1);
  cylinder("bronze", 28.5, 29.5, 6);
  cylinder("glass", 29.5, 33, 5.4);
  cylinder("bronze", 33, 33.5, 7.5);
  cylinder("copper", 33.5, 35.5, 7.5, 1);
  cylinder("bronze", 35.5, 37, 0.4);
}

function lantern() {
  for (const [r, bottom, top, count] of [
    [4.75, 28.5, 30, 24],
    [2.7, 29.5, 33, 10],
  ]) {
    parts.push({
      slot: "bronze",
      repeat: count,
      turn: 360 / count,
      nearOnly: count === 24,
      beam: [[r, 0, bottom], [r, 0, top], 0.19],
    });
  }
  const angle = Math.PI / 12;
  parts.push({
    slot: "bronze",
    repeat: 24,
    turn: 15,
    nearOnly: true,
    beam: [[4.75, 0, 30], [4.75 * Math.cos(angle), 4.75 * Math.sin(angle), 30], 0.16],
  });
}

function cottage() {
  parts.push(
    {
      slot: "stone",
      sections: [
        [0, 9, 8, 8, 0],
        [1.2, 9, 8, 8, 0],
      ],
    },
    {
      slot: "ivory",
      sections: [
        [1.2, 8.5, 7.5, 8, 0],
        [6, 8.5, 7.5, 8, 0],
      ],
    },
    {
      slot: "copper",
      sections: [
        [6, 9.7, 8.4, 8, 0],
        [9, 8.5, 0.2, 8, 0],
      ],
    },
    {
      slot: "red",
      sections: [
        [1.2, 0.5, 1.8, 12.2, 0],
        [4.5, 0.5, 1.8, 12.2, 0],
      ],
    },
    {
      slot: "shade",
      repeat: 2,
      step: [3, 0, 0],
      nearOnly: true,
      sections: [
        [2.6, 1.3, 0.25, 7, -3.75],
        [4.5, 1.3, 0.25, 7, -3.75],
      ],
    },
    {
      slot: "red",
      sections: [
        [7, 1.2, 1.1, 10, 1.5],
        [10, 1.2, 1.1, 10, 1.5],
      ],
    },
  );
  for (let i = 0; i < 4; i++) {
    const x = 12.8 + 0.6 * i;
    parts.push({
      slot: "stone",
      sections: [
        [0, 0.6, 2.6, x, 0],
        [1.2 - 0.3 * i, 0.6, 2.6, x, 0],
      ],
    });
  }
}

tower();
lantern();
cottage();
const output = process.argv[2] ?? "demo";
const report = build(
  {
    name: "Tideglass Light",
    signature: "Two red bands, a copper lantern roof and a small keeper’s cottage.",
    height: 37,
    colors,
    parts,
    sources: ["Original fictional lighthouse designed for this offline modeling exercise."],
    estimates: ["All dimensions are invented. No geographic location is assigned."],
  },
  output,
);
console.log("Open", join(output, "front.png"), "to compare the two models.");
for (const [level, model] of Object.entries(report.models)) {
  console.log(level, model.triangles, "triangles,", model.bytes, "bytes");
}
