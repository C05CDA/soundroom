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
  channels,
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
    5.9,
    3.1,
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
    56,
    86,
    24,
    17,
    9,
    10,
    5,
    -3,
    3.7,
    0.84,
    0.83,
    [
      ["Floor", 0, 29],
      ["Side stand", -21, 48],
      ["Upper tier", 5, 78],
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
function update() {
  const [span, sy, sz] = speaker();
  const y = r.auto
    ? room === 6
      ? 1.19
      : 1.32
    : r.rise
      ? 1.47 +
        r.rise * Math.max(0, Math.round(((z - sz - 3) * 12) / (r.d - sz - 5)))
      : r.h > 4
        ? 1.67
        : 1.36;
  look(x, y, z, yaw, pitch);
  $("deg").textContent = Math.round(yaw / rad) + "°";
  $("yaw").value = yaw / rad;
  const distance = Math.hypot(x, z - sz, y - sy);
  $("dist").textContent = distance.toFixed(1) + " m";
  const m = $("map").getContext("2d");
  m.clearRect(0, 0, 340, 240);
  m.strokeStyle = "#49514f";
  m.lineWidth = 2;
  for (let i = 0; i <= 6; i++) {
    m.beginPath();
    m.moveTo(i * 56 + 2, 2);
    m.lineTo(i * 56 + 2, 238);
    m.moveTo(2, i * 39 + 2);
    m.lineTo(338, i * 39 + 2);
    m.stroke();
  }
  m.fillStyle = "#98dcff";
  for (let s of [-1, 1])
    m.fillRect(170 + (s * span * 336) / r.w - 10, (sz * 234) / r.d - 5, 20, 12);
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
  if (fx) spatialize(span, sy, sz, y, distance);
}
function choose(n) {
  seat = (n + r.seats.length) % r.seats.length;
  $("seat").value = seat;
  [, x, z] = r.seats[seat];
  yaw = 0;
  pitch = r.auto ? -0.12 : room === 0 ? -0.085 : 0;
  update();
}
function select(n) {
  room = n;
  r = rooms[n];
  mode = 0;
  $("title").textContent = r.name;
  $("num").textContent = "0" + (n + 1) + " / 09";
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
  choose(0);
}
rooms.forEach(({ name }, i) => {
  const btn = document.createElement("button");
  btn.textContent = name;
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
function move(a, b) {
  x = clamp(a, -r.w * 0.46, r.w * 0.46);
  z = clamp(b, r.auto ? 1.51 : room === 0 ? 2.77 : r.sz + 0.6, r.d * 0.96);
  $("seat").value = -1;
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
      move(
        ((e.clientX - b.left) / b.width - 0.5) * r.w,
        ((e.clientY - b.top) / b.height) * r.d,
      );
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
window.onkeydown = (e) => {
  if (
    e.target.matches("input,select") ||
    e.metaKey ||
    e.ctrlKey ||
    document.querySelector("dialog").open
  )
    return;
  const key = e.key.toLowerCase(),
    a = { a: -1, d: 1, arrowleft: -1, arrowright: 1 }[key] || 0,
    b = { w: 1, s: -1, arrowup: 1, arrowdown: -1 }[key] || 0;
  if (a || b) {
    e.preventDefault();
    let step = r.d * 0.025;
    move(
      x + step * (a * Math.cos(yaw) + b * Math.sin(yaw)),
      z + step * (a * Math.sin(yaw) - b * Math.cos(yaw)),
    );
  }
};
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
async function init() {
  ctx = new AudioContext();
  await ctx.resume();
  await ctx.audioWorklet.addModule("worklet.js");
  const module = await WebAssembly.compile(
    await (await fetch("engine.wasm")).arrayBuffer(),
  );
  fx = new AudioWorkletNode(ctx, "room", {
    processorOptions: module,
    outputChannelCount: [2],
  });
  master = ctx.createGain();
  const guard = new DynamicsCompressorNode(ctx, {
    threshold: -1,
    knee: 0,
    ratio: 20,
    attack: 0.001,
    release: 0.12,
  });
  master.connect(guard).connect(ctx.destination);
  $("vol").oninput = () =>
    master.gain.setTargetAtTime($("vol").value / 100, ctx.currentTime, 0.01);
  $("vol").oninput();
  original = ctx.createGain();
  processed = ctx.createGain();
  original.gain.value = +bypass;
  original.connect(master);
  processed.connect(master);
  bass = new BiquadFilterNode(ctx, { type: "lowshelf", frequency: 180 });
  treble = new BiquadFilterNode(ctx, { type: "highshelf", frequency: 3800 });
  filter = new BiquadFilterNode(ctx, { type: "peaking", Q: 1.35 });
  cut = new BiquadFilterNode(ctx, { type: "highpass", Q: 0.65 });
  const split = ctx.createChannelSplitter(2);
  bass.connect(treble).connect(filter).connect(cut).connect(split);
  late = ctx.createGain();
  fx.connect(late).connect(processed);
  channels = [0, 1].map((i) => {
    const bus = ctx.createGain();
    const feeds = [0, 1].map((j) => {
      const level = ctx.createGain();
      split.connect(level, j);
      level.connect(bus);
      return level;
    });
    const paths = Array.from({ length: 7 }, (_, k) => {
      const gain = ctx.createGain();
      const air = new BiquadFilterNode(ctx, { type: "lowpass", Q: 0.6 });
      const pan = k
        ? ctx.createStereoPanner()
        : new PannerNode(ctx, { panningModel: "HRTF", rolloffFactor: 0 });
      const delay = distanceDelay(bus, air);
      air.connect(gain).connect(pan).connect(processed);
      if (!k) pan.connect(fx);
      return { delay, gain, air, pan };
    });
    return { feeds, paths };
  });
  update();
}
// Crossfade two propagation times to avoid pitch sweeps on seat changes.
function distanceDelay(input, output) {
  const taps = [0, 1].map(() => {
    const tap = ctx.createDelay(),
      volume = ctx.createGain();
    volume.gain.value = 0;
    input.connect(tap).connect(volume).connect(output);
    return { tap, g: volume.gain };
  });
  let active = 0,
    previous = -1;
  return (seconds) => {
    if (Math.abs(seconds - previous) < 0.000001) return;
    previous = seconds;
    const t = ctx.currentTime;
    active = 1 - active;
    taps[active].tap.delayTime.setValueAtTime(seconds, t);
    taps.forEach(({ g }, i) => {
      const current = g.value;
      g.cancelScheduledValues(t);
      g.setValueAtTime(current, t);
      g.linearRampToValueAtTime(+(i === active), t + 0.019);
    });
  };
}
function spatialize(span, sy, sz, y, distance) {
  const set = (param, v) => param.setTargetAtTime(v, ctx.currentTime, 0.022);
  const mono = room === 0 ? mode === 2 : mode === 1;
  const cube = room === 0 && mono,
    main = room === 0 && mode === 1;
  const boundary =
    Math.exp(-(r.w / 2 - Math.abs(x)) / 0.7) + Math.exp(-(r.d - z) / 0.9);
  const low =
    r.low +
    (main ? 3 : cube ? -10 : room !== 0 && mode === 2 ? 5 : 0) +
    boundary * 2.7;
  set(original.gain, bypass ? 1 : 0);
  set(processed.gain, bypass ? 0 : Math.pow(10, -Math.max(low, 0) / 34));
  set(bass.gain, low);
  set(bass.frequency, r.auto ? 114 : 154);
  set(treble.gain, r.high - people * 3 - (cube ? 4 : 0));
  set(filter.frequency, r.auto ? 285 : cube ? 1350 : r.h > 4 ? 390 : 172);
  set(filter.gain, r.auto ? 3.5 : cube ? 4 : r.h > 4 ? -2 : boundary * 2);
  set(
    cut.frequency,
    cube ? 164 : main ? 27 : r.auto ? 62 : room === 0 ? 51 : 32,
  );
  const rt = r.rt * (1 - 0.46 * people);
  const size = clamp(r.d * 0.0022, 0.005, 0.051);
  const decay = Math.min(0.94, Math.pow(0.001, (size * 1.35) / rt));
  fx.port.postMessage([
    Math.round(size * ctx.sampleRate),
    decay,
    0.72 - people * 0.38 - (r.auto ? 0.16 : 0),
    1,
  ]);
  set(
    late.gain,
    r.reflect * (1 - 0.45 * people) * Math.min(1.7, 0.74 + distance / r.d),
  );
  const reference = Math.hypot(span, r.seats[0][2] - sz, sy - y);
  channels.forEach(({ feeds, paths }, i) => {
    feeds.forEach((g, j) => set(g.gain, mono ? 0.5 : +(i === j)));
    const sx = (2 * i - 1) * span;
    // Image sources for both side walls, front, rear, floor and ceiling.
    const images = [
      [sx, sy, sz],
      [-r.w - sx, sy, sz],
      [r.w - sx, sy, sz],
      [sx, sy, -sz],
      [sx, sy, 2 * r.d - sz],
      [sx, -sy, sz],
      [sx, 2 * r.h - sy, sz],
    ];
    paths.forEach(({ delay, gain, air, pan }, k) => {
      const [a, b, c] = images[k],
        dx = a - x,
        dy = b - y,
        dz = c - z;
      const dist = Math.hypot(dx, dy, dz);
      const side = dx * Math.cos(yaw) + dz * Math.sin(yaw);
      const front = dx * Math.sin(yaw) - dz * Math.cos(yaw);
      const absorption =
        room === 5 && k !== 5
          ? 0
          : r.reflect * (1 - people * 0.58) * (k === 5 ? 0.52 : 0.7);
      const level = Math.min(
        1.45,
        Math.pow((reference + 0.45) / (dist + 0.45), 0.78),
      );
      delay(dist / 343);
      set(gain.gain, level * (k ? absorption * 0.68 : 1) * (cube ? 0.4 : 0.67));
      set(
        air.frequency,
        Math.min(
          ctx.sampleRate * 0.46,
          (k ? 8400 - people * 4000 : cube ? 7700 : 22000) / (1 + dist * 0.021),
        ),
      );
      if (k) set(pan.pan, side / dist);
      else {
        set(pan.positionX, side);
        set(pan.positionY, dy * Math.cos(pitch) - front * Math.sin(pitch));
        set(pan.positionZ, -front * Math.cos(pitch) - dy * Math.sin(pitch));
      }
    });
  });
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
  }
  $("play").textContent = "▶︎";
  $("play").ariaLabel = "Play";
}
function play() {
  source = ctx.createBufferSource();
  source.buffer = buffer;
  source.loop = true;
  source.connect(original);
  source.connect(bass);
  start = ctx.currentTime;
  source.start(0, offset);
  $("play").textContent = "Ⅱ";
  $("play").ariaLabel = "Pause";
}
async function ready() {
  initializing ??= init();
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
function peaks() {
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
  wave.width = wave.clientWidth * 2;
  wave.height = 100;
  for (let i = 0; i < wave.width; i += 7) {
    g.fillStyle = i / wave.width < p ? "#9bd9ff" : "#878d89";
    const h = 4 + 90 * Math.sqrt(levels[Math.floor((i / wave.width) * 500)]);
    g.fillRect(i, 50 - h / 2, 4, h);
  }
}
select(0);
buffer = demo();
peaks();
draw();
setInterval(draw, 60);
