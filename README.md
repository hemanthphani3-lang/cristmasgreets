# The Christmas Experience

A cinematic, interactive 3D Christmas web experience built with React, TypeScript, Three.js, React Three Fiber, Drei, GSAP, Zustand, and a procedural Web Audio API soundscape.

## Features

- **Personalized Welcome Screen** — Enter your name to personalize captions, gift messages, and Santa's letter.
- **Seamless 69-Second Cinematic Sequence**:
  1. **The Blizzard** — GPU-driven multi-layer snow particle shader sweeping through a moonlit pine forest toward a glowing village.
  2. **Santa's Arrival** — Ornate sleigh with glowing carriage lanterns, stardust trail, and 5 articulated reindeer (including Rudolph).
  3. **Rooftop Landing** — Smooth touchdown along the snowy gable crest beside the brick chimney.
  4. **Down the Chimney** — Santa steps out, grabs his sack, peeks inside, leaps in, and travels down an illuminated brick flue tunnel.
  5. **By the Hearth** — Soft ember-puff landing inside the cozy Alpine living room.
  6. **Under the Tree** — Santa walks across the Nordic rug, places gifts and the Special Letter Box beneath the tree, admires it, and waves goodbye.
  7. **The Grand Reveal** — Smooth pullback revealing the complete living room with falling snow outside the arched window.
- **Interactive Christmas Room** — Clamped damped orbit exploration with clickable Special Letter Box (unfolding parchment letter), 5 unique gift boxes, twinkling tree ornaments & starlight mode switcher, stokeable fireplace flames, swinging stockings, ringing brass bells, Santa's cookies & cocoa, and a snow globe.
- **Procedural Audio Engine** — Winter wind, sleigh bells, chimney whoosh, fireplace crackle, sparkles, and a *Silent Night* celesta music box with mute/volume controls.
- **Controls & Accessibility** — Play/Pause (`Space`), chapter timeline scrubber, Skip Intro, Replay, Mute (`M`), Reduced Motion mode, keyboard navigation, and adaptive mobile quality scaling.

## Getting Started

```bash
npm install
npm run dev
```

To create and preview a production build:

```bash
npm run build
npm run preview
```

## Tech Stack

- **UI & Build**: React 18, TypeScript, Vite, Lucide Icons
- **3D & Shaders**: Three.js, React Three Fiber, Drei, Custom GLSL Shaders & Procedural PBR Canvas Textures
- **Animation & State**: GSAP, Zustand
- **Audio**: Web Audio API Procedural Synthesizer
