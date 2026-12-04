# ARTIQ Infinite Atelier

Open `creator.html` from the ARTIQ studio or serve the repository root over HTTP.

## Visual engine
- Live perspective-projected 3D-style generative geometry rendered locally on Canvas 2D; drag to orbit, scroll to zoom, Space toggles motion and R resets the camera.
- Parametric families: icosahedral/spherical forms, octahedral, crystal, torus, helix, bloom, Möbius ribbon and wave field.
- Live controls for primary/accent colors, palette collision, surface treatment, speed, scale, complexity, layer count, symmetry, twist/deformation, particle field, background, orbit and camera depth.
- Four authored presets plus randomized Surprise Me; editable parameter values update the scene immediately.
- Export the current artwork as PNG or SVG; save and import a versioned project JSON including camera and full parameter state.
- `Send artwork + music to Media` saves the current PNG and rendered stereo WAV into the shared local Media Convergence library; open `media.html` to preview and bundle them.

## Music engine
- Original procedural Web Audio soundscapes: ambient, pulse, drift, sparks and ritual.
- Adjustable tempo, root note and loop length.
- Render a stereo 44.1 kHz WAV offline in-browser; playback and rendering require browser Web Audio support and a user gesture.
- Live Studio WAV renders are also added to the same local Media Convergence library.

## Attribution and boundaries
- PET selection records creative attribution only. It does not call a companion service or execute a PET in the background.
- The visual renderer is a perspective-projected generative Canvas scene, not CAD/manufacturing geometry or a physically accurate simulation.
- All rendering and audio synthesis happen locally in the browser. No microphone, cloud upload, external media or physical-device control is used.
