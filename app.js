const $ = (id) => document.getElementById(id);
let room = 0,
  x = 0,
  z = 0.64,
  yaw = 0,
  bypass = false,
  ctx,
  source,
  buffer,
  start,
  offset = 0,
  master,
  original,
  processed,
  fx,
  bass,
  treble,
  initializing;
// Dimensions in metres. The front wall is z = 0.
const rooms = [
  [
    "studio",
    "Studio",
    7.2,
    8,
    3.2,
    1,
    1.29,
    1.66,
    0,
    0,
    0.33,
    0.23,
    0,
    [
      ["Mix position", 0, 3.44],
      ["Console left", -1.1, 3.25],
      ["Client sofa", 0, 6.65],
    ],
  ],
  [
    "club",
    "Club",
    18,
    27,
    7,
    5.6,
    3.42,
    3,
    7,
    -1,
    1.42,
    0.65,
    0,
    [
      ["Dance floor", 0, 12],
      ["Front row", 1, 5],
      ["By the bar", -7.5, 20],
      ["Back wall", 0, 25],
    ],
  ],
  [
    "theatre",
    "Theatre",
    24,
    38,
    12,
    8,
    4,
    5,
    1,
    -1,
    1.75,
    0.59,
    0.22,
    [
      ["Stalls", 0, 14],
      ["Stage left", -6, 9],
      ["Dress circle", 2, 31],
    ],
  ],
  [
    "cinema",
    "Cinema",
    17,
    26,
    8,
    4.65,
    3.8,
    2.4,
    4,
    -2,
    0.74,
    0.36,
    0.19,
    [
      ["Center seat", 0, 14],
      ["Front row", 0, 5.5],
      ["Back row", 4, 23.5],
    ],
  ],
  [
    "arena",
    "Arena",
    80,
    110,
    34,
    13,
    10,
    26,
    4,
    -1.5,
    4.6,
    0.82,
    0,
    [
      ["Floor • FOH", 0, 74],
      ["Barricade", 0, 31],
      ["Lower bowl", -25, 57],
      ["Club level", 29, 62],
      ["Upper tier", 0, 105],
      ["Corner seats", -24, 88],
    ],
  ],
  [
    "festival",
    "Festival",
    64,
    95,
    13,
    16,
    6.7,
    7,
    6,
    -1,
    0.86,
    0.15,
    0,
    [
      ["Sound desk", 0, 38],
      ["At the barrier", -3, 11],
      ["Behind delay tower", 10, 47],
      ["Field edge", 25, 71],
    ],
  ],
  [
    "car",
    "Car",
    2.08,
    3.6,
    1.72,
    0.72,
    0.85,
    0.98,
    4,
    -3,
    0.14,
    0.42,
    0,
    [
      ["Driver", -0.46, 1.84],
      ["Passenger", 0.46, 1.84],
      ["Rear seat", 0, 2.82],
    ],
  ],
  [
    "suv",
    "SUV",
    2.38,
    4.35,
    2.08,
    0.72,
    0.85,
    0.98,
    6,
    -1,
    0.22,
    0.46,
    0,
    [
      ["Driver", -0.46, 1.84],
      ["Front passenger", 0.46, 1.84],
      ["Rear passenger", 0.46, 2.89],
      ["Cargo area", 0, 3.86],
    ],
  ],
  [
    "living",
    "Living room",
    6,
    6.6,
    3,
    1.95,
    1.07,
    0.75,
    2,
    -2,
    0.58,
    0.47,
    0,
    [
      ["Sofa", 0, 4.87],
      ["Armchair", -1, 4.87],
      ["Window", 2.51, 3.6],
    ],
  ],
  [
    "suite",
    "Mix suite",
    5.6,
    7,
    3.1,
    1.3,
    1.36,
    1,
    0,
    0,
    0.32,
    0.32,
    0,
    [
      ["CR7 • Measured", 0, 3.25],
      ["Producer", 0, 5.6],
      ["Side desk", 1.94, 3.5],
    ],
  ],
  [
    "grand",
    "Grand hall",
    30,
    46,
    15,
    5,
    4,
    5,
    0,
    0,
    2.4,
    0.74,
    0,
    [
      ["PA • Mirrored pair", 0, 25],
      ["Front row", 0, 10],
      ["Side aisle", -10, 23],
      ["Rear seats", 0, 41],
    ],
  ],
  [
    "mono",
    "Mono room",
    16,
    23,
    8,
    0,
    1.67,
    3,
    0,
    0,
    1.35,
    0.61,
    0,
    [
      ["Center • Measured", 0, 12],
      ["Close up", 0, 5],
      ["Off axis", 5, 11],
      ["Back wall", 0, 21],
    ],
  ],
  [
    "cathedral",
    "Cathedral",
    28,
    68,
    24,
    5.6,
    3,
    7,
    0,
    -1,
    7.3,
    0.98,
    0,
    [
      ["Nave", 0, 30],
      ["Chancel", 0, 12],
      ["Side chapel", 10, 31],
      ["West doors", 0, 63],
    ],
  ],
  [
    "warehouse",
    "Warehouse",
    33,
    54,
    10,
    7,
    3.7,
    5,
    4,
    1,
    3.1,
    0.81,
    0,
    [
      ["Dance floor", 0, 22],
      ["By the stacks", -6, 9],
      ["Loading bay", 13, 36],
      ["Rear wall", 0, 50],
    ],
  ],
].map(
  ([id, name, w, d, h, span, sy, sz, low, high, rt, reflect, rise, seats]) => ({
    id,
    name,
    w,
    d,
    h,
    span,
    sy,
    sz,
    low,
    high,
    rt,
    reflect,
    rise,
    seats,
    auto: ["car", "suv"].includes(id),
  }),
);
// Keep the scene, floor plan and acoustic worker on the same coordinates.
for (const space of rooms) {
  const { w, d, auto, id } = space;
  space.extra = [];
  space.fullRange = ["mono", "grand", "cathedral"].includes(id);
  space.measurement = {
    studio: ["control", "Control room", 0.235, 0.85],
    theatre: ["stage", "Broadcast hall", 0.177, 3],
    suite: ["suite", "CR7", 0.2, 1],
    grand: ["grand", "Mirrored PA", 0.16, 4],
    mono: ["mono", "Mono source", 0.07, 2],
  }[id];
  if (id === "arena") space.bowl = { floor: 0.54, outer: 0.98, rise: 18 };
  if (id === "festival") {
    const width = space.span * 0.63,
      height = 4,
      depth = 30;
    // Align each relay to its main hang, plus 5 ms to preserve front localization.
    space.towers = {
      width,
      height,
      depth,
      delay:
        Math.hypot(space.span - width, space.sy - height, depth - space.sz) /
          343 +
        0.005,
    };
  }
  if (auto) {
    space.span = w / 2 - 0.155;
    space.sy = id === "suv" ? 0.54 : 0.45;
    space.sz = 1.41;
    space.extra.push(
      ["rear", space.span, space.sy, 2.52],
      ["high", w / 2 - 0.14, 1.04, 1.09],
    );
  }
  if (id === "cinema") {
    space.extra.push(["center", 0, space.sy, space.sz]);
    for (let i = 0; i < 5; i++)
      space.extra.push(["side", w / 2 - 0.35, 3.55 + i * 0.43, 6 + i * 4]);
    for (let offset of [2.4, 6.1])
      space.extra.push(["back", offset, 5.5, d - 0.35]);
  }
}
let r,
  mode = 0,
  pitch = 0,
  seat = 0,
  people = 0,
  filter,
  cut,
  late;
