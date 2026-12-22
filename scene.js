import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

const canvas = document.getElementById("view");
const renderer = new T.WebGLRenderer({ canvas, antialias: true });
const camera = new T.PerspectiveCamera(64, 1, 0.025, 400);
const ink = 0x9b9e99,
  faint = 0x525754,
  accent = 0x88d6ff,
  paper = 0x161918;
let scene, lines, faces, pose;
function line(a, b, color = faint) {
  if (!lines.has(color)) lines.set(color, []);
  lines.get(color).push(...a, ...b);
}
function solid(g, x, y, z, c, fill, rotation = 0) {
  g.rotateY(rotation);
  g.translate(x, y, z);
  const edges = new T.EdgesGeometry(g, 22);
  if (!lines.has(c)) lines.set(c, []);
  lines.get(c).push(...edges.attributes.position.array);
  if (!faces.has(fill)) faces.set(fill, []);
  faces.get(fill).push(g.index ? g.toNonIndexed() : g);
}
function box(x, y, z, w, h, d, c = ink, fill = paper, rot = 0) {
  solid(new T.BoxGeometry(w, h, d), x, y, z, c, fill, rot);
}
function ring(x, y, z, r, c = ink, depth = 0.014) {
  solid(
    new T.CylinderGeometry(r, r, depth, 40).rotateX(Math.PI / 2),
    x,
    y,
    z,
    c,
    paper,
  );
}
function driver(x, y, z, r, c) {
  for (const [i, s] of [1, 0.93, 0.8, 0.39, 0.32].entries())
    ring(x, y, z + 0.016 * i, r * s, i === 2 ? faint : c);
}
function monitor(x, y, z, w, active = true) {
  const c = active ? accent : faint;
  box(x, y, z - w * 0.36, w, w * 1.52, w * 0.72, c, active ? 0x19262c : paper);
  box(x, y, z, w * 0.94, w * 1.46, 0.015, c);
  driver(x, y - w * 0.225, z + 0.02, w * 0.39, c);
  driver(x, y + w * 0.42, z + 0.02, w * 0.157, c);
  for (let s of [-1, 1])
    for (let t of [-1, 1])
      ring(x + s * w * 0.42, y + t * w * 0.68, z + 0.02, w * 0.018, c);
}
function hatch(x, y, z, w, h, n) {
  for (let i = 1; i < n; i++) {
    let k = i / n;
    line([x - w / 2, y - h / 2 + k * h, z], [x - w / 2 + k * w, y - h / 2, z]);
    line([x + w / 2, y + h / 2 - k * h, z], [x + w / 2 - k * w, y + h / 2, z]);
  }
}
function chair(x, y, z, w) {
  box(x, y + 0.42 * w, z, w, 0.18 * w, w, ink, 0x202221);
  box(x, y + 0.8 * w, z + 0.44 * w, w, 1.1 * w, 0.18 * w);
  for (let s of [-1, 1])
    box(x + s * w * 0.47, y + 0.36 * w, z, 0.09 * w, 0.72 * w, w);
}
function person(x, z, h) {
  ring(x, h - 0.12, z, 0.114, ink, 0.12);
  solid(
    new T.CylinderGeometry(0.18, 0.085, h - 0.3, 9),
    x,
    (h - 0.3) / 2,
    z,
    0x757a77,
    paper,
  );
}
function studio(mode) {
  for (let s of [-1, 1]) {
    for (let i = 0; i < 32; i++)
      box(s * (1.55 + i * 0.066), 1.6, 0.12, 0.032, 3.18, 0.12, faint);
    monitor(s * 2, 1.64, 0.72, 0.95, mode === 1);
    monitor(s * 1, 1.29, 1.66, 0.47, mode === 0);
    box(s, 0.46, 1.49, 0.12, 0.92, 0.16);
    for (let i = 0; i < 5; i++)
      box(s * 3.48, 1.58, 1 + i * 1.38, 0.26, 2.4, 1.16);
  }
  box(0, 1.77, 0.16, 2.85, 1.68, 0.22);
  box(0, 1.77, 0.29, 2.74, 1.56, 0.04, faint, 0x202423);
  for (let i = -1; i <= 1; i++)
    line([i * 0.8 - 0.34, 1.06, 0.32], [i * 0.8 + 0.38, 2.45, 0.32]);
  monitor(0, 1.12, 1.62, 0.35, mode === 2);
  box(0, 0.808, 1.99, 4.76, 0.12, 1.28);
  for (let i = -23; i <= 23; i++) {
    let x = i * 0.094;
    box(x, 0.88, 2.02, 0.087, 0.025, 1.12, i % 8 ? faint : ink);
    line([x, 0.899, 2.1], [x, 0.899, 2.53], ink);
    box(x, 0.912, 2.3 + 0.16 * Math.sin(i * i), 0.065, 0.026, 0.097);
    for (let j = 0; j < 4; j++)
      solid(
        new T.CylinderGeometry(0.024, 0.024, 0.044, 8),
        x,
        0.92,
        1.57 + j * 0.121,
        faint,
        paper,
      );
  }
  for (let i = 0; i < 6; i++) box(0, 3.07, 0.6 + i * 1.26, 4.4, 0.15, 1.02);
  for (let i = -1; i <= 1; i++) chair(i * 1.17, 0, 6.85, 1.12);
  for (let s of [-1, 1])
    for (let i = 0; i < 12; i++) {
      box(s * 2.5, 0.18 + i * 0.26, 7.86, 1.95, 0.05, 0.22);
    }
}
function home() {
  box(0, 1.5, 0.11, 2.7, 1.54, 0.15);
  box(0, 1.5, 0.2, 2.61, 1.45, 0.02, faint, 0x202423);
  box(0, 0.4, 0.44, 3.22, 0.8, 0.76);
  for (let i = -2; i <= 2; i++)
    box(i * 0.62, 0.4, 0.83, 0.58, 0.7, 0.04, faint);
  for (let s of [-1, 1]) {
    monitor(1.95 * s, 1.07, 0.75, 0.49);
    box(1.95 * s, 0.35, 0.54, 0.49, 0.7, 0.41);
    box(s * 2.84, 1.6, 3, 0.12, 2.2, 3.8);
    for (let j = 0; j < 14; j++)
      box(s * 2.74, 1.6, 1.1 + j * 0.29, 0.09, 2.16, 0.038, faint);
  }
  for (let i = -1; i <= 1; i++) chair(i * 1.08, 0, 4.95, 1.05);
  box(0, 0.44, 3, 2, 0.08, 0.84);
  for (let s of [-1, 1]) box(0.86 * s, 0.22, 3, 0.08, 0.44, 0.74);
}
function vehicle(W, D, H) {
  box(0, 0.66, 0.48, W, 1.04, 0.94);
  box(0, 0.94, 0.98, 0.44, 0.33, 0.06);
  for (let i = 0; i < 6; i++) ring(-0.15 + i * 0.06, 0.84, 1.02, 0.016);
  for (let s of [-1, 1]) {
    monitor(s * 0.72, 0.85, 0.98, 0.2);
    for (let j = 0; j < 2; j++) {
      let z = 1.73 + j * 1.05;
      chair(s * 0.46, 0, z, 0.75);
      box(s * 0.46, 1.2, z + 0.34, 0.42, 0.3, 0.17);
      box(s * (W / 2 - 0.06), 0.44, z, 0.12, 0.87, 1);
    }
    line([(s * W) / 2, 1, 0.4], [(s * W) / 2, H, 1], ink);
    for (let j = 0; j < 3; j++)
      box(s * (W / 2 - 0.04), H / 2, 1 + j * 1.2, 0.09, H, 0.12);
  }
  for (let i = 0; i < 2; i++) ring(-0.46, 1, 1, 0.111 - i * 0.03);
  solid(new T.TorusGeometry(0.205, 0.021, 8, 48), -0.46, 1, 1.29, ink, paper);
  ring(-0.46, 1, 1.3, 0.085);
  for (let a of [0, Math.PI, Math.PI / 2])
    line(
      [-0.46, 1, 1.31],
      [-0.46 + 0.2 * Math.cos(a), 1 - 0.2 * Math.sin(a), 1.31],
      ink,
    );
  for (let i = 0; i < 22; i++)
    line([-W / 2, 0.87 + i * 0.012, 0.962], [W / 2, 0.87 + i * 0.012, 0.962]);
  box(0, H - 0.16, 1, 0.35, 0.1, 0.05);
  hatch(0, H - 0.16, 1.03, 0.34, 0.1, 18);
}
function venue(r, count) {
  const { w, d, h, span, sy, sz, id } = r;
  const seated = ["theatre", "cinema", "arena"].includes(id),
    outside = id === "festival";
  const stage = span * 1.7;
  box(0, 0.45, sz * 0.5, stage, 0.9, sz);
  if (id === "cinema" || id === "theatre") {
    box(0, h * 0.48, 0.18, stage, h * 0.72, 0.24);
    box(0, h * 0.48, 0.35, stage - 0.45, h * 0.72 - 0.45, 0.05, ink, 0x232524);
  } else {
    box(0, 1.5, sz * 0.68, stage * 0.32, 1.18, 1.5);
    hatch(0, 1.5, sz * 0.68 + 0.76, stage * 0.31, 1.1, 48);
    for (let i = -2; i <= 2; i++)
      box(i * stage * 0.06, 2.15, sz * 0.68, 0.55, 0.13, 0.63);
    for (let i = -8; i <= 8; i++) {
      const y = 1.3 + 2 * Math.cos(i * 0.68) ** 2;
      box(i * span * 0.086, 2.38 + y / 2, 0.2, span * 0.061, y, 0.22, ink);
    }
  }
  for (let s of [-1, 1]) {
    for (let offset of [-0.47, 0.47])
      line(
        [s * span + offset, sy + 1.3, sz - 0.1],
        [s * span + offset, h * 0.86, sz],
        ink,
      );
    if (id === "theatre") {
      for (let j = 0; j < 20; j++)
        box(
          s * (span * 0.65 + j * 0.28),
          h * 0.43,
          0.72 + (j % 2) * 0.12,
          0.27,
          h * 0.85,
          0.32,
        );
    }
    if (id === "arena" || outside) {
      for (let j = 0; j < 13; j++) {
        let a = [s * (span + 2), j * h * 0.066, sz],
          b = [s * (span + 3.3), (j + 1) * h * 0.066, sz];
        line(a, b, ink);
        line([b[0], a[1], sz], [a[0], b[1], sz], ink);
      }
      for (let j of [2, 3.3])
        box(s * (span + j), h * 0.43, sz, 0.17, h * 0.86, 0.17);
      if (outside) {
        for (let j = 0; j < 10; j++) {
          let x = s * (16 + j * 1.72);
          line([x, 0, 2], [x, 4, 2], ink);
          line([x, 4, 2], [x + s, 3.6, 2], ink);
          line([x + s, 3.6, 2], [x, 3.1, 2], ink);
        }
      } else
        for (let j = 0; j < 5; j++)
          box(s * (w / 2 - 3), j * 3.4 + 3, d * 0.5, 6, 0.45, d);
    }
    for (let k = -2; k <= 2; k++) {
      box(
        s * span,
        sy + k * 0.52,
        sz - 0.41,
        1.19,
        0.51,
        0.82,
        accent,
        0x18272e,
      );
      for (let j of [-1, 1])
        driver(s * span + j * 0.29, sy + k * 0.52, sz + 0.01, 0.219, accent);
    }
    for (let j = 0; j < 3; j++) {
      box(s * (span - j * 1.3), 0.67, sz - 0.62, 1.27, 1.34, 1.22);
      driver(s * (span - j * 1.3), 0.67, sz, 0.54, ink);
    }
    for (let i = 0; i < 8; i++) {
      let z = sz + (i * d) / 8;
      if (!outside) box(s * (w / 2 - 0.24), h / 2, z, 0.42, h, 0.45);
      if (id === "club" && i % 3 === 1) {
        box(s * w * 0.345, h / 2, z, 0.48, h, 0.48);
        hatch(s * w * 0.345, h / 2, z + 0.25, 0.47, h, 48);
      }
    }
  }
  for (let i = 0; i < (outside ? 2 : 6); i++) {
    let z = sz + (i * d) / 6;
    box(0, h * 0.86, z, w, 0.46, 0.39);
    for (let k = -4; k <= 4; k++) {
      let x = k * w * 0.096;
      box(x, h * 0.86 - 0.46, z, 0.42, 0.49, 0.46);
      ring(x, h * 0.86 - 0.46, z + 0.24, 0.17);
      if (!seated && i === 0)
        line([x, h * 0.86 - 0.46, z + 0.25], [-x, 0.04, d * 0.62]);
    }
  }
  if (seated) {
    for (let j = 0; j < 12; j++) {
      let z = sz + 3 + (j * (d - sz - 5)) / 12,
        y = j * r.rise;
      box(0, y - 0.1, z, w, 0.2, (d - sz - 5) / 12);
      for (let i = 1; i <= 10; i++)
        for (let s of [-1, 1]) {
          let x = s * (0.88 + (i * (w - 3)) / 22);
          chair(x, y, z, 0.82);
          if (random(i * 131 + j * 57 + s) < count) personSeated(x, y, z);
        }
    }
  } else
    for (let i = 0; i < count * (outside ? 910 : 360); i++) {
      let x = (random(i + 47) - 0.5) * w * 0.92,
        z = sz + 1.6 + random(i * 37) * (d - sz - 2);
      if (Math.abs(x) > 1.24) person(x, z, 1.48 + random(i * 17) * 0.45);
    }
}
function random(n) {
  return Math.abs(Math.sin(n * 134.349) * 6571) % 1;
}
function personSeated(x, y, z) {
  ring(x, y + 1.31, z, 0.137, ink, 0.15);
  box(x, y + 0.85, z, 0.39, 0.65, 0.27);
}
window.build = (r, mode, count) => {
  if (scene)
    scene.traverse((o) => {
      o.geometry?.dispose();
      o.material?.dispose();
    });
  scene = new T.Scene();
  scene.background = new T.Color(paper);
  lines = new Map();
  faces = new Map();
  const { w, d, h, id } = r;
  scene.fog = new T.FogExp2(paper, 0.78 / d);
  for (let i = 0; i <= 24; i++) {
    let x = w * (i / 24 - 0.5),
      z = (d * i) / 24;
    line([x, 0, 0], [x, 0, d]);
    line([-w / 2, 0, z], [w / 2, 0, z]);
    if (id !== "festival" && i % 3 === 0) {
      line([x, h, 0], [x, h, d]);
      line([-w / 2, h, z], [w / 2, h, z]);
      for (let s of [-1, 1]) line([(s * w) / 2, 0, z], [(s * w) / 2, h, z]);
    }
  }
  if (id === "studio") studio(mode);
  else if (id === "living") home();
  else if (r.auto) vehicle(w, d, h);
  else venue(r, count);
  for (let [color, geos] of faces) {
    const mesh = new T.Mesh(
      mergeGeometries(geos),
      new T.MeshBasicMaterial({
        color,
        polygonOffset: true,
        polygonOffsetFactor: 1,
        polygonOffsetUnits: 2,
      }),
    );
    scene.add(mesh);
  }
  for (let [color, points] of lines) {
    const geometry = new T.BufferGeometry();
    geometry.setAttribute("position", new T.Float32BufferAttribute(points, 3));
    scene.add(new T.LineSegments(geometry, new T.LineBasicMaterial({ color })));
  }
  faces = lines = null;
};
function resize() {
  let { clientWidth: w, clientHeight: h } = canvas;
  renderer.setPixelRatio(Math.min(2, devicePixelRatio));
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.fov = Math.max(63, Math.min(103, 112 / camera.aspect));
  camera.updateProjectionMatrix();
  if (pose) window.look(...pose);
}
window.look = (x, y, z, yaw, pitch) => {
  pose = [x, y, z, yaw, pitch];
  camera.position.set(x, y, z);
  camera.rotation.set(pitch, -yaw, 0, "YXZ");
  renderer.render(scene, camera);
};
new ResizeObserver(resize).observe(canvas);
resize();
