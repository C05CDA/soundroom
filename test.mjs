import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
const wasm = await WebAssembly.compile(await readFile("engine.wasm"));

function impulse(size, feedback) {
  const { memory, process } = new WebAssembly.Instance(wasm).exports;
  const samples = new Float32Array(memory.buffer);
  let first = -1,
    tail = 0,
    stereoDifference = 0;
  for (let n = 0; n < 48000; n += 128) {
    samples.fill(0, 0, 1024);
    if (n === 0) samples[0] = 1;
    process(128, size, feedback, 0.65, 1);
    for (let i = 0; i < 128; i++) {
      const left = samples[i],
        right = samples[i + 512];
      assert(Number.isFinite(left + right));
      if (first === -1 && (left || right)) first = n + i;
      stereoDifference += Math.abs(left - right);
      if (n > 16000) tail += left * left + right * right;
    }
  }
  assert.equal(first, size + 1);
  assert(stereoDifference > 0);
  return tail;
}
assert(impulse(1000, 0.83) > impulse(1000, 0.45));
assert(impulse(2400, 0.83) > 0);
console.log("Impulse timing, stereo diffusion and decay passed.");
const dsp = new WebAssembly.Instance(wasm).exports;
dsp.setup();
const ram = new Float32Array(dsp.memory.buffer);
const base = 4320000 / 4;
for (let i = 0; i < 2; i++) {
  ram[base + 1050 * i] = i;
  for (let s = 0; s < 2; s++) {
    let ptr = base + 1050 * i + 1 + 512 * s;
    ram[ptr + 2 * 127] = 0.25 * (i + 1);
    ram[ptr + 2 * 13 + 1] = 0.17 * (s + 1);
    dsp.fft(ptr * 4, false);
  }
}
for (let n = 0; n < 6; n++) {
  ram.fill(0, 0, 640);
  if (n === 0) ram[3] = 1;
  if (n === 3) ram[512 + 3] = 1;
  dsp.analyze();
  dsp.render(0, 2);
  for (let i = 0; i < 128; i++) {
    assert(Math.abs(ram[i] - (i === 2 ? (n % 3) * 0.25 : 0)) < 1e-5);
    assert(
      Math.abs(
        ram[512 + i] - (i === 16 && n % 3 !== 2 ? (n < 3 ? 0.17 : 0.34) : 0),
      ) < 1e-5,
    );
  }
}
console.log("True stereo convolution and block boundaries passed.");
