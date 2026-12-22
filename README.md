# Soundroom

[Open Soundroom](https://c05cda.github.io/soundroom/) in a browser with WebGL 2 and AudioWorklet support. Use headphones at a comfortable volume.

Play the demo or load a local mono or stereo file. Audio stays in the browser. Choose a room, drag the view to turn, and use the floor map, arrow keys or WASD to move. Double-click to face forward. Select Original to compare with the source stereo signal.

- Studio offers nearfields, main monitors and a mono cube.
- Club, Theatre, Cinema, Arena and Festival have adjustable audience density and absorption.
- Car, SUV and Living room offer stereo, mono and bass boost.

## Signal path

Each preset defines dimensions, listener positions, speakers and a frequency response. Direct paths use browser HRTF panners. Six first-order image sources per speaker model early reflections with distance-dependent filtering, delays and stereo panning. An eight-line WebAssembly feedback delay network adds diffuse decay. The outdoor preset suppresses wall and ceiling reflections. Both comparison modes share the output volume and peak protection.

These are simulations. The presets use estimated acoustic parameters, generic head-related filters and simplified geometry. The renderer does not model collisions or acoustic occlusion by individual objects.

## Development

Serve the checked-in assets with `python3 -m http.server 8000` and open http://localhost:8000. Remote hosts require HTTPS.

Run `npm ci`, then `npm run build` to compile scene.js and engine.ts. Run `node test.mjs` to check the WebAssembly impulse response. Commit room.js and engine.wasm with their sources. GitHub Pages serves the root of gh-pages.