const clamp = (v, l, h) => Math.max(l, Math.min(v, h));
const rad = Math.PI / 180;
function speaker() {
  if (room === 0 && mode === 1) return [2, 1.64, 0.72];
  if (room === 0 && mode === 2) return [0, 1.12, 1.62];
  return [r.span, r.sy, r.sz];
}
function bowlHeight(a, b) {
  const radius = Math.hypot((a * 2) / r.w, (b * 2) / r.d - 1);
  return (
    1.67 +
    r.bowl.rise *
      clamp((radius - r.bowl.floor) / (r.bowl.outer - r.bowl.floor), 0, 1)
  );
}
function update() {
  const [span, sy, sz] = speaker();
  const y = r.bowl
    ? bowlHeight(x, z)
    : r.auto
      ? room === 6
        ? 1.19
        : 1.32
      : r.rise
        ? 1.47 + r.rise * clamp(((z - sz - 3) * 12) / (r.d - sz - 5), 0, 11)
        : r.h > 4
          ? 1.67
          : 1.36;
  look(x, y, z, yaw, pitch);
  $("deg").textContent = Math.round(yaw / rad) + "°";
  $("yaw").value = yaw / rad;
  $("yaw").style.setProperty("--fill", (yaw / Math.PI + 1) * 50 + "%");
  const distance = Math.hypot(x, z - sz, y - sy);
  $("dist").textContent = distance.toFixed(1) + " m";
  refreshSignals();
  $("subRow").hidden = r.h <= 4 || r.fullRange;
  if (!fx) $("status").textContent = r.name + " • Ready";
  if (fx) spatialize(span, sy, sz, y, distance);
}
function drawMap() {
  const [span, sy, sz] = speaker();
  const m = $("map").getContext("2d");
  m.clearRect(0, 0, 340, 240);
  m.strokeStyle = "#3e3860";
  m.lineWidth = 2;
  for (let i = 0; i <= 6; i++) {
    m.beginPath();
    m.moveTo(i * 56 + 2, 2);
    m.lineTo(i * 56 + 2, 238);
    m.moveTo(2, i * 39 + 2);
    m.lineTo(338, i * 39 + 2);
    m.stroke();
  }
  if (r.bowl) {
    m.strokeStyle = "#80749d";
    for (let i = 0; i <= 3; i++) {
      let radius = r.bowl.floor + (i * (r.bowl.outer - r.bowl.floor)) / 3;
      m.beginPath();
      m.ellipse(170, 120, 168 * radius, 117 * radius, 0, 0, Math.PI * 2);
      m.stroke();
    }
  }
  speakerMap(m, span, sy, sz);
  m.save();
  m.translate(170 + (x * 336) / r.w, (z * 234) / r.d + 2);
  m.rotate(yaw);
  m.fillStyle = "#9bd9ff40";
  m.beginPath();
  m.moveTo(0, 0);
  m.arc(0, 0, 76, -2.16, -0.98);
  m.fill();
  m.fillStyle = "white";
  m.beginPath();
  m.arc(0, 0, 10, 0, Math.PI * 2);
  m.fill();
  m.restore();
}
let destination,
  vx = 0,
  vz = 0;
