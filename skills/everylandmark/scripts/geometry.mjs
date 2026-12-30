import assert from "node:assert/strict";

const radians = (degrees) => (degrees * Math.PI) / 180;
const delta = (p, q) => p.map((v, i) => v - q[i]);
const cross = (u, v) =>
  [0, 1, 2].map((i) => {
    const j = (i + 1) % 3,
      k = (i + 2) % 3;
    return u[j] * v[k] - u[k] * v[j];
  });
const normalize = (v) => {
  const length = Math.hypot(...v);
  assert(length > 1e-8, "Collapsed edge or triangle");
  return v.map((x) => x / length);
};
const dimension = (n) => Number.isFinite(n) && n > 0 && n <= 10000;

function tuple(row, min, max = min) {
  assert(Array.isArray(row) && row.length >= min && row.length <= max, "Wrong vector length");
  assert(row.every(Number.isFinite), "Expected finite coordinates");
  return row;
}

function fields(obj, names) {
  for (const key of Object.keys(obj)) assert(names.includes(key), "Unknown field " + key);
}

function section(row, sides) {
  const [z, w, d, e = 0, n = 0, angle = 0] = tuple(row, 3, 6);
  assert(dimension(w) && dimension(d), "Sections require positive width and depth");
  const a = radians(angle);
  const plan =
    sides === 4
      ? [
          [1, 1],
          [-1, 1],
          [-1, -1],
          [1, -1],
        ]
      : Array.from({ length: sides }, (_, i) => {
          const t = (2 * Math.PI * i) / sides;
          return [Math.cos(t), Math.sin(t)];
        });
  return plan.map(([x, y]) => [
    e + (w * x * Math.cos(a) - d * y * Math.sin(a)) / 2,
    n + (w * x * Math.sin(a) + d * y * Math.cos(a)) / 2,
    z,
  ]);
}

function post(part) {
  assert(part.beam.length === 3, "Use [from,to,width] for a beam");
  const [start, end, width] = part.beam;
  assert(dimension(width), "Invalid beam width");
  const axis = normalize(delta(tuple(end, 3), tuple(start, 3)));
  const helper = Math.abs(axis[0]) < 0.85 ? [1, 0, 0] : [0, 1, 0];
  const u = normalize(cross(helper, axis)),
    v = cross(axis, u);
  return [start, end].map((origin) =>
    [
      [1, 1],
      [-1, 1],
      [-1, -1],
      [1, -1],
    ].map(([a, b]) => origin.map((x, i) => x + (width * (a * u[i] + b * v[i])) / 2)),
  );
}

function loft(part, far) {
  if (part.beam !== undefined) {
    assert(part.sections === undefined && part.sides === undefined, "Ambiguous beam");
    return post(part);
  }
  return levels(part, far);
}
function simplify(n) {
  return n >= 12 ? Math.ceil(n / 8) * 4 : n;
}
function levels(part, far) {
  const sides = part.sides ?? 4;
  assert(Number.isInteger(sides) && sides >= 4 && sides <= 96, "Invalid side count");
  const count = far ? simplify(sides) : sides;
  const rows = part.sections;
  assert(Array.isArray(rows) && rows.length >= 2 && rows.length <= 128, "Require 2–128 rings");
  const rings = rows.map((row) => section(row, count));
  for (let i = 1; i < rows.length; i++) assert(rows[i][0] > rows[i - 1][0], "Sections must rise");
  return rings;
}

function transform(part, i) {
  const [dx, dy, dz] = tuple(part.step ?? [0, 0, 0], 3);
  assert(Number.isFinite(part.turn ?? 0), "Invalid turn");
  const a = radians((part.turn ?? 0) * i);
  return ([x, y, z]) => [
    Math.fround(Math.cos(a) * x - Math.sin(a) * y + i * dx),
    Math.fround(z + i * dz),
    Math.fround(-Math.sin(a) * x - Math.cos(a) * y - i * dy),
  ];
}

function emitSolid(rings, emit) {
  const base = rings[0],
    roof = rings.at(-1);
  for (let i = 2; i < base.length; i++) {
    emit(base[0], base[i], base[i - 1]);
    emit(roof[0], roof[i - 1], roof[i]);
  }
  for (let r = 1; r < rings.length; r++) {
    const lo = rings[r - 1],
      hi = rings[r];
    for (let i = 0; i < lo.length; i++) {
      const next = (i + 1) % lo.length;
      emit(lo[i], lo[next], hi[next]);
      emit(hi[next], hi[i], lo[i]);
    }
  }
}

function sample(list, step) {
  return step > 1 ? list.filter((_, i) => i % step === 0 || i === list.length - 1) : list;
}

function gridFor(part, far) {
  const { grid, offset } = part;
  assert(!("sections" in part || "beam" in part || "sides" in part), "Ambiguous grid");
  assert(Array.isArray(grid) && grid.length >= 2 && grid.length <= 128, "Require 2–128 grid rows");
  const width = grid[0]?.length;
  assert(width >= 2 && width <= 128, "Require 2–128 grid columns");
  for (const row of grid) {
    assert(Array.isArray(row) && row.length === width, "Ragged grid");
    for (const point of row) tuple(point, 3);
  }
  normalize(tuple(offset, 3));
  const step = part.farStep ?? 2;
  assert(Number.isInteger(step) && step >= 1 && step <= 8, "Invalid grid sampling step");
  if (!far) return grid;
  return sample(grid, step).map((row) => sample(row, step));
}

