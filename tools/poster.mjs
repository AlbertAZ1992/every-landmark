import sharp from "sharp";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

const side = 1280;
const pixels = side * side;

function points(geometry, yaw, pitch) {
  const { position, normal } = geometry.attributes;
  const c = Math.cos(yaw),
    s = Math.sin(yaw),
    a = Math.cos(pitch),
    b = Math.sin(pitch);
  return Array.from({ length: position.count }, (_, i) => {
    const x = position.getX(i),
      h = position.getY(i),
      z = position.getZ(i);
    const d = s * x + c * z;
    const nx = normal.getX(i),
      ny = normal.getY(i),
      nz = normal.getZ(i);
    const sun = -0.68 * (c * nx - s * nz) + 0.68 * ny + 0.29 * (s * nx + c * nz);
    return [
      c * x - s * z,
      b * d - a * h,
      a * d + b * h,
      h,
      0.66 + 0.386 * Math.max(sun, 0) + ny * 0.046,
    ];
  });
}

function fit(groups, frame) {
  let left = Infinity,
    right = -Infinity,
    top = Infinity,
    bottom = -Infinity;
  for (const { pts } of groups)
    for (const [x, y] of pts) {
      left = Math.min(left, x);
      right = Math.max(right, x);
      top = Math.min(top, y);
      bottom = Math.max(bottom, y);
    }
  if (frame) {
    const { radius, height, pitch } = frame;
    left = -radius;
    right = radius;
    top = -height * Math.cos(pitch) - radius * Math.sin(pitch);
    bottom = radius * Math.sin(pitch);
  }
  const scale = (side * 0.87) / Math.max(right - left, bottom - top);
  for (const { pts } of groups)
    for (const p of pts) {
      p[0] = (p[0] - (left + right) / 2) * scale + side * 0.5;
      p[1] = (p[1] - (top + bottom) / 2) * scale + side * 0.49;
      p[3] *= scale;
    }
}

const cross = (a, b, x, y) => (a[0] - x) * (b[1] - y) - (a[1] - y) * (b[0] - x);
const bound = (n) => Math.max(0, Math.min(side - 1, n));
function draw(buf, tri, rgba) {
  const [a, b, c] = tri;
  const area = cross(a, b, c[0], c[1]);
  if (area >= -1e-7) return;
  const l = bound(Math.ceil(Math.min(a[0], b[0], c[0])));
  const r = bound(Math.floor(Math.max(a[0], b[0], c[0])));
  const t = bound(Math.ceil(Math.min(a[1], b[1], c[1])));
  const bottom = bound(Math.floor(Math.max(a[1], b[1], c[1])));
  for (let y = t; y <= bottom; y++)
    for (let x = l; x <= r; x++) {
      const u = cross(b, c, x, y) / area,
        v = cross(c, a, x, y) / area,
        w = 1 - u - v;
      if (Math.min(u, v, w) < -1e-7) continue;
      const i = y * side + x;
      if (!rgba) {
        buf.shadow[i] = 255;
        continue;
      }
      const d = u * a[2] + v * b[2] + w * c[2];
      if (d <= buf.depth[i]) continue;
      buf.depth[i] = d;
      buf.data.set(rgba, i * 4);
    }
}

function paint({ pts, color, index }, buf, pitch) {
  const count = index?.count ?? pts.length;
  for (let j = 0; j < count; j += 3) {
    const tri = [j, j + 1, j + 2].map((i) => pts[index?.getX(i) ?? i]);
    const rgba = color.map((v) => Math.min(255, Math.round(252 * v * tri[0][4])));
    draw(buf, tri, [...rgba, 255]);
    const shadow = tri.map(([x, y, , h]) => [x + h * 0.18, y + h * (Math.cos(pitch) - 0.08)]);
    draw(buf, shadow);
  }
}

async function image({ data, shadow }) {
  const raw = { width: side, height: side, channels: 1 };
  const layer = (radius) => sharp(shadow, { raw }).blur(radius).greyscale().raw().toBuffer();
  const [soft, hard] = await Promise.all([layer(38), layer(9)]);
  for (let i = 0; i < pixels; i++) {
    if (!data[i * 4 + 3])
      data.set([61, 42, 28, Math.round(0.16 * soft[i] + 0.11 * hard[i])], i * 4);
  }
  return sharp(data, { raw: { ...raw, channels: 4 } })
    .resize(600)
    .webp({ quality: 91 })
    .toBuffer();
}

export async function poster(bytes, yaw, pitch, frame) {
  const { scene } = await new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer, "");
  const groups = [];
  scene.updateMatrixWorld(true);
  scene.traverse((object) => {
    if (!object.isMesh) return;
    const { material } = object;
    const geometry = object.geometry.clone().applyMatrix4(object.matrixWorld);
    if (!geometry.attributes.normal) geometry.computeVertexNormals();
    const color = material.color.clone().convertLinearToSRGB().toArray();
    groups.push({ pts: points(geometry, yaw, pitch), color, index: geometry.index });
  });
  fit(groups, frame);
  const buf = {
    depth: new Float32Array(pixels).fill(-Infinity),
    data: Buffer.alloc(pixels * 4),
    shadow: Buffer.alloc(pixels),
  };
  for (const group of groups) paint(group, buf, pitch);
  return image(buf);
}
