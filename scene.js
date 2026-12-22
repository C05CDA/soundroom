import * as T from "three";
const canvas = document.querySelector("#view"),
  renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFShadowMap;
const camera = new T.OrthographicCamera(-6, 6, 5, -5, 0.1, 80);
let scene,
  head,
  angle = -0.56,
  mode;
function render() {
  const w = canvas.clientWidth,
    h = canvas.clientHeight;
  renderer.setSize(w, h, false);
  camera.right = Math.max(6.6, (5.15 * w) / h);
  camera.left = -camera.right;
  camera.top = (camera.right * h) / w;
  camera.bottom = -camera.top;
  camera.position.set(16 * Math.sin(angle), 13, 16 * Math.cos(angle));
  camera.lookAt(0, 1.14, 0);
  camera.updateProjectionMatrix();
  renderer.render(scene, camera);
}
function shape(geo, color, x, y, z) {
  const m = new T.Mesh(geo, new T.MeshStandardMaterial({ color }));
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  scene.add(m);
  return m;
}
function box(x, y, z, w, h, d, color) {
  return shape(new T.BoxGeometry(w, h, d), color, x, y, z);
}
function cyl(x, y, z, r, h, color) {
  return shape(new T.CylinderGeometry(r, r, h, 40), color, x, y, z);
}
const black = 0x242323,
  oak = 0xb47c50,
  white = 0xfff9ea;