function choose(n, instant = false) {
  seat = (n + r.seats.length) % r.seats.length;
  $("seat").value = seat;
  releaseStick();
  keys.clear();
  vx = vz = 0;
  const [, a, b] = r.seats[seat];
  destination = null;
  if (instant || reduceMotion.matches) {
    x = a;
    z = b;
  } else destination = [a, b];
  yaw = r.bowl ? Math.atan2(-a, b - r.sz) : 0;
  pitch = r.bowl
    ? Math.atan2(7 - bowlHeight(a, b), Math.max(30, Math.hypot(a, b - r.sz)))
    : r.auto
      ? -0.12
      : room === 0
        ? -0.085
        : 0;
  update();
}
function select(n) {
  room = n;
  r = rooms[n];
  mode = 0;
  $("cinemaControls").hidden = r.id !== "cinema";
  $("clubControls").hidden = r.id !== "club";
  $("tip").hidden = r.id === "club" || r.id === "cinema" || !!r.towers;
  $("festivalControls").hidden = !r.towers;
  $("festivalBus").value = "full";
  if (r.towers)
    $("delayTime").textContent = Math.round(r.towers.delay * 1000) + " ms";
  $("cinemaBus").value = "full";
  $("title").textContent = r.name;
  $("num").textContent = String(n + 1).padStart(2, "0") + " / " + rooms.length;
  Array.from($("rooms").children).forEach((el, i) => {
    el.classList.toggle("active", i === n);
    el.setAttribute("aria-pressed", i === n);
    if (i === n) el.scrollIntoView({ block: "nearest", inline: "nearest" });
  });
  $("seat").replaceChildren(
    ...r.seats.map(([label], i) => new Option(label, i)),
    new Option("Custom", -1),
  );
  $("seat").lastChild.disabled = true;
  const crowd = r.h > 4;
  $("param").textContent = crowd
    ? "Audience"
    : n === 0
      ? "Monitoring"
      : "Playback";
  $("mode").hidden = crowd;
  $("people").hidden = $("crowd").hidden = !crowd;
  $("mode").replaceChildren(
    ...(n === 0
      ? ["Nearfields", "Main monitors", "Mono cube"]
      : ["Stereo", "Mono", "Bass boost"]
    ).map((v, i) => new Option(v, i)),
  );
  people = crowd ? $("crowd").value / 100 : 0;
  $("people").textContent = $("crowd").value + "%";
  build(r, mode, people);
  choose(0, true);
}
rooms.forEach(({ name }, i) => {
  const btn = document.createElement("button");
  btn.textContent = name;
  btn.dataset.number = String(i + 1).padStart(2, "0");
  btn.onclick = () => select(i);
  $("rooms").append(btn);
});
$("mode").onchange = (e) => {
  mode = +e.target.value;
  build(r, mode, people);
  update();
};
$("crowd").oninput = (e) => {
  people = e.target.value / 100;
  $("people").textContent = e.target.value + "%";
  update();
};
$("crowd").onchange = () => {
  build(r, mode, people);
  update();
};
$("prev").onclick = () => choose(seat - 1);
$("next").onclick = () => choose(seat + 1);
$("seat").onchange = (e) => choose(+e.target.value);
$("reset").onclick = () => choose(0);
$("yaw").oninput = (e) => {
  yaw = e.target.value * rad;
  update();
};
function constrainBowl(a, b) {
  if (!r.bowl) return [a, b];
  const k = Math.max(1, Math.hypot((2 * a) / r.w, (2 * b) / r.d - 1) / 0.955);
  return [a / k, r.d / 2 + (b - r.d / 2) / k];
}
function move(a, b, manual = true) {
  x = clamp(a, -r.w * 0.46, r.w * 0.46);
  z = clamp(b, r.auto ? 1.51 : room === 0 ? 2.77 : r.sz + 0.6, r.d * 0.98);
  [x, z] = constrainBowl(x, z);
  if (manual) $("seat").value = -1;
  update();
}
for (const el of [$("map"), $("view")]) {
  let px, py;
  el.onpointerdown = (e) => {
    el.setPointerCapture(e.pointerId);
    px = e.clientX;
    py = e.clientY;
    el.onpointermove(e);
  };
  el.onpointermove = (e) => {
    if (!el.hasPointerCapture(e.pointerId)) return;
    if (el === $("map")) {
      const b = el.getBoundingClientRect();
      destination = [
        ((e.clientX - b.left) / b.width - 0.5) * r.w,
        clamp(
          ((e.clientY - b.top) / b.height) * r.d,
          r.auto ? 1.51 : room === 0 ? 2.77 : r.sz + 0.6,
          r.d * 0.98,
        ),
      ];
      destination[0] = clamp(destination[0], -r.w * 0.46, r.w * 0.46);
      destination = constrainBowl(...destination);
      $("seat").value = -1;
      if (reduceMotion.matches) {
        move(...destination);
        destination = null;
      }
    } else {
      yaw += 0.005 * (e.clientX - px);
      pitch = clamp(pitch - 0.004 * (e.clientY - py), -1.35, 1.35);
      yaw = Math.atan2(Math.sin(yaw), Math.cos(yaw));
      px = e.clientX;
      py = e.clientY;
      update();
    }
  };
}
$("view").ondblclick = () => {
  yaw = pitch = 0;
  update();
};
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
const keys = new Set();
const stick = $("stick");
let stickX = 0,
  stickY = 0;
