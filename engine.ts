// Stereo feedback delay network. First 4096 bytes reserved for audio I/O.
let frame: i32 = 0;
let a: f32 = 0,
  b: f32 = 0,
  c: f32 = 0,
  d: f32 = 0;
function tap(line: i32, offset: i32): usize {
  return 8192 + line * 262144 + ((frame - offset) & 65535) * 4;
}
export function process(
  count: i32,
  size: i32,
  feedback: f32,
  damping: f32,
  mix: f32,
): void {
  for (let i = 0; i < count; i++) {
    let l = load<f32>(4 * i),
      r = load<f32>(2048 + 4 * i);
    a += damping * (load<f32>(tap(0, size)) - a);
    b += damping * (load<f32>(tap(1, (size * 117) / 100 + 1)) - b);
    c += damping * (load<f32>(tap(2, (size * 143) / 100 + 3)) - c);
    d += damping * (load<f32>(tap(3, (size * 167) / 100 + 7)) - d);
    let g = feedback * 0.5;
    store<f32>(tap(0, 0), l + g * (a + b + c + d));
    store<f32>(tap(1, 0), r + g * (a - b + c - d));
    store<f32>(tap(2, 0), g * (a + b - c - d));
    store<f32>(tap(3, 0), g * (a - b - c + d));
    store<f32>(4 * i, l * (1 - mix) + mix * (a + d) * 0.45);
    store<f32>(2048 + 4 * i, r * (1 - mix) + mix * (b + c) * 0.45);
    frame++;
  }
}
