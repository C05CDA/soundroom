let field,
  worker,
  busy = false,
  pending,
  firstKernel,
  release,
  fail,
  headphoneFilters,
  trim;
let monoGain,
  stereoGain,
  subLevel,
  subDelay,
  subCut,
  axisFilters,
  roomTails,
  sendDelay,
  send,
  exciter,
  profiles = {};
const target = (param, value) =>
  param.setTargetAtTime(value, ctx.currentTime, 0.018);
const biquad = (type, frequency, Q = 0.707) =>
  new BiquadFilterNode(ctx, { type, frequency, Q });
const level = (gain = 0) => new GainNode(ctx, { gain });

async function init() {
  ctx = new AudioContext({ sampleRate: 48000 });
  await ctx.resume();
  if (ctx.sampleRate !== 48000) throw Error("48 kHz audio required");
  await ctx.audioWorklet.addModule("worklet.js");
  const module = await WebAssembly.compile(
    await (await fetch("engine.wasm")).arrayBuffer(),
  );
  const node = (name) =>
    new AudioWorkletNode(ctx, name, {
      processorOptions: module,
      outputChannelCount: [2],
      channelCount: 2,
      channelCountMode: "explicit",
    });
  field = node("binaural");
  const diffuse = node("room");
  master = level($("vol").value / 100);
  const guard = new DynamicsCompressorNode(ctx, {
    threshold: -1,
    knee: 0,
    ratio: 20,
    attack: 0.001,
    release: 0.12,
  });
  trim = level(1);
  headphoneFilters = Array.from({ length: 10 }, () => biquad("peaking", 1000));
  headphoneFilters
    .reduce((bus, f) => bus.connect(f), master.connect(trim))
    .connect(guard)
    .connect(ctx.destination);
  applyHeadphones();
  $("vol").oninput = () => target(master.gain, $("vol").value / 100);
  original = level(+bypass);
  processed = level(+!bypass);
  original.connect(master);
  processed.connect(master);
  bass = biquad("lowshelf", 130);
  treble = biquad("highshelf", 3500);
  filter = biquad("peaking", 370, 1.35);
  cut = biquad("highpass", 42);
  const sum = level(1);
  monoGain = level();
  monoGain.channelCount = 1;
  monoGain.channelCountMode = "explicit";
  stereoGain = level(1);
  bass.connect(monoGain).connect(sum);
  bass.connect(stereoGain).connect(sum);
  axisFilters = Array.from({ length: 9 }, () => biquad("peaking", 90, 7));
  const speakers = axisFilters.reduce(
    (bus, f) => bus.connect(f),
    sum.connect(treble).connect(filter),
  );
  speakers.connect(cut).connect(field).connect(processed);
  subCut = biquad("lowpass", 85);
  subLevel = level();
  subLevel.channelCount = 1;
  subLevel.channelCountMode = "explicit";
  subDelay = ctx.createDelay();
  speakers
    .connect(subCut)
    .connect(subDelay)
    .connect(subLevel)
    .connect(processed);
  connectMeters(cut, subLevel);
  late = level();
  sendDelay = ctx.createDelay();
  send = level(1);
  exciter = biquad("lowpass", 7500);
  cut
    .connect(sendDelay)
    .connect(exciter)
    .connect(send)
    .connect(diffuse)
    .connect(late)
    .connect(processed);
  roomTails = {};
  await Promise.all(
    rooms
      .filter((space) => space.measurement)
      .map(async (space) => {
        const [name] = space.measurement;
        const response = await fetch("acoustics/" + name + "-late.pcm");
        if (!response.ok) throw Error("Decay data unavailable");
        const v = new Int16Array(await response.arrayBuffer());
        const ir = ctx.createBuffer(4, 6144 + v.length / 4, 48000);
        for (let k = 0; k < 4; k++) {
          const ch = ir.getChannelData(k);
          for (let i = 0; i < v.length / 4; i++)
            ch[6144 + i] = v[(k * v.length) / 4 + i] / 32768;
        }
        const tail = new ConvolverNode(ctx, {
          disableNormalization: true,
          buffer: ir,
        });
        const gain = level();
        const propagation = ctx.createDelay();
        propagation.delayTime.value =
          Math.hypot(
            space.span,
            space.seats[0][2] - space.sz,
            space.sy - (space.h > 4 ? 1.67 : 1.36),
          ) / 343;
        propagation.connect(tail).connect(gain).connect(processed);
        roomTails[name] = { gain, propagation, active: false };
      }),
  );
  firstKernel = new Promise((resolve, reject) => {
    release = resolve;
    fail = reject;
  });
  worker = new Worker("impulse-worker.js");
  worker.onmessage = ({ data }) => {
    busy = false;
    if (data.error) {
      $("status").textContent = data.error;
      fail(Error(data.error));
    } else {
      field.port.postMessage(data.kernel, [data.kernel.buffer]);
      release();
    }
    pump();
  };
  worker.onerror = (e) => fail(Error(e.message));
  worker.postMessage({ module });
  fx = diffuse;
  update();
  await firstKernel;
}
function pump() {
  if (busy || !pending) return;
  busy = true;
  worker.postMessage(pending);
  pending = null;
}
function applyHeadphones() {
  const eq = profiles[$("headphones").value];
  if (!headphoneFilters) return;
  target(trim.gain, eq ? 10 ** (eq[0] / 20) : 1);
  headphoneFilters.forEach((f, i) => {
    const [kind, freq, db, q] = eq?.[i + 1] || ["PK", 1000, 0, 1];
    f.type = { PK: "peaking", LSC: "lowshelf", HSC: "highshelf" }[kind];
    target(f.frequency, freq);
    target(f.gain, db);
    target(f.Q, q);
  });
}
function spatialize(span, sy, sz, y, distance) {
  const mono = r.id === "mono" || (room === 0 ? mode === 2 : mode === 1);
  const cube = room === 0 && mono,
    main = room === 0 && mode === 1;
  const [recording, label, scale, zone = 1] = r.measurement || [];
  const deviation =
    Math.hypot(x, z - r.seats[0][2]) / zone +
    Math.max(0, Math.abs(pitch) - 0.1) / 0.8;
  const blend =
    $("rendering").value === "hybrid" && recording && (room !== 0 || !mode)
      ? clamp(1 - deviation, 0, 1)
      : 0;
  const profile = $("head").value;
  $("status").textContent =
    blend === 1
      ? "Measured • " + label
      : blend
        ? "Measured + model"
        : "Spatial model • " + profile;
  const low = r.low + (main ? 3 : cube ? -10 : room && mode === 2 ? 5 : 0);
  target(original.gain, bypass ? 1 : 0);
  target(processed.gain, bypass ? 0 : 10 ** (-Math.max(low, 0) / 32));
  target(stereoGain.gain, +!mono);
  target(monoGain.gain, +mono);
  target(bass.gain, low);
  target(bass.frequency, r.auto ? 110 : 145);
  target(treble.gain, r.high - people * 2.7 - (cube ? 4 : 0));
  target(filter.frequency, r.auto ? 285 : cube ? 1350 : r.h > 4 ? 390 : 172);
  target(filter.gain, r.auto ? 3.5 : cube ? 4 : r.h > 4 ? -2 : 0);
  // Axial modes. Both source and receiver coupling change with position.
  const axes = [
    [r.w, x + r.w / 2, r.w / 2 - span],
    [r.d, z, sz],
    [r.h, y, sy],
  ];
  axisFilters.forEach((f, i) => {
    const [size, receiver, driver] = axes[i % 3];
    const order = 1 + Math.floor(i / 3);
    const freq = (343 * order) / (2 * size);
    const pressure =
      Math.cos((Math.PI * order * receiver) / size) *
      Math.cos((Math.PI * order * driver) / size);
    const weight =
      r.id === "festival" || freq < 21 || freq > 245
        ? 0
        : r.auto
          ? 5.3
          : r.h > 4
            ? 2.1
            : 4.6;
    target(f.frequency, freq);
    target(f.Q, clamp((freq * r.rt) / 2.2, 3, 14));
    target(f.gain, pressure * weight * (1 - blend));
  });
  const mix = routing();
  const hasSub = r.h > 4 && !r.fullRange;
  const crossover = r.id === "cinema" ? 80 : r.id === "club" ? 102 : 88;
  target(
    cut.frequency,
    hasSub
      ? crossover
      : cube
        ? 164
        : main
          ? 27
          : r.auto
            ? 57
            : room === 0
              ? 51
              : 32,
  );
  target(subCut.frequency, crossover);
  const subDistance = Math.hypot(x, z - sz, y - 0.67);
  // The second-order low-pass needs polarity reversal at the crossover.
  target(
    subLevel.gain,
    hasSub && mix.screen
      ? -($("sub").value / 100) *
          clamp((r.seats[0][2] - sz) / subDistance, 0.35, 1.34)
      : 0,
  );
  subDelay.delayTime.setValueAtTime(
    (subDistance + 0.74) / 343,
    ctx.currentTime,
  );
  const rt = r.rt * (1 - (r.bowl ? 0.52 : 0.46) * people);
  const size = clamp(r.d * 0.0022, 0.005, 0.051);
  const decay = Math.min(0.94, Math.pow(0.001, (size * 1.35) / rt));
  fx.port.postMessage([
    Math.round(size * 48000),
    decay,
    0.72 - people * 0.38 - (r.auto ? 0.16 : 0),
    1,
  ]);
  const travel = r.bowl
    ? Math.hypot(Math.abs(x) - span, z - sz, y - sy)
    : distance;
  sendDelay.delayTime.setValueAtTime(travel / 343, ctx.currentTime);
  target(
    exciter.frequency,
    r.bowl ? 5800 - people * 2400 : 9700 - people * 4300,
  );
  const ambience = $("ambience").value / 100;
  target(
    late.gain,
    +mix.screen *
      ambience *
      (1 - blend) *
      r.reflect *
      (1 - 0.45 * people) *
      (r.bowl ? 0.61 : 0.83),
  );
  for (const [name, tail] of Object.entries(roomTails)) {
    const active = name === recording && blend > 0;
    if (active !== tail.active) {
      if (active) cut.connect(tail.propagation);
      else cut.disconnect(tail.propagation);
      tail.active = active;
    }
    target(
      tail.gain.gain,
      active ? blend * scale * ambience * (1 - people * 0.44) : 0,
    );
  }
  pending = {
    mix,
    r,
    x,
    y,
    z,
    yaw,
    pitch,
    span,
    sy,
    sz,
    people,
    mode,
    blend,
    profile,
    recording,
  };
  pump();
}
