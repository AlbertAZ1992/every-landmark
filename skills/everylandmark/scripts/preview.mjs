import { Buffer } from "node:buffer";
import { crc32, deflateSync } from "node:zlib";

const size = 720;
const width = 2 * size,
  height = size;
const stride = 1 + width * 3;

function chunk(tag, content) {
  const payload = Buffer.concat([Buffer.from(tag), content]);
  const bytes = Buffer.alloc(payload.length + 8);
  bytes.writeUInt32BE(content.length);
  payload.copy(bytes, 4);
  bytes.writeUInt32BE(crc32(payload), payload.length + 4);
  return bytes;
}

function png(rows) {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width);
  header.writeUInt32BE(height, 4);
  header.set([8, 2], 8);
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", header),
    chunk("IDAT", deflateSync(rows)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

function shade(face, colors) {
  const [x, y, z] = face.normal;
  const f = 0.69 + 0.38 * Math.max(0, -0.52 * x + 0.74 * y + 0.42 * z);
  return colors[face.slot]
    .slice(1)
    .match(/../g)
    .map((h) => Math.min(255, Math.round(f * parseInt(h, 16))));
}

function draw(canvas, points, rgb) {
  const [a, b, c] = points;
  const twiceArea = (u, v, p) => (u[0] - p[0]) * (v[1] - p[1]) - (u[1] - p[1]) * (v[0] - p[0]);
  const area = twiceArea(a, b, c);
  if (area >= -1e-6) return;
  const left = Math.ceil(Math.min(a[0], b[0], c[0])),
    right = Math.max(a[0], b[0], c[0]);
  const top = Math.ceil(Math.min(a[1], b[1], c[1])),
    bottom = Math.max(a[1], b[1], c[1]);
  for (let y = top; y <= bottom; y++)
    for (let x = left; x <= right; x++) {
      const u = twiceArea(b, c, [x, y]) / area,
        v = twiceArea(c, a, [x, y]) / area,
        w = 1 - u - v;
      if (Math.min(u, v, w) < -1e-9) continue;
      const z = u * a[2] + v * b[2] + w * c[2];
      const i = x + y * width;
      if (z > canvas.depth[i]) {
        canvas.depth[i] = z;
        canvas.rows.set(rgb, 1 + y * stride + x * 3);
      }
    }
}

function project(angle) {
  const s = Math.sin(angle),
    c = Math.cos(angle);
  return ([x, y, z]) => {
    const d = s * x + c * z;
    return [c * x - s * z, 0.384 * d - 0.923 * y, 0.923 * d + 0.384 * y];
  };
}

function fit(faces, angle) {
  const projectPoint = project(angle);
  let left = Infinity,
    right = -Infinity,
    top = Infinity,
    bottom = -Infinity;
  for (const face of faces)
    for (const p of face.points) {
      const [x, y] = projectPoint(p);
      left = Math.min(left, x);
      right = Math.max(right, x);
      top = Math.min(top, y);
      bottom = Math.max(bottom, y);
    }
  const scale = (size * 0.85) / Math.max(right - left, bottom - top);
  return (point, panel) => {
    const [x, y, d] = projectPoint(point);
    return [
      size * (panel + 0.5) + scale * (x - (left + right) / 2),
      size / 2 + scale * (y - (top + bottom) / 2),
      d,
    ];
  };
}

export function preview(near, far, angle) {
  const canvas = {
    rows: Buffer.alloc(height * stride),
    depth: new Float32Array(width * height).fill(-Infinity),
  };
  for (let i = 0; i < height; i++) {
    const start = stride * i + 1;
    canvas.rows.fill(248, start, start + size * 3);
    canvas.rows.fill(240, start + size * 3, start + width * 3);
  }
  const screen = fit(near.faces.concat(far.faces), angle);
  for (const [panel, scene] of [near, far].entries())
    for (const face of scene.faces) {
      const pts = face.points.map((p) => screen(p, panel));
      draw(canvas, pts, shade(face, scene.colors));
    }
  return png(canvas.rows);
}
