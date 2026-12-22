// Memory in bytes: stereo I/O at 0 and 2048, filter state at 4096,
// eight circular buffers starting at 8192.
let frame: i32 = 0;
function tap(line: i32, offset: i32): usize {
  return 8192 + line * 262144 + ((frame - offset) & 65535) * 4;
}
// Orthogonal Householder feedback matrix, with frequency-dependent decay.
export function process(
  count: i32,
  size: i32,
  feedback: f32,
  damping: f32,
  wet: f32,
): void {
  for (let i = 0; i < count; i++) {
    const l = load<f32>(4 * i),
      r = load<f32>(2048 + 4 * i);
    let sum: f32 = 0;
    for (let j = 0; j < 8; j++) {
      let ptr = 4096 + j * 4;
      let prev = load<f32>(ptr);
      let len = size + (size * (83 * j + 5 * j * j)) / 1000 + 2 * j + 1;
      let v = prev + damping * (load<f32>(tap(j, len)) - prev);
      store<f32>(ptr, v);
      sum += v;
    }
    let left: f32 = 0,
      right: f32 = 0;
    for (let k = 0; k < 8; k++) {
      let v = load<f32>(4096 + 4 * k);
      let input = k & 1 ? r : l;
      store<f32>(
        tap(k, 0),
        feedback * (v - sum * 0.25) + (k & 2 ? -input : input) * 0.5,
      );
      left += k & 4 ? v : -v;
      right += k & 1 ? v : -v;
    }
    store<f32>(4 * i, wet * left * 0.36);
    store<f32>(2048 + 4 * i, wet * right * 0.36);
    frame++;
  }
}