function emitGrid(grid, offset, emit) {
  const upper = grid.map((row) => row.map((p) => p.map((x, i) => x + offset[i])));
  let sign = 0;
  const triangle = (a, b, c) => {
    if (sign > 0) emit(a, b, c);
    else emit(a, c, b);
  };
  function skin(a, b, c) {
    const n = cross(delta(b, a), delta(c, a));
    const dot = n.reduce((s, x, i) => s + x * offset[i], 0);
    assert(Math.abs(dot) > 1e-8, "Grid offset tangent to surface");
    sign ||= Math.sign(dot);
    assert(sign * dot > 0, "Folded grid");
  }
  const edge = (a, b, A, B) => {
    triangle(a, b, B);
    triangle(a, B, A);
  };
  for (let i = 1; i < grid.length; i++) {
    for (let j = 1; j < grid[i].length; j++) {
      const a = grid[i - 1][j - 1],
        b = grid[i - 1][j],
        c = grid[i][j],
        d = grid[i][j - 1];
      const A = upper[i - 1][j - 1],
        B = upper[i - 1][j],
        C = upper[i][j],
        D = upper[i][j - 1];
      skin(a, b, c);
      skin(a, c, d);
      triangle(A, B, C);
      triangle(A, C, D);
      triangle(a, c, b);
      triangle(a, d, c);
      if (i === 1) edge(a, b, A, B);
      if (j === grid[i].length - 1) edge(b, c, B, C);
      if (i === grid.length - 1) edge(c, d, C, D);
      if (j === 1) edge(d, a, D, A);
    }
  }
}

function facets(part, scene) {
  fields(part, ["slot", "facets", "nearOnly", "farOnly"]);
  const list = part.facets;
  assert(Array.isArray(list) && list.length, "Empty facets");
  assert(scene.faces.length + list.length <= 100000, "Triangle budget exceeded");
  for (const row of list) {
    const values = tuple(row, 9);
    const vertex = (i) => [values[i], values[i + 2], -values[i + 1]].map(Math.fround);
    const a = vertex(0),
      b = vertex(3),
      c = vertex(6);
    const normal = normalize(cross(delta(b, a), delta(c, a)));
    scene.faces.push({ slot: part.slot, normal, points: [a, b, c] });
  }
}

function visible(part, scene, far) {
  assert(typeof part.slot === "string" && Object.hasOwn(scene.colors, part.slot), "Unknown slot");
  for (const key of ["nearOnly", "farOnly"]) {
    if (key in part) assert(typeof part[key] === "boolean", key + " must be boolean");
  }
  assert(!(part.nearOnly && part.farOnly), "Conflicting detail levels");
  return !(far ? part.nearOnly : part.farOnly);
}

function addPart(part, scene, far) {
  if (!visible(part, scene, far)) return;
  if ("facets" in part) return facets(part, scene);
  fields(part, [
    "slot",
    "sections",
    "beam",
    "repeat",
    "turn",
    "step",
    "nearOnly",
    "farOnly",
    "sides",
    "grid",
    "offset",
    "farStep",
  ]);
  const count = part.repeat ?? 1;
  assert(Number.isInteger(count) && count >= 1 && count <= 512, "Invalid repeat");
  if (count > 1) assert(part.turn || part.step?.some((v) => v !== 0), "Repeated copies overlap");
  append(part, scene, far, count);
}
function append(part, scene, far, count) {
  const surface = part.grid !== undefined;
  assert(surface === (part.offset !== undefined), "Grid requires offset");
  if (!surface) assert(part.farStep === undefined, "farStep requires grid");
  const rings = surface ? gridFor(part, far) : loft(part, far);
  const budget = (rings.length * rings[0].length * (surface ? 4 : 2) - 4) * count;
  assert(scene.faces.length + budget <= 100000, "Triangle budget exceeded");
  for (let i = 0; i < count; i++) {
    const apply = transform(part, i);
    const layers = rings.map((layer) => layer.map(apply));
    const emit = (a, b, c) => {
      const normal = normalize(cross(delta(b, a), delta(c, a)));
      scene.faces.push({ slot: part.slot, normal, points: [a, b, c] });
    };
    if (surface) {
      const shift = delta(apply(part.offset), apply([0, 0, 0]));
      emitGrid(layers, shift, emit);
    } else emitSolid(layers, emit);
  }
}

function bounds(faces) {
  const min = [Infinity, Infinity, Infinity],
    max = min.map((v) => -v);
  for (const face of faces)
    for (const p of face.points)
      for (let i = 0; i < 3; i++) {
        min[i] = Math.min(min[i], p[i]);
        max[i] = Math.max(max[i], p[i]);
      }
  assert(
    [...min, ...max].every((x) => Math.abs(x) <= 20000),
    "Out of range",
  );
  return { min, max };
}

export function makeScene(recipe, far) {
  const scene = { colors: recipe.colors, faces: [] };
  assert(Array.isArray(recipe.parts) && recipe.parts.length > 0, "Missing parts");
  for (const part of recipe.parts) addPart(part, scene, far);
  assert(scene.faces.length, "Empty detail level");
  const box = bounds(scene.faces);
  assert(Math.abs(box.min[1]) < 0.001, "Base must meet ground at 0 m");
  assert(Math.abs(box.max[1] - recipe.height) < 0.001, "Height does not match recipe");
  return { ...scene, ...box, indexed: recipe.parts.some((part) => "facets" in part) };
}
