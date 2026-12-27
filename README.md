# Barometer Zero

An original 2.5D fighting game in three.js. Eleven years ago the ocean stood up and walked off. The storms it dropped are asleep on the seabed, and a few people can wear them. Fight as a person, fill your meter, become the weather.

**Play it: https://eva.snakepit.studio**

## Play locally

```
npm start        # http://localhost:5173, no install step, no dependencies
npm test         # combat and AI tests
```

Plain ES modules with three.js vendored, so any static host works.

## What's in it

- **Ten fighters**, each with a human moveset and a storm form: Wick, Marisol, Dr. Imke, Bastian, Sunniva, Static, Grandmother Osei, Voss, Lenka and Brother Ansel.
- **Two Fronts** for every storm form: SURGE hits harder and burns out fast, EYE lasts longer and heals.
- **Four skins** per fighter, which carry over to the storm form.
- **Story** (eleven chapters), **Arcade** (a ladder and an ending per fighter), **Versus** (against the computer, or two players on one machine) and **Training**.
- Seven stages, synthesised music and sound, keyboard, gamepad and touch.

## Controls

| | Player 1 | Player 2 | Gamepad |
|---|---|---|---|
| Move, jump, crouch | WASD | arrows | stick or d-pad, A jumps |
| Light / Heavy / Special | F / G / H | K / L / ; | X / Y / B |
| Grab | R | I | LB |
| Ascend (2 bars) | T | O | RT |
| Super (1 bar) | G+H | L+; | Y+B |

Hold back to block, double tap to dash. Special changes with forward, down and in the air. Pause for the full move list.

## Code

`docs/ARCHITECTURE.md` has the module map. `src/sim` is pure JavaScript with no rendering, so it runs under Node. The cast is data in `src/data/cast.js` and the script is in `src/data/story.js`.

three.js is MIT (`vendor/THREE-LICENSE`). Fonts are under the SIL Open Font License (`vendor/fonts`).