function speaker(x, y, z, s) {
  box(x, y, z, 0.64 * s, 1 * s, 0.55 * s, black);
  for (const [dy, r] of [
    [-0.14, 0.245],
    [0.27, 0.095],
  ]) {
    for (const [i, c] of [0x111111, 0x535250, 0x151515].entries())
      cyl(
        x,
        y + dy * s,
        z + (0.28 + i * 0.015) * s,
        r * s * [1, 0.8, 0.42][i],
        0.023 * s,
        c,
      ).rotation.x = Math.PI / 2;
  }
}
function plant(x, z) {
  cyl(x, 0.31, z, 0.35, 0.62, 0x97644a);
  for (let i = 0; i < 28; i++) {
    let t = i * 2.4,
      r = 0.15 + i * 0.015;
    let leaf = shape(
      new T.SphereGeometry(1, 10, 8),
      [0x395334, 0x647244, 0x283e22][i % 3],
      x + r * Math.cos(t),
      1.52 - i * 0.022,
      z + r * Math.sin(t),
    );
    leaf.scale.set(0.135, 0.7, 0.062);
    leaf.rotation.order = "YXZ";
    leaf.rotation.y = Math.PI / 2 - t;
    leaf.rotation.x = r * 1.65;
  }
}
window.drawRoom = (index) => {
  if (scene)
    scene.traverse((o) => {
      o.geometry?.dispose();
      o.material?.dispose();
    });
  mode = index;
  scene = new T.Scene();
  const living = index === 1,
    club = index === 2;
  scene.add(new T.HemisphereLight(0xfffaf2, 0xf0d4c3, 1.72));
  let light = new T.DirectionalLight(0xfff2dc, 2.1);
  light.position.set(-5, 9, 4);
  light.castShadow = true;
  Object.assign(light.shadow.camera, {
    left: -8,
    right: 8,
    top: 8,
    bottom: -8,
  });
  light.shadow.mapSize.set(2048, 2048);
  light.shadow.normalBias = 0.018;
  light.shadow.radius = 4;
  scene.add(light);
  box(0, -0.17, 0, 8.35, 0.3, 6.35, club ? black : 0x9b7256);
  for (let i = 0; i < 32; i++)
    box(
      i * 0.25 - 3.875,
      -0.025,
      0,
      0.248,
      0.05,
      6,
      club
        ? 0x383639
        : [0xd6ac80, 0xe2bb90, 0xcfa77e, 0xddb385, 0xdab084][
            (i * 7 + Math.floor(i / 3)) % 5
          ],
    );
  let wall = club ? 0x262428 : living ? 0xe8dbc4 : 0x474541;
  box(0, 1.7, -3.08, 8.34, 3.4, 0.17, wall);
  box(4.08, 1.7, 0, 0.17, 3.4, 6, wall);
  if (!living) {
    for (let i = 0; i < 81; i++)
      box(
        -3.96 + i * 0.099,
        1.68,
        -2.962,
        0.055,
        3.36,
        0.075,
        club ? black : oak,
      );
    for (let i = 0; i < 4; i++)
      box(3.88, 1.88, -2.14 + i * 1.41, 0.2, 2.32, 1.13, 0x242424);
    for (let i of [-1, 1]) box(i * 2.24, 1.89, -2.8, 1.44, 2.47, 0.24, black);
    if (!club) {
      for (let i = 0; i < 13; i++)
        for (let j = 0; j < 7; j++)
          box(
            (i - 6) * 0.18,
            1.68 + j * 0.18,
            -2.81,
            0.171,
            0.171,
            0.15 + ((i * i + j * 13 + i * j) % 7) * 0.055,
            0xd4a374,
          );
      box(0, 0.84, -1.92, 4.86, 0.13, 1.27, oak);
      for (let x of [-2, 2]) box(x, 0.4, -1.92, 0.1, 0.8, 1, black);
      box(0, 1.39, -2.25, 1.85, 0.94, 0.13, black);
      box(0, 1.4, -2.17, 1.75, 0.82, 0.04, 0x45535b);
      for (let i = 0; i < 38; i++)
        box(
          i * 0.044 - 0.812,
          1.39,
          -2.14,
          0.026,
          0.05 + 0.34 * Math.abs(Math.sin(i * 42) * Math.cos(i * 0.21)),
          0.01,
          0xff8844,
        );
      box(0, 0.94, -1.53, 2.55, 0.09, 0.43, black);
      for (let i = 0; i < 36; i++)
        box(i * 0.068 - 1.19, 1, -1.5, 0.063, 0.04, 0.32, white);
      for (let i = 0; i < 35; i++)
        if (![2, 6].includes(i % 7))
          box(i * 0.068 - 1.155, 1.03, -1.56, 0.04, 0.04, 0.2, black);
      plant(-3.27, -2.18);
      plant(3.23, 1.97);
    } else {
      box(0, 0.62, -2, 3.6, 1.24, 1, black);
      for (let x of [-1, 1]) cyl(x, 1.29, -2, 0.34, 0.08, 0x777777);
      for (let i = -6; i <= 6; i++)
        box(
          i * 0.18,
          2.24,
          -2.79,
          0.07,
          0.28 + Math.cos(i * 1.6) * 0.2 + 0.63 * Math.cos(i * 0.22),
          0.09,
          0xff4324,
        ).material.emissive.setHex(0xf83207);
      for (let x of [-3, 3]) speaker(x, 0.74, -2, 1.45);
    }
  } else {
    plant(-3.3, -1.99);
    box(0, 0.4, -2.45, 4.94, 0.8, 1, oak);
    box(0, 1.84, -2.92, 3.18, 1.82, 0.12, black);
    for (let i = 0; i < 3; i++) {
      box(3.81, 1.9, -1.76 + i * 1.8, 0.19, 1.54, 1.25, oak);
      box(
        3.69,
        1.9,
        -1.76 + i * 1.8,
        0.06,
        1.32,
        1.04,
        [0xe66a32, 0xcbbc95, 0x728478][i],
      );
    }
    box(0, 0.41, 2.2, 4.6, 0.8, 1.37, 0x72795e);
    for (let i = -1; i <= 1; i++)
      box(i * 1.44, 0.84, 2.65, 1.41, 0.94, 0.44, 0x91977a);
  }
  if (!club) {
    box(
      0,
      0.021,
      0.51,
      5.48,
      0.04,
      living ? 3.5 : 4.29,
      living ? 0xb36442 : 0x918679,
    );
    for (let x of [-2.57, 2.57])
      box(x, 0.044, 0.51, 0.035, 0.01, living ? 3.45 : 4.24, 0xe4cfad);
  }
  for (let s of [-1, 1])
    speaker(s * (club ? 3 : 1.9), club ? 2.36 : 1.47, -2.05, club ? 1.7 : 1.24);
  head = new T.Group();
  scene.add(head);
  for (const [r, h, y, c] of [
    [0.42, 0.045, 0.07, white],
    [0.35, 0.055, 0.11, 0xff5100],
    [0.12, 0.06, 0.15, white],
  ])
    head.add(cyl(0, y, 0, r, h, c));
  let arrow = shape(new T.ConeGeometry(0.14, 0.28, 3), 0xff5100, 0, 0.1, -0.58);
  arrow.rotation.x = -Math.PI / 2;
  head.add(arrow);
  window.moveHead(0, 0.64, 0);
};
window.moveHead = (x, z, yaw) => {
  head.position.set(x, 0, z);
  head.rotation.y = -yaw;
  render();
};
window.rotateView = (d) => {
  angle = d ? T.MathUtils.clamp(angle + d, -1.38, -0.04) : -0.56;
  render();
};
const ray = new T.Raycaster(),
  plane = new T.Plane(new T.Vector3(0, 1, 0), -0.1);
function drag(e) {
  const b = canvas.getBoundingClientRect();
  ray.setFromCamera(
    {
      x: (2 * (e.clientX - b.left)) / b.width - 1,
      y: 1 - (2 * (e.clientY - b.top)) / b.height,
    },
    camera,
  );
  const p = ray.ray.intersectPlane(plane, new T.Vector3());
  if (Math.abs(p.x) < 4.4 && Math.abs(p.z) < 3.5)
    window.positionListener(
      T.MathUtils.clamp(p.x, -3, 3),
      T.MathUtils.clamp(p.z, -0.92, mode === 1 ? 1.17 : 2.55),
    );
}
canvas.onpointerdown = (e) => {
  canvas.setPointerCapture(e.pointerId);
  drag(e);
};
canvas.onpointermove = (e) => {
  if (canvas.hasPointerCapture(e.pointerId)) drag(e);
};
window.addEventListener("resize", render);
