import { Buffer } from "node:buffer";

function word(number) {
  const bytes = Buffer.alloc(4);
  bytes.writeUInt32LE(number);
  return bytes;
}

function chunk(type, bytes, padding) {
  const pad = Buffer.alloc((4 - (bytes.length % 4)) % 4, padding);
  return Buffer.concat([word(bytes.length + pad.length), word(type), bytes, pad]);
}

function linear(hex) {
  const c = parseInt(hex, 16) / 255;
  return c < 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

function addVector(file, values, position) {
  const start = file.buffers[0].byteLength;
  const bytes = Buffer.alloc(values.length * 4);
  for (let i = 0; i < values.length; i++) bytes.writeFloatLE(values[i], 4 * i);
  file.data.push(bytes);
  file.buffers[0].byteLength += bytes.length;
  const view = { buffer: 0, byteOffset: start, byteLength: bytes.length, target: 34962 };
  const bufferView = file.bufferViews.push(view) - 1;
  const accessor = { bufferView, componentType: 5126, count: values.length / 3, type: "VEC3" };
  if (position) {
    const min = [Infinity, Infinity, Infinity],
      max = min.map((v) => -v);
    for (let i = 0; i < values.length; i++) {
      min[i % 3] = Math.min(min[i % 3], values[i]);
      max[i % 3] = Math.max(max[i % 3], values[i]);
    }
    Object.assign(accessor, { min, max });
  }
  return file.accessors.push(accessor) - 1;
}

function addIndices(file, ids, count) {
  const wide = count > 65535;
  const width = wide ? 4 : 2;
  const offset = file.buffers[0].byteLength;
  const length = ids.length * width;
  const data = Buffer.alloc(Math.ceil(length / 4) * 4);
  ids.forEach((id, i) => data.writeUIntLE(id, i * width, width));
  file.data.push(data);
  file.buffers[0].byteLength += data.length;
  const bufferView =
    file.bufferViews.push({
      buffer: 0,
      byteOffset: offset,
      byteLength: length,
      target: 34963,
    }) - 1;
  const componentType = wide ? 5125 : 5123;
  return file.accessors.push({ bufferView, componentType, count: ids.length, type: "SCALAR" }) - 1;
}

function vectors(faces, indexed) {
  const coords = [],
    normals = [],
    ids = [];
  const known = new Map();
  for (const face of faces) {
    const normal = face.normal.map(Math.fround);
    for (const point of face.points) {
      const key = indexed ? point.join(",") + "/" + normal.join(",") : "";
      let id = known.get(key);
      if (id === undefined) {
        id = coords.length / 3;
        if (indexed) known.set(key, id);
        coords.push(...point);
        normals.push(...normal);
      }
      if (indexed) ids.push(id);
    }
  }
  return { coords, normals, ids };
}

function primitive(file, scene, name, faces) {
  const rgb = scene.colors[name].slice(1).match(/../g).map(linear);
  const pbr = { baseColorFactor: [...rgb, 1], metallicFactor: 0, roughnessFactor: 0.78 };
  const material = file.materials.push({ name, pbrMetallicRoughness: pbr }) - 1;
  const { coords, normals, ids } = vectors(faces, scene.indexed);
  const POSITION = addVector(file, coords, true);
  const NORMAL = addVector(file, normals, false);
  const mesh = { attributes: { POSITION, NORMAL }, material };
  if (!scene.indexed) return mesh;
  return { ...mesh, indices: addIndices(file, ids, coords.length / 3) };
}

export function encode(scene, name) {
  const file = {
    buffers: [{ byteLength: 0 }],
    bufferViews: [],
    accessors: [],
    materials: [],
    data: [],
  };
  const batches = Object.groupBy(scene.faces, (f) => f.slot);
  const primitives = Object.entries(batches).map(([slot, faces]) =>
    primitive(file, scene, slot, faces),
  );
  const { data, ...header } = file;
  const json = {
    asset: { version: "2.0", generator: "EveryLandmark" },
    scene: 0,
    scenes: [{ nodes: [0] }],
    nodes: [{ mesh: 0, name }],
    meshes: [{ primitives }],
    ...header,
  };
  const meta = chunk(0x4e4f534a, Buffer.from(JSON.stringify(json)), 32);
  const binary = chunk(0x004e4942, Buffer.concat(data), 0);
  return Buffer.concat([
    word(0x46546c67),
    word(2),
    word(12 + meta.length + binary.length),
    meta,
    binary,
  ]);
}