function releaseStick() {
  stickX = stickY = 0;
  stick.firstElementChild.style.transform = "";
}
stick.onpointerdown = (e) => {
  stick.setPointerCapture(e.pointerId);
  destination = null;
  stick.onpointermove(e);
};
stick.onpointermove = (e) => {
  if (!stick.hasPointerCapture(e.pointerId)) return;
  const b = stick.getBoundingClientRect();
  const dx = e.clientX - b.left - b.width / 2,
    dy = e.clientY - b.top - b.height / 2;
  const length = Math.max(26, Math.hypot(dx, dy));
  stickX = dx / length;
  stickY = -dy / length;
  stick.firstElementChild.style.transform =
    "translate(" + stickX * 25 + "px," + -stickY * 25 + "px)";
};
stick.onlostpointercapture = releaseStick;

const movementKeys = [
  "w",
  "a",
  "s",
  "d",
  "arrowup",
  "arrowdown",
  "arrowleft",
  "arrowright",
];
window.addEventListener("keydown", (e) => {
  const k = e.key.toLowerCase();
  if (k === "shift") {
    keys.add(k);
    return;
  }
  if (
    e.metaKey ||
    e.ctrlKey ||
    e.altKey ||
    document.querySelector("dialog[open]") ||
    !movementKeys.includes(k)
  )
    return;
  if (e.target.matches("input,select") && k.startsWith("arrow")) return;
  e.preventDefault();
  keys.add(k);
  destination = null;
});
window.addEventListener("keyup", (e) => keys.delete(e.key.toLowerCase()));
function halt() {
  releaseStick();
  keys.clear();
  vx = vz = 0;
  destination = null;
}
window.addEventListener("blur", halt);
document.addEventListener("visibilitychange", halt);
let lastFrame = 0,
  analyser,
  lowAvg = 0,
  hit = 0,
  energy = 0,
  lastHit = -1,
  clock = 0;
