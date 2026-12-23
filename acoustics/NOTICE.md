# Acoustic data credits

All recordings are distributed separately from the program code. Each adaptation retains its respective license.

## Directional filters

D1.pcm and D2.pcm are adaptations of SADIE II, copyright 2018 University of York, [Apache License 2.0](Apache-2.0.txt). See [the project](https://www.york.ac.uk/sadie-project/database.html) and [Armstrong et al., 2018](https://doi.org/10.3390/app8112029). The [SOFA source files](https://sofacoustics.org/data/database/sadie/) are D1_48K_24bit_256tap_FIR_SOFA.sofa and D2_48K_24bit_256tap_FIR_SOFA.sofa. Changes include subsampling to a 5° × 15° grid, changing the azimuth convention, gain scaling and conversion to signed 16-bit little-endian PCM.

## Room measurements

The control and stage PCM files, including their late tails, are adapted from P. Stade, B. Bernschuetz and M. Ruehl (2012), [A Spatial Audio Impulse Response Compilation Captured at the WDR Broadcast Studios](https://sofacoustics.org/data/database/thk/). Original recordings and adapted PCM files are licensed under [Creative Commons Attribution-ShareAlike 3.0 Unported](https://creativecommons.org/licenses/by-sa/3.0/).

The files BRIR_CR1_KU_ROTM_L.sofa and BRIR_CR1_KU_ROTM_R.sofa provide the control room. BRIR_SBS_KU_ROTM_PAL.sofa and BRIR_SBS_KU_ROTM_PAR.sofa provide the broadcast hall. Changes include sampling rotations at 5° intervals, combining speaker pairs, gain scaling, signed 16-bit conversion and separation into rotating early responses and a forward-facing late response truncated at one second.

The suite, grand and mono PCM files and their tails are adaptations of the same WDR collection under the same [CC BY-SA 3.0 license](https://creativecommons.org/licenses/by-sa/3.0/). They also use 5° rotations, gain scaling, signed 16-bit conversion and the split at 128 ms, retaining the remaining forward-facing samples to the end of each recording.

- Mix suite uses BRIR_CR7_KU_ROTM_L.sofa and BRIR_CR7_KU_ROTM_R.sofa.
- Grand hall uses BRIR_LBS_KU_ROTM_PAL.sofa. Its synthetic right channel reverses yaw and exchanges ears. The stereo pair assumes symmetry.
- Mono room uses BRIR_SBS_KU_ROTM_SBC.sofa for both inputs after stereo downmix.

The room geometry, listener distances, audience effects and illustrations are approximations.

Run `python acoustics/prepare.py /path/to/sofa/files` from the repository root with NumPy and h5py to regenerate the PCM files.

## Headphones

The filters in profiles.json are reformatted from the [AutoEq parametric EQ results](https://github.com/jaakkopasanen/AutoEq/tree/master/results/oratory1990/over-ear) based on measurements by oratory1990. Copyright 2018–2022 Jaakko Pasanen, [MIT license](AutoEq-LICENSE). No raw headphone measurements are included.

## Optional camera tracking

[MediaPipe Face Landmarker](https://ai.google.dev/edge/mediapipe/solutions/vision/face_landmarker/web_js) is loaded on demand from jsDelivr and Google. It runs locally in the browser.
