# Soundroom

[Open Soundroom](https://c05cda.github.io/soundroom/) in a modern browser with WebGL 2, AudioWorklet, WebAssembly and 48 kHz audio support. Use headphones at a comfortable volume. Disable extra surround processing for the most predictable results.

Play the demo or load a local mono or stereo file. Audio stays in the browser. Drag to turn, use WASD, arrows or the map to move, and double-click to face forward.

Hold Shift while moving with WASD or the arrow keys to sprint at 2.2× walking speed. Movement uses continuous acceleration and braking. On touchscreens use the lower-left pad to walk and drag the scene to turn. Floor map and seat changes glide to the selected position. Reduced motion preferences disable automatic glides and music-driven animation. The standing crowds, beams and meters follow the playing track’s bass transients and energy.

## Listening guide

- Try Studio → Nearfields → Mix position, then Theatre → Stalls. These presets use measured rotating binaural room responses. Use Audio to compare Hybrid against Modeled only.
- Moving away from those spots or looking up or down blends into a geometric model. Mix suite uses a second WDR control room (CR7) for stereo balance. Grand hall uses a mirrored left PA measurement to check long decays. Mono room folds stereo down to one measured central speaker to reveal phase cancellation. Start at the first seat in Hybrid mode for each. The other rooms are simulations. D1 and D2 change the directional filters on modeled paths.
- In Car and SUV, the front signal splits between door woofers and high-mounted tweeters, with quieter rear door speakers. Cinema uses a stereo-derived center and delayed stereo signals with an added difference component in the wall surrounds. This is a stereo upmix, not discrete multichannel decoding.
- Change monitors in Studio or set the audience density and mono subwoofer level in the larger venues. Adjust late reverb separately.
- Select an optional headphone EQ preset in Audio. It affects both Original and Room. Keep it off if using separate headphone correction.
- Optional head tracking downloads MediaPipe and a face model, then requests camera access. Look straight ahead when starting. Recenter or stop in Audio. The camera stops when the page is hidden. Video frames stay local.

## Checking playback

In Cinema, use Full room, Screen + sub, and Surrounds only to compare the speaker groups. Surrounds only isolates the delayed wall feeds and suppresses front reflections, bass management output and diffuse reverb. The same-side gain is 0.132 and opposite-side gain is −0.036 per cabinet. A centered signal therefore reaches both walls.

Cabinet lights and floor-map rings show estimated feed activity before propagation and headphone correction. They use post-EQ samples, routing coefficients and the mono subwoofer output. Speakers sharing a feed light together. Icons are cyan for mains, amber for additional speakers and pink for the subwoofer. Original bypasses all virtual speakers.

Standing listeners move with bass hits and seated listeners nod more gently. The system reduced-motion preference disables the character motion and holds active lights steady.

## Signal path

A worker interpolates measured responses and constructs two speaker-to-ear pairs from image sources, including first and perpendicular second reflections, surface losses, directivity, audience and distance filtering. Each model uses nine axial room modes where applicable. Venues with subwoofers use a mono bass crossover. A WebAssembly overlap-save convolver processes sparse 128-sample partitions in an AudioWorklet. The processor crossfades filter banks over eight blocks using shared input history.

Measured rooms use the first 128 ms of the rotating response and a fixed true-stereo convolution tail. Modeled rooms use a damped eight-line feedback delay network. The output shares headphone correction and peak protection. These are listening references with approximate dimensions, speaker responses, crossover and material parameters. The visual rooms are illustrative. Individual ears, headsets and physical speaker levels are not calibrated. Camera tracking estimates rotation only.

See [data sources and licenses](acoustics/NOTICE.md).

## Development

Serve the checked-in assets with `python3 -m http.server 8000` and open http://localhost:8000. Remote hosts require HTTPS.

Run `npm ci`, then `npm run build` to compile scene.js and engine.ts. Run `node test.mjs` to check decay, stereo routing and convolution boundaries. Commit room.js and engine.wasm with their sources. GitHub Pages serves the root of gh-pages.

### Arena and festival

In Arena, walk from the floor into the three-tier bowl or choose one of six listening positions. Listener elevation follows the stands. The model combines steered array sections, floor and roof reflections, scattered returns from the bowl and crowd-dependent decay. This is a simulated venue, not a measured arena response.

In Festival, compare Stage only, Towers only and the combined system. Try Behind delay tower and then At the barrier. Both towers receive the mix continuously and aim downfield. Their electronic delay equals the propagation time from the corresponding main array plus 5 ms. Sound then travels from the tower to your position. The speaker lights indicate signal at the cabinet, so they can be active even where you hear very little of that feed.

### Cathedral and Warehouse

Both are acoustic models. In Cathedral, compare the chancel and the west doors to check how consonants and sustained notes carry through a long stone nave. The model includes scattering from the two rows of columns and targets a 7.3 s empty-room decay. Warehouse uses a lower reflective ceiling, hard side walls, a mono subwoofer feed and a 3.1 s empty-room decay target. Turn up Audience to hear how occupancy shortens the tail.

### Club lighting

Choose **Live show** or **Live show + fog** in Club and open **Auto • Settings** to choose Auto, Underground, Festival, Disco or Cinematic. Fog mode adds occasional CO₂ jets. Strobe and warm blinders require explicit opt-in. After a blackout there is a 40% chance of nine synchronized rig pulses over three seconds, with a shared 28-second cooldown between flash cues. Avoid them if sensitive to flashes. Reduced motion disables the show.

A local worker estimates tempo from 10 ms energy windows and marks sustained returns after quieter passages. The show uses the playback position to anticipate these returns, narrow beams and dip the lights ahead of drops. Four-beat bars are assumed. Timing and drops are estimates, especially for variable tempos. The demo uses its known 120 BPM grid. Lighting has no effect on audio.