const bins = new Uint8Array(512);
function animate(time) {
  requestAnimationFrame(animate);
  const elapsed = (time - lastFrame) / 1000;
  const dt = Math.min(0.09, elapsed);
  lastFrame = time;
  if (document.querySelector("dialog[open]") && keys.size) halt();
  const down = (a, b) => +(keys.has(a) || keys.has(b));
  const right = stickX + down("d", "arrowright") - down("a", "arrowleft");
  const forward = stickY + down("w", "arrowup") - down("s", "arrowdown");
  const speed =
    ((keys.has("shift") ? 2.2 : 1) * clamp(r.d * 0.102, 0.65, 5.7)) /
    Math.max(1, Math.hypot(right, forward));
  const ease = 1 - Math.exp(-dt * 13);
  vx += (speed * (right * Math.cos(yaw) + forward * Math.sin(yaw)) - vx) * ease;
  vz += (speed * (right * Math.sin(yaw) - forward * Math.cos(yaw)) - vz) * ease;
  if (destination) {
    const [a, b] = destination;
    const f = Math.hypot(a - x, b - z) < 0.003 ? 1 : 1 - Math.exp(-dt * 10);
    move(x + f * (a - x), z + f * (b - z), false);
    if (f === 1) destination = null;
  } else if (Math.hypot(vx, vz) > 0.008) move(x + vx * dt, z + vz * dt);
  if (source || energy > 0.005 || hit > 0.005) {
    let level = 0;
    if (source && analyser) {
      analyser.getByteFrequencyData(bins);
      // Detect low-end attacks relative to the recent bass envelope.
      const low = (bins[1] + bins[2] + bins[3] + bins[4]) / 1020;
      lowAvg += (low - lowAvg) * (1 - Math.exp(-dt * 4));
      if (low > 0.18 && low > lowAvg + 0.055 && time - lastHit > 205) {
        hit = clamp((low - lowAvg) * 5, 0.48, 1);
        lastHit = time;
      }
      for (let j = 1; j < 70; j++) level += bins[j] / (69 * 150);
      level = Math.min(1, level);
      clock += dt;
    } else lowAvg = 0;
    energy += (level - energy) * (1 - Math.exp(-dt * 9));
    hit *= Math.exp(-dt * 6.8);
    refreshSignals();
    if (!reduceMotion.matches) window.pulse(clock, hit, energy);
    $("meter").style.setProperty(
      "--level",
      Math.round(10 * Math.min(1, energy * 0.75 + hit * 0.44)) * 10 + "%",
    );
  }
  if (
    r.id === "club" &&
    source &&
    !reduceMotion.matches &&
    $("lighting").value !== "classic"
  ) {
    window.lightShow(
      true,
      Math.min(elapsed, 0.5),
      time === lastHit,
      energy,
      hit,
      $("lighting").value === "fog",
      showState(),
    );
  }
  window.flushScene();
}
function resetLights() {
  window.lightShow(false);
  $("lighting").disabled = reduceMotion.matches;
  $("showOptions").hidden =
    $("lighting").value === "classic" || reduceMotion.matches;
  if (reduceMotion.matches) $("flashes").checked = false;
  $("flashes").disabled = reduceMotion.matches;
}
$("lighting").onchange = resetLights;
$("showOptions").onclick = () => $("showDialog").showModal();
$("operator").onchange = () =>
  ($("showOptions").textContent =
    $("operator").selectedOptions[0].text + " • Settings");
