import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
const wasm = await WebAssembly.compile(await readFile("engine.wasm"));

function impulse(size,feedback) {
  const { memory, process } = new WebAssembly.Instance(wasm).exports;
  const samples = new Float32Array(memory.buffer);
  let first = -1, tail = 0, stereoDifference = 0;
  for(let n=0;n<48000;n+=128){
    samples.fill(0,0,1024);
    if(n===0)samples[0]=1;
    process(128,size,feedback,.65,1);
    for(let i=0;i<128;i++){
      const left=samples[i],right=samples[i+512];
      assert(Number.isFinite(left+right));
      if(first===-1 && (left||right))first=n+i;
      stereoDifference+=Math.abs(left-right);
      if(n>16000)tail+=left*left+right*right;
    }
  }
  assert.equal(first,size+1);
  assert(stereoDifference>0);
  return tail;
}
assert(impulse(1000,.83)>impulse(1000,.45));
assert(impulse(2400,.83)>0);
console.log("Impulse timing, stereo diffusion and decay passed.");
