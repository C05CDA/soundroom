// Directions use positive yaw to the listener's right. All files are 48 kHz.
let dsp, heap;
const recordings = new Map();
const clip = (x, l, h) => Math.max(l, Math.min(x, h));
function load(name) {
  if (!recordings.has(name))
    recordings.set(
      name,
      fetch("acoustics/" + name + ".pcm").then(async (response) => {
        if (!response.ok) throw Error("Missing recording: " + name);
        const v = new Int16Array(await response.arrayBuffer());
        return Float32Array.from(v, (x) => x / 32768);
      }),
    );
  return recordings.get(name);
}
const angle = 36 / Math.PI;
function interpolate(data, at, offset, n) {
  const a = offset + (Math.floor(at) % 72) * n,
    b = offset + ((Math.floor(at) + 1) % 72) * n;
  const fraction = at - Math.floor(at);
  const v = new Float32Array(n);
  for (let i = 0; i < n; i++)
    v[i] = data[a + i] * (1 - fraction) + data[b + i] * fraction;
  return v;
}
function head(data, az, el) {
  const a = az * angle + 72;
  const e = clip((el * 12) / Math.PI + 6, 0, 12);
  const lo = Math.floor(e),
    hi = Math.min(lo + 1, 12);
  const v = interpolate(data, a, lo * 72 * 512, 512);
  const top = interpolate(data, a, hi * 72 * 512, 512);
  for (let i = 0; i < v.length; i++) v[i] += (e - lo) * (top[i] - v[i]);
  return v;
}
// Reflection coefficients and high-frequency retention for each surface.
const materials = {
  cathedral: [
    [0.76, 0.66],
    [0.67, 0.62],
    [0.74, 0.61],
    [0.71, 0.69],
    [0.84, 0.56],
  ],
  warehouse: [
    [0.78, 0.85],
    [0.69, 0.75],
    [0.79, 0.82],
    [0.72, 0.88],
    [0.67, 0.69],
  ],
  studio: [
    [0.33, 0.47],
    [0.4, 0.62],
    [0.31, 0.38],
    [0.53, 0.39],
    [0.29, 0.34],
  ],
  club: [
    [0.72, 0.8],
    [0.56, 0.7],
    [0.62, 0.65],
    [0.74, 0.81],
    [0.55, 0.62],
  ],
  theatre: [
    [0.56, 0.64],
    [0.53, 0.52],
    [0.35, 0.48],
    [0.48, 0.42],
    [0.69, 0.75],
  ],
  cinema: [
    [0.28, 0.32],
    [0.36, 0.42],
    [0.21, 0.3],
    [0.32, 0.37],
    [0.43, 0.46],
  ],
  arena: [
    [0.66, 0.59],
    [0.64, 0.72],
    [0.53, 0.55],
    [0.59, 0.48],
    [0.77, 0.68],
  ],
  festival: [
    [0, 0],
    [0, 0],
    [0, 0],
    [0.55, 0.36],
    [0, 0],
  ],
  car: [
    [0.72, 0.87],
    [0.79, 0.96],
    [0.41, 0.63],
    [0.39, 0.26],
    [0.42, 0.34],
  ],
  suv: [
    [0.67, 0.88],
    [0.74, 0.95],
    [0.58, 0.71],
    [0.46, 0.31],
    [0.43, 0.37],
  ],
  living: [
    [0.58, 0.64],
    [0.55, 0.68],
    [0.43, 0.46],
    [0.54, 0.48],
    [0.65, 0.78],
  ],
};
function calculate(state, hrir, recording) {
  const { r, x, y, z, yaw, pitch, span, sy, sz, people, mode, blend, profile } =
    state;
  const signals = Array.from({ length: 4 }, () => new Float32Array(65536));
  const parts = new Set();
  function mark(start, len) {
    for (let j = start >> 7; j <= (start + len - 1) >> 7; j++) parts.add(j);
  }
  if (recording && blend > 0) {
    const v = interpolate(recording, 72 - yaw * angle, 0, 6144 * 4);
    const level = blend * r.measurement[2];
    for (let c = 0; c < 4; c++) {
      const offset = Math.round(
        (Math.hypot((c < 2 ? -span : span) - x, z - sz, sy - y) * 48000) / 343,
      );
      for (let j = 0; j < 6144; j++)
        signals[c][offset + j] = v[c * 6144 + j] * level;
      mark(offset, 6144);
    }
  }
  const ref = r.bowl ? 31 : Math.hypot(span, r.seats[0][2] - sz, sy - y);
  const cube = r.id === "studio" && mode === 2;
  const surfaces =
    materials[r.id] ?? materials[r.id === "suite" ? "studio" : "theatre"];
  for (let s = 0; s < 2 && blend < 1; s++) {
    const sx = (2 * s - 1) * span;
    function path(a, b, c, level, bright, order, extra = 0, band = "full") {
      if (!level) return;
      const dx = a - x,
        dy = b - y,
        dz = c - z;
      const dist = Math.max(0.001, Math.hypot(dx, dy, dz));
      const side = dx * Math.cos(yaw) + dz * Math.sin(yaw);
      const front = dx * Math.sin(yaw) - dz * Math.cos(yaw);
      const el = Math.asin(
        clip((dy * Math.cos(pitch) - front * Math.sin(pitch)) / dist, -1, 1),
      );
      const az = Math.atan2(
        side,
        front * Math.cos(pitch) + dy * Math.sin(pitch),
      );
      const v = head(hrir, az, el);
      const start = ((dist + extra) * 48000) / 343;
      const n = Math.floor(start),
        frac = start - n;
      if (n + 320 >= 65536) return;
      const falloff = Math.min(
        1.48,
        ((ref + 0.32) / (dist + 0.32)) ** (r.h > 4 ? 0.67 : 0.91),
      );
      const calibration = r.auto
        ? 0.79
        : r.id === "living"
          ? 0.62
          : r.id === "studio"
            ? 0.84
            : 1;
      const gain =
        calibration *
        (1 - blend) *
        falloff *
        level *
        (profile === "D2" ? 1.1 : 1) *
        (cube || r.id === "mono" ? 0.5 : 0.95);
      // Horizontal toe-in, driver directivity, audience and air absorption.
      const axis =
        r.auto || band === "surround"
          ? Math.atan2(-a, (r.auto ? c : r.d * 0.56) - c)
          : Math.atan2(-sx, r.seats[0][2] - sz);
      const cos = Math.cos(Math.atan2(x - a, z - c) - axis);
      const beam = r.auto ? 0.35 : r.h > 4 ? 0.83 : 0.68;
      const offAxis = 1 - beam * (1 - cos) * 0.5;
      const cutoff =
        (cube ? 7600 : 20100) / (1 + dist * 0.025 + people * dist * 0.014);
      const alpha = 1 - Math.exp((-2 * Math.PI * cutoff) / 48000);
      const hf = bright * offAxis * (order ? 1 - 0.37 * people : 1);
      for (let ear = 0; ear < 2; ear++) {
        const out = signals[2 * s + ear];
        let air = 0,
          low = 0;
        for (let j = 0; j < 319; j++) {
          const sample = j < 256 ? v[ear * 256 + j] : 0;
          air += alpha * (sample - air);
          low += (r.auto ? 0.27 : 0.18) * (air - low);
          // Complementary one-pole split near 2.4 kHz for door and pillar drivers.
          const value =
            gain *
            (band === "woofer"
              ? low
              : band === "tweeter"
                ? hf * (air - low)
                : low + hf * (air - low));
          out[n + j] += (1 - frac) * value;
          out[n + j + 1] += frac * value;
        }
      }
      mark(n, 320);
    }
    const sign = 2 * s - 1;
    if (r.towers && state.mix.towers) {
      // Feed stays active across the field. Coverage falls away off-axis and behind the cabinet.
      const { width, height, depth, delay } = r.towers;
      const dx = x - sign * width,
        dz = z - depth,
        dy = y - height;
      const angle = Math.atan2(dx, dz) + sign * 0.28;
      const pattern =
        0.048 + 0.952 * Math.pow(Math.max(0, Math.cos(angle)), 1.6);
      const aim = Math.atan2(dy, Math.hypot(dx, dz)) + 0.17;
      const level = 0.54 * pattern * Math.max(0.2, Math.cos(aim));
      path(sign * width, height, depth, level, 0.92, 0, delay * 343);
      path(sign * width, -height, depth, level * 0.27, 0.42, 1, delay * 343);
    }
    if (r.towers && !state.mix.screen) continue;
    if (r.bowl) {
      const direct = Math.hypot(sx - x, sy - y, sz - z);
      // Approximate a curved vertical array by three sections, steered to the middle floor.
      for (let j = -1; j <= 1; j++) {
        const elevation = sy + j * 3;
        const reach = Math.hypot(sx - x, elevation - y, sz - z);
        const steering =
          Math.hypot(30, span, sy - 1.67) -
          Math.hypot(30, span, elevation - 1.67);
        const angle = Math.atan2(y - elevation, Math.hypot(x - sx, z - sz));
        const lobe = Math.exp(-4 * (angle + 0.22 - j * 0.23) ** 2);
        // Align low frequencies while allowing some high-frequency interference.
        const relative = reach + steering - direct;
        path(
          sx,
          elevation,
          sz,
          (j === 0 ? 0.78 : 0.17) * (0.5 + 0.5 * lobe),
          0.52 + 0.48 * lobe,
          0,
          direct - reach + 0.15 * relative,
        );
      }
      const occupied = 1 - people * 0.55;
      path(sx, -sy, sz, 0.39 * occupied, 0.54, 1);
      path(sx, 2 * r.h - sy, sz, 0.44, 0.61, 1);
      // Two rings of diffuse returns from the seating decks and the roof fascia.
      for (let ring = 0; ring < 2; ring++)
        for (let i = 0; i < 18; i++) {
          const angle = ((i + ring * 0.5) * Math.PI) / 9;
          const rad = ring ? 0.966 : 0.73;
          const a = Math.sin(angle) * r.w * 0.5 * rad,
            c = r.d * 0.5 * (1 + Math.cos(angle) * rad);
          const b = ring ? 21 : 8;
          const leg = Math.hypot(a - sx, b - sy, c - sz);
          const total = leg + Math.hypot(a - x, b - y, c - z);
          const strength =
            (ring ? 0.063 : 0.09 * occupied) * Math.min(1, 63 / total);
          path(a, b, c, strength, ring ? 0.54 : 0.38, 1, leg);
        }
      continue;
    }
    if (r.auto) {
      path(sx, sy, sz, 0.97, 1, 0, 0, "woofer");
      for (const [type, span, height, depth] of r.extra) {
        if (type === "high")
          path(sign * span, height, depth, 0.89, 1, 0, 0, "tweeter");
        else path(sign * span, height, depth, 0.47, 0.68, 0);
      }
    } else if (r.id === "cinema") {
      // Each surround gets its own side plus a small stereo difference component.
      const { screen, main, center, same, cross } = state.mix;
      if (screen) path(sx, sy, sz, main, 0.94, 0);
      for (const [type, width, height, depth] of r.extra) {
        if (type === "center")
          path(0, height, depth, screen ? center : 0, 0.93, 0);
        else {
          // Stagger arrivals along the walls to avoid a single summed echo.
          const delay =
            type === "side" ? 5.4 + (depth - 6) * 0.19 : 9.2 + width * 0.24;
          path(sign * width, height, depth, same, 0.8, 0, delay, "surround");
          path(-sign * width, height, depth, cross, 0.8, 0, delay, "surround");
        }
      }
    } else path(sx, sy, sz, 1, 1, 0);
    if (!state.mix.screen) continue;
    const mirrors = [
      [-r.w - sx, sy, sz, 0],
      [r.w - sx, sy, sz, 0],
      [sx, sy, -sz, 1],
      [sx, sy, 2 * r.d - sz, 2],
      [sx, -sy, sz, 3],
      [sx, 2 * r.h - sy, sz, 4],
    ];
    const crowd = (1 - people * 0.53) * (r.auto ? 0.62 : 1);
    for (let i = 0; i < 6; i++) {
      const [a, b, c, k] = mirrors[i];
      const [amp, hf] = surfaces[k];
      path(a, b, c, amp * crowd, hf, 1);
      // Second order images across perpendicular surfaces.
      for (let j = i + 1; j < 6; j++) {
        if (i >> 1 === j >> 1) continue;
        const [u, v, w, t] = mirrors[j];
        const [amp2, hf2] = surfaces[t];
        path(
          a + u - sx,
          b + v - sy,
          c + w - sz,
          amp * amp2 * crowd * crowd * 0.64,
          hf * hf2,
          2,
        );
      }
    }
    if (r.id === "cathedral") {
      for (let i = 0; i < 9; i++)
        for (let side of [-1, 1]) {
          const a = side * 7,
            c = ((i + 0.5) * r.d) / 9;
          path(
            a,
            4,
            c,
            0.072 * crowd,
            0.57,
            1,
            Math.hypot(sx - a, sy - 4, sz - c),
          );
        }
    }
    if (r.id === "studio") path(sx, 1.7 - sy, sz, 0.34, 0.86, 1);
    if (r.auto) path(sx, sy, sz - 0.24, 0.37, 0.87, 1);
  }
  // Pack only occupied partitions. Each complex bin stores both ears.
  const data = new Float32Array(parts.size * 1050);
  const base = 2200000 / 4;
  let pos = 0;
  for (const part of parts) {
    data[pos] = part;
    for (let s = 0; s < 2; s++) {
      for (let j = 0; j < 128; j++) {
        heap[base + 2 * j] = signals[2 * s][part * 128 + j];
        heap[base + 2 * j + 1] = signals[2 * s + 1][part * 128 + j];
      }
      heap.fill(0, base + 256, base + 512);
      dsp.fft(2200000, 0);
      data.set(heap.subarray(base, base + 512), pos + 1 + s * 512);
    }
    pos += 1050;
  }
  return data;
}
onmessage = async ({ data }) => {
  try {
    if (data.module) {
      dsp = new WebAssembly.Instance(data.module).exports;
      dsp.setup();
      heap = new Float32Array(dsp.memory.buffer);
      return;
    }
    const [hrir, brir] = await Promise.all([
      load(data.profile),
      data.blend ? load(data.recording) : null,
    ]);
    const kernel = calculate(data, hrir, brir);
    postMessage({ kernel }, [kernel.buffer]);
  } catch (e) {
    postMessage({ error: e.message });
  }
};