reduceMotion.addEventListener("change", resetLights);
resetLights();
requestAnimationFrame(animate);
$("help").onclick = () => document.querySelector("dialog").showModal();
for (const id of ["dry", "wet"])
  $(id).onclick = () => {
    bypass = id === "dry";
    for (const k of ["dry", "wet"]) {
      $(k).classList.toggle("active", id === k);
      $(k).setAttribute("aria-pressed", id === k);
    }
    update();
  };
function demo() {
  const b = new AudioBuffer({
    numberOfChannels: 2,
    length: 16 * 44100,
    sampleRate: 44100,
  });
  for (let c = 0; c < 2; c++) {
    const data = b.getChannelData(c);
    for (let step = 0; step < 64; step++) {
      const chord = [
        [45, 52, 59, 60, 64],
        [41, 48, 55, 57, 64],
        [48, 55, 59, 62, 67],
        [43, 50, 57, 59, 62],
      ][step >> 4];
      const f =
        6.283185 *
        440 *
        2 ** ((chord[[1, 3, 2, 4, 3, 2, 4, 2][step % 8]] - 69) / 12);
      for (let j = 0; j < 88200; j++) {
        const t = j / 44100;
        let v =
          0.128 *
          Math.sin(f * t + 0.6 * Math.sin(f * t * 2) * Math.exp(-8 * t)) *
          Math.exp(-4 * t) *
          (1 - Math.exp(-200 * t)) *
          (step % 2 === c ? 1 : 0.56);
        if (step % 8 === 0)
          v +=
            0.19 *
            Math.sin(1382 * t * 2 ** ((chord[0] - 69) / 12)) *
            Math.exp(-1.3 * t) *
            (1 - Math.exp(-100 * t));
        if (step % 4 === 0 && t < 0.6)
          v +=
            0.34 *
            Math.sin(308 * t + 17 * (1 - Math.exp(-40 * t))) *
            Math.exp(-9 * t);
        if (j < 11025)
          v +=
            (Math.random() - 0.5) *
            (step % 8 === 4
              ? 0.23 * Math.exp(-21 * t)
              : step % 2
                ? 0.09 * Math.exp(-70 * t)
                : 0);
        data[(step * 11025 + j) % data.length] += v;
      }
    }
  }
  return b;
}
function now() {
  return source ? (ctx.currentTime - start + offset) % buffer.duration : offset;
}
function stop() {
  if (source) {
    offset = now();
    source.stop();
    source.disconnect();
    source = null;
    resetLights();
  }
  refreshSignals();
  $("play").textContent = "▶︎";
  $("play").ariaLabel = "Play";
}
function play() {
  source = ctx.createBufferSource();
  source.buffer = buffer;
  source.loop = true;
  if (!analyser)
    analyser = new AnalyserNode(ctx, {
      fftSize: 1024,
      smoothingTimeConstant: 0.26,
      maxDecibels: -6,
    });
  source.connect(analyser);
  source.connect(original);
  source.connect(bass);
  start = ctx.currentTime;
  source.start(0, offset);
  $("play").textContent = "Ⅱ";
  $("play").ariaLabel = "Pause";
}
async function ready() {
  if (!initializing) {
    $("play").disabled = true;
    $("play").ariaLabel = "Loading audio";
    $("play").textContent = "…";
    initializing = init().finally(() => {
      $("play").disabled = false;
      $("play").ariaLabel = "Play";
      $("play").textContent = "▶︎";
    });
  }
  await initializing;
  await ctx.resume();
}
$("play").onclick = async () => {
  try {
    await ready();
    source ? stop() : play();
  } catch (e) {
    console.error(e);
    alert("Audio could not start. Reload in a modern browser over HTTPS.");
  }
};
$("upload").onclick = () => $("file").click();
$("file").onchange = async (e) => {
  const f = e.target.files[0];
  if (!f) return;
  e.target.value = "";
  try {
    await ready();
    const b = await ctx.decodeAudioData(await f.arrayBuffer());
    if (b.numberOfChannels > 2) throw Error();
    stop();
    offset = 0;
    demoBuffer = null;
    buffer = b;
    if (b.numberOfChannels === 1) {
      buffer = ctx.createBuffer(2, b.length, b.sampleRate);
      for (let i = 0; i < 2; i++) buffer.copyToChannel(b.getChannelData(0), i);
    }
    $("name").textContent = f.name;
    $("type").textContent = "Local track";
    peaks();
  } catch {
    alert("Could not load this file. Try a mono or stereo WAV or MP3.");
  }
};
$("seek").oninput = (e) => {
  const running = !!source;
  stop();
  offset = (e.target.value / 1000) * buffer.duration;
  if (running) play();
};
const wave = $("wave"),
  g = wave.getContext("2d");
