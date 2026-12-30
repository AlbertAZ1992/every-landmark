import {
  Box3,
  Color,
  DirectionalLight,
  HemisphereLight,
  Mesh,
  OrthographicCamera,
  Scene,
  Vector3,
  WebGLRenderer,
  ShadowMaterial,
  PlaneGeometry,
  PCFSoftShadowMap,
} from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import type { Landmark, Detail, Model } from "@/types";

export type Stage = {
  dispose: () => void;
  spin: (on: boolean) => void;
  zoom: (n: number) => void;
  reset: () => void;
  load: (item: Landmark, lod: Detail, s: AbortSignal) => Promise<void>;
};

async function loadMesh(item: Model, lod: Detail, signal: AbortSignal) {
  const response = await fetch(item.base + lod + ".glb", { signal });
  if (!response.ok) throw Error("Missing mesh");
  const data = await response.arrayBuffer();
  const hash = await crypto.subtle.digest("SHA-256", data);
  const hex = Array.from(new Uint8Array(hash), (x) => x.toString(16).padStart(2, "0")).join("");
  if (hex !== item[lod].sha256) throw Error("Invalid mesh");
  const { scene } = await new GLTFLoader().parseAsync(data, "");
  return scene;
}

function release(scene: Scene) {
  scene.traverse((child) => {
    if (child instanceof Mesh) {
      child.geometry.dispose();
      child.material.dispose();
    }
    if (child instanceof DirectionalLight) child.dispose();
  });
  scene.clear();
}

function studio(span: number, base: number) {
  const sun = new DirectionalLight(0xfff6e9, 2.05);
  sun.position.set(-span, span * 3.4, span * 0.65);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(1024);
  Object.assign(sun.shadow.camera, {
    left: -span,
    right: span,
    top: span,
    bottom: -span,
    near: 0.01,
    far: span * 5,
  });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias = span * 0.001;
  const floor = new Mesh(
    new PlaneGeometry(span * 6, span * 6),
    new ShadowMaterial({ opacity: 0.125 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = base - 0.002;
  floor.receiveShadow = true;
  return [floor, new HemisphereLight(0xffffff, 0xffead7, 1.91), sun];
}

export function stage(canvas: HTMLCanvasElement): Stage {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFSoftShadowMap;
  renderer.setClearColor(new Color(0, 0, 0), 0);
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0.01, 10000);
  const controls = new OrbitControls(camera, canvas);
  controls.enablePan = false;
  controls.minZoom = 0.5;
  controls.maxZoom = 8;
  controls.maxPolarAngle = Math.PI * 0.51;
  controls.autoRotateSpeed = 1.4;
  const scene = new Scene();
  let frame = { width: 1, height: 1 },
    active = "",
    running = 0;
  const render = () => renderer.render(scene, camera);
  function resize() {
    const w = canvas.clientWidth || 1,
      h = canvas.clientHeight || 1;
    const a = w / h,
      y = Math.max(frame.height, frame.width / a) * 0.638,
      x = y * a;
    Object.assign(camera, { left: -x, right: x, top: y, bottom: -y });
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    render();
  }
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  controls.addEventListener("change", render);
  function animate() {
    running = requestAnimationFrame(animate);
    controls.update();
  }
  function spin(on: boolean) {
    cancelAnimationFrame(running);
    controls.autoRotate = on;
    if (on) animate();
  }
  async function load(item: Landmark, lod: Detail, signal: AbortSignal) {
    const model = await loadMesh(item, lod, signal);
    const bounds = new Box3().setFromObject(model);
    const center = bounds.getCenter(new Vector3());
    const dim = bounds.getSize(new Vector3());
    const span = Math.max(dim.y, Math.hypot(dim.x, dim.z));
    model.position.sub(center);
    model.traverse((m) => {
      if (m instanceof Mesh) m.castShadow = true;
    });
    if (signal.aborted) {
      model.traverse((m) => {
        if (m instanceof Mesh) {
          m.geometry.dispose();
          m.material.dispose();
        }
      });
      return;
    }
    release(scene);
    scene.add(model, ...studio(span, bounds.min.y - center.y));
    if (active !== item.base) {
      active = item.base;
      frame = {
        width: Math.hypot(dim.x, dim.z),
        height: dim.y + Math.hypot(dim.x, dim.z) * Math.sin(item.pitch) * 0.72,
      };
      camera.position.setFromSphericalCoords(span * 2.4, Math.PI / 2 - item.pitch, item.yaw);
      camera.far = span * 8;
      camera.zoom = 1;
      controls.update();
      controls.saveState();
    }
    resize();
  }
  return {
    load,
    spin,
    reset: () => {
      controls.reset();
      render();
    },
    zoom: (n: number) => {
      camera.zoom = Math.max(0.5, Math.min(8, camera.zoom * n));
      camera.updateProjectionMatrix();
      render();
    },
    dispose() {
      spin(false);
      observer.disconnect();
      controls.dispose();
      release(scene);
      renderer.dispose();
    },
  };
}
