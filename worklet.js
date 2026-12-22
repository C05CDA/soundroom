class Room extends AudioWorkletProcessor {
  constructor({ processorOptions }) {
    super();
    this.engine = new WebAssembly.Instance(processorOptions).exports;
    this.buf = new Float32Array(this.engine.memory.buffer);
    this.port.onmessage = (e) => (this.settings = e.data);
  }
  process([input], [out]) {
    if (input.length && this.settings) {
      const n = input[0].length;
      this.buf.set(input[0]);
      this.buf.set(input[1] || input[0], 512);
      this.engine.process(n, ...this.settings);
      out[0].set(this.buf.subarray(0, n));
      out[1].set(this.buf.subarray(512, 512 + n));
    }
    return true;
  }
}
registerProcessor("room", Room);