let levels = [];
function time(t) {
  return Math.floor(t / 60) + ":" + String(Math.floor(t % 60)).padStart(2, "0");
}
let score, analysisWorker;
function prepareShow() {
  analysisWorker?.terminate();
  score = null;
  const clip = buffer;
  const levels = new Float32Array(Math.ceil(clip.duration * 100));
  const l = clip.getChannelData(0),
    r = clip.getChannelData(1);
  const stride = clip.sampleRate / 100;
  let i = 0;
  function scan() {
    if (clip !== buffer) return;
    const end = Math.min(i + 2000, levels.length);
    for (; i < end; i++) {
      let power = 0;
      for (
        let j = Math.floor(i * stride);
        j < Math.min(l.length, (i + 1) * stride);
        j += 8
      )
        power += l[j] * l[j] + r[j] * r[j];
      levels[i] = Math.sqrt((power * 4) / stride);
    }
    if (i < levels.length) return setTimeout(scan, 0);
    const worker = (analysisWorker = new Worker("show-analysis.js"));
    worker.onmessage = ({ data }) => {
      if (clip === demoBuffer) {
        data.period = 0.5;
        data.offset = 0;
      }
      if (clip === buffer) score = data;
      worker.terminate();
    };
    worker.postMessage(levels, [levels.buffer]);
  }
  scan();
}
function showState() {
  const t = now();
  const style = $("operator").value,
    flash = $("flashes").checked;
  if (!score) return { style, flash };
  const { drops, offset: origin, period, levels, average } = score;
  const loops = Math.floor(
    (ctx.currentTime - start + offset) / buffer.duration,
  );
  const next = drops.find((d) => d > t) ?? Infinity;
  const prior = drops.findLast((d) => d <= t) ?? -Infinity;
  const i = Math.floor(t * 100);
  let mean = 0;
  const a = Math.max(0, i - 60),
    b = Math.min(levels.length, i + 40);
  for (let j = a; j < b; j++) mean += levels[j];
  const relative = mean / (b - a) / Math.max(0.0001, average);
  return {
    style,
    flash,
    grid:
      (t - origin) / period +
      loops * Math.max(4, 4 * Math.round(buffer.duration / period / 4)),
    until: next - t,
    since: t - prior,
    relative,
  };
}

function peaks() {
  prepareShow();
  $("duration").textContent = time(buffer.duration);
  const data = buffer.getChannelData(0);
  levels = Array.from({ length: 500 }, (_, i) => {
    let peak = 0;
    for (
      let j = Math.floor((i * data.length) / 500);
      j < ((i + 1) * data.length) / 500;
      j += Math.max(1, Math.floor(data.length / 200000))
    )
      peak = Math.max(peak, Math.abs(data[j]));
    return peak;
  });
}
function draw() {
  const t = now(),
    p = t / buffer.duration;
  $("elapsed").textContent = time(t);
  $("seek").value = p * 1000;
  if (wave.width !== wave.clientWidth * 2 || wave.height !== 100) {
    wave.width = wave.clientWidth * 2;
    wave.height = 100;
  }
  g.clearRect(0, 0, wave.width, 100);
  for (let i = 0; i < wave.width; i += 10) {
    g.fillStyle = i / wave.width < p ? "#77f5ed" : "#797698";
    const h = 4 + 90 * Math.sqrt(levels[Math.floor((i / wave.width) * 500)]);
    for (let k = 0; k < h / 2; k += 8) {
      g.fillRect(i, 50 + k, 7, 6);
      g.fillRect(i, 42 - k, 7, 6);
    }
  }
}
select(0);
let demoBuffer = demo();
buffer = demoBuffer;
peaks();
draw();
setInterval(draw, 60);
