# Soundroom

Headphone mix referencing in three interactive spaces. Play the synthesized demo or load a local mono or stereo file. Move on the floor, adjust head angle and compare Original with Room.

Web Audio handles playback, EQ, distance delays and stereo panning. An AudioWorklet runs a four-line feedback delay network compiled from AssemblyScript to WebAssembly. These are illustrative presets without measured impulse responses or individualized HRTFs. Three.js renders the rooms. Requires WebGL 2 and a secure context (HTTPS or localhost).

Run `python3 -m http.server 8000` and visit http://localhost:8000. Compiled assets are tracked for GitHub Pages from main / root. After editing scene.js or engine.ts run `npm ci && npm run build` and commit the regenerated room.js and engine.wasm.
