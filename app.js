const $ = (id) => document.getElementById(id);
const rooms = [
  ["Studio", "Nearfield monitors", 0, 0, 0.025, 0.42, 0.76, 0.17],
  ["Living room", "Home stereo", 3, -3, 0.039, 0.64, 0.41, 0.31],
  ["Club", "Full-range PA", 7, -1, 0.064, 0.81, 0.62, 0.44],
];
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
function update() {
  moveHead(x, z, yaw);
  $("deg").textContent = $("yaw").value + "°";
  if (!fx) return;
  const [, , low, high, size, feedback, damping, mix] = rooms[room];
  const set = (p, v) => p.setTargetAtTime(v, ctx.currentTime, 0.018);
  set(original.gain, bypass ? 1 : 0);
  set(processed.gain, bypass ? 0 : 1);
  set(bass.gain, low);
  set(treble.gain, high);
  channels.forEach(({ gain, pan, delay }, i) => {
    const dx = (i ? 1 : -1) * (room === 2 ? 3 : 1.9) - x,
      dz = z + 2.05;
    const dist = Math.hypot(dx, dz),
      angle = Math.atan2(dx, dz) - yaw;
    set(pan.pan, Math.sin(angle));
    set(
      gain.gain,
      Math.min(1.14, 3.8 / (dist + 1)) *
        (0.8 + 0.2 * Math.cos(angle)) *
        10 ** (-low / 40),
    );
    set(delay.delayTime, dist / 343);
  });
  fx.port.postMessage([
    Math.round(size * ctx.sampleRate),
    feedback,
    damping,
    mix + 0.035 * (z - 0.64),
  ]);
}
window.positionListener = (a, b) => {
  x = a;
  z = b;
  update();
};
function reset() {
  yaw = 0;
  $("yaw").value = 0;
  rotateView(0);
  positionListener(0, 0.64);
}
function select(i) {
  room = (i + 3) % 3;
  $("num").textContent = "0" + (room + 1) + " — 03";
  $("title").textContent = rooms[room][0];
  $("desc").textContent = rooms[room][1];
  drawRoom(room);
  reset();
}
$("view").onkeydown = (e) => {
  if (!e.key.startsWith("Arrow")) return;
  e.preventDefault();
  positionListener(
    Math.max(
      -3,
      Math.min(3, x + ({ ArrowRight: 0.2, ArrowLeft: -0.2 }[e.key] || 0)),
    ),
    Math.max(
      -0.92,
      Math.min(
        room === 1 ? 1.17 : 2.55,
        z + ({ ArrowUp: -0.2, ArrowDown: 0.2 }[e.key] || 0),
      ),
    ),
  );
};
$("yaw").oninput = (e) => {
  yaw = (e.target.value * Math.PI) / 180;
  update();
};
$("prev").onclick = () => select(room - 1);
$("next").onclick = () => select(room + 1);
$("left").onclick = () => rotateView(-0.24);
$("right").onclick = () => rotateView(0.24);
$("reset").onclick = reset;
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
  master.connect(ctx.destination);
  $("vol").oninput = () =>
    master.gain.setTargetAtTime($("vol").value / 100, ctx.currentTime, 0.01);
  $("vol").oninput();
  original = ctx.createGain();
  processed = ctx.createGain();
  original.connect(master);
  processed.connect(master);
  bass = new BiquadFilterNode(ctx, { type: "lowshelf", frequency: 180 });
  treble = new BiquadFilterNode(ctx, { type: "highshelf", frequency: 3800 });
  const split = ctx.createChannelSplitter(2);
  bass.connect(treble).connect(split);
  channels = [0, 1].map((i) => {
    const gain = ctx.createGain(),
      pan = ctx.createStereoPanner(),
      delay = ctx.createDelay();
    split.connect(gain, i);
    gain.connect(delay).connect(pan).connect(fx);
    return { gain, pan, delay };
  });
  fx.connect(processed);
  update();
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
    g.fillStyle = i / wave.width < p ? "#ff602c" : "#aaa9a4";
    const h = 4 + 90 * Math.sqrt(levels[Math.floor((i / wave.width) * 500)]);
    g.fillRect(i, 50 - h / 2, 4, h);
  }
}
select(0);
buffer = demo();
peaks();
draw();
setInterval(draw, 60);
