# ARTIQ 3D + Music Creator

Open `creator.html` from the ARTIQ studio or serve the repository root over HTTP.

- Interactive rotating geometric artwork is rendered locally with a perspective-projected 3D scene; drag to orbit and scroll to zoom.
- Geometry, palette, rotation and scale are editable.
- Background music is generated procedurally with the Web Audio API after the user presses Play. Mood, tempo, root note and loop length are configurable.
- Export the artwork as SVG, export the music recipe as JSON, or export a combined creator project JSON.
- PET selection adds explicit creative attribution only. It does not invoke a companion service or execute a PET in the background.
- No external media, cloud upload, microphone access, or physical device control is used.

Browser audio may require a user gesture. The music recipe is a portable description of the generated pattern; it is not a rendered WAV recording.
