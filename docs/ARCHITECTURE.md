# BAROMETER ZERO: architecture and contract

An original 2.5D fighting game. three.js, plain ES modules, no build step, no runtime deps (import map: `three` -> `./vendor/three.module.min.js`). Node 22 for tests.

Premise: eleven years ago the ocean stood up and left. Storms fell asleep on the seabed and some people can *wear* them. Fight as a human; spend meter to ASCEND into your storm form, picking a Front: SURGE (offence) or EYE (defence). Cast, looks, lore and stages: `src/data/cast.js` (the source of truth, read it first).
**Everything must be original**: no characters, designs, logos, UI motifs, music or lines resembling any existing franchise. No purple/green horned mecha, no NERV-like hexagon UI, no cross explosions.

Visual identity: cel-shaded toy-solid 3D with thick ink outlines (`src/actors/toon.js`), and graphic design borrowed from printed weather charts: isobars, front symbols (triangles/semicircles), barometer dials, broadcast captions, misregistered print. Paper cream #f4ead2, ink #0b0d1a, coral #ff5b45, teal #17a398, signal yellow #ffc93c.

## Units
60 Hz fixed step. Metres. Fight plane z=0, floor y=0, stage x in [-7.5, 7.5]. Humans 1.55-2.0 tall; storm forms ~3.0-3.4 tall. Camera looks toward -z.

## Modules (owner writes ONLY its files)
| Files | Owner |
|---|---|
| `src/sim/*`, `tests/sim*.test.mjs` | SIM: pure JS, no three, no DOM, deterministic (own seeded rng) |
| `src/actors/human.js` + `human/*` | HUMANS |
| `src/actors/form.js` + `forms/*` | FORMS |
| `src/world/*` | WORLD: stages, fx, camera |
| `src/ui/*` | UI: DOM/CSS + canvas overlay |
| `src/audio/*` | AUDIO: WebAudio synthesis only |
| `src/data/*`, `src/core/*`, `src/main.js`, `index.html`, `src/actors/toon.js` | LEAD |

## SIM
```js
import { createFight } from './sim/fight.js';
const fight = createFight({ p1:{id:'wick',front:'surge'}, p2:{id:'voss',front:'eye'}, rounds:2, time:99, seed:1, training:false });
fight.step(in1, in2)  // bitmasks, see src/sim/input.js: LEFT RIGHT UP DOWN LIGHT HEAVY SPECIAL ASCEND GRAB (1,2,4,8,16,32,64,128,256); held state, sim does edge detection + buffering
fight.state = { frame, phase:'intro'|'fight'|'ko'|'roundEnd'|'matchEnd', phaseT, round, timer /*sec*/, wins:[0,0], winner:null|0|1|'draw' (round), matchWinner, superFreeze /*frames left*/, fighters:[f,f], projectiles:[p] }
f = { idx, id, front, x, y, vx, vy, facing /*1 right,-1 left*/, hp, maxHp, meter /*0..300*/, mode:'human'|'form', formTime /*0..1 remaining*/,
      state, t /*frames in state*/, move /*move object or null*/, phase /*attack: 0..1 startup, 1..2 active, 2..3 recovery*/, hitstop, combo, comboDamage, crouching, flash }
state in: intro idle walkF walkB crouch jump dash backdash attack block crouchblock hit crouchhit launch knockdown getup grabbing grabbed ascend revert win lose ko
move = { id, name, kind:'light'|'heavy'|'special'|'super'|'grab', anim, startup, active, recovery, ... }
p = { id, owner, skinOwner, kind, x, y, vx, vy, r, t, life, dir, form:boolean }
fight.events // array refilled each step: { type, ... x, y }
```
Events: `hit{by,on,x,y,power:1|2|3,kind,counter}`, `block{x,y,power}`, `swing{by,power}`, `shoot{by,kind}`, `projHit{kind,x,y}`, `jump{by}`, `land{by}`, `dash{by}`, `grab{by}`, `tech`, `ascend{by,front}`, `revert{by}`, `super{by}`, `guardbreak`, `wallbounce{x,y}`, `ko{on}`, `round{n}`, `fight`, `timeup`, `roundEnd`, `matchEnd`.

Controls design: hold back = block (down-back low). L, H, SPECIAL (neutral / forward / down / air = 4 specials per mode), GRAB, ASCEND (needs 200 meter; human->form). SPECIAL+HEAVY together = super (100 meter; in form it is the cinematic FINAL FRONT). Double tap = dash. Chains L>L>H>special>super. Down+H launches; jump cancel into air combo. Form running out => revert to human.
Move ids: `5L 5LL 5H 6H 2L 2H jL jH S 6S 2S jS X G`, prefixed `f` in form (`f5L` etc).
`anim` names (both rigs must support all): `jab cross kick heavy overhead sweep upper lowpoke airkick airslam cast castup charge spin slam counter teleport grab super`.
Projectile kinds: `lamp kite gear boulder icicle spark fog sunray glass moon` (one per fighter in cast order), plus ground/trap/beam kinds: `gust satellite mudwave chain ballLightning heronmist hourstone stillwater void beam`. 
`src/sim/moves.js` exports `getMoves(id) -> {human:{}, form:{}}` each move having `name`, `input` (display notation e.g. "↓+S") and `desc` for the move list.
`src/sim/ai.js` exports `createAI({level:0..7, seed}) -> { think(fight, idx) -> bitmask }`.

## ACTORS
```js
import { createHuman } from './actors/human.js'; import { createForm } from './actors/form.js';
const a = createHuman(id, skinIndex);  // also createForm(id, skinIndex, front)
a.root            // THREE.Group, feet at origin, modelled facing +x. Rig handles its own facing: call a.update.
a.update(f, dt, time) // f = sim fighter (or minimal {state,t,move,phase,facing,y,mode}); poses procedurally; does NOT set root.position
a.anchor(name)    // 'chest'|'head'|'handR'|'handL' -> world THREE.Vector3
a.setFlash(amount) // 0..1 white hit flash
a.dispose()
```
Facing left must look right too: turn by rotating root around y (model faces the opponent but opened ~25 degrees toward camera +z), not by negative scale. Target < 25 draw calls-ish per human by merging static geometry per bone where practical; < 60 per form.
Skins: palettes in cast.js; `gear` ('none','scarf','cape','visor','widehat') adds an accessory on the human.

## WORLD
```js
import { createStage } from './world/stages.js'; const s = createStage(scene, id); s.update(dt,time,camera); s.dispose(); // includes lights, fog, background
import { createFx } from './world/fx.js'; const fx = createFx(scene); fx.handle(event, fight, actors /*[a0,a1]*/); fx.update(dt,time,fight.state,colors /*[{glow,accent},..]*/); fx.dispose(); // sparks, projectiles, ascension bursts, screen-space-ish speed lines
import { createCamera } from './world/camera.js'; const cam = createCamera(aspect); cam.camera; cam.update(dt, fight.state, events, time); cam.shake(n); cam.setMode('fight'|'intro'|'super'|'ascend'|'ko'|'select', data);
```

## UI
```js
import { createUI } from './ui/ui.js'; const ui = createUI(document.getElementById('ui'), { onSound(name) });
// Each screen returns a promise resolving with the choice; ui.input(btn) feeds menu nav: 'up','down','left','right','ok','back','alt'; player index as 2nd arg.
await ui.title(); // resolves on any key
await ui.menu() -> 'story'|'arcade'|'versus'|'training'|'howto'|'options'
await ui.select({ mode, players:1|2, onPreview(playerIdx, {id, skin, front}) }) -> null | [{id,skin,front},{...}?]
await ui.stageSelect() -> null | stageId
await ui.versus(p1, p2, stageName)            // splash ~2.5 s, skippable
await ui.dialogue([{who:id|null, side:'L'|'R', text, skin?}], {title}) // story cutscene, over live 3D
await ui.chapter({n, title, text}) ; await ui.ending({id, text}) ; await ui.credits()
await ui.result({mode, winner, stats}) -> 'rematch'|'select'|'menu'|'continue'
await ui.pause({moves}) -> 'resume'|'restart'|'quit' ; await ui.options(settings, onChange) ; await ui.howto()
ui.hud.show(p1,p2,{training}); ui.hud.update(state); ui.hud.event(ev); ui.hud.hide()
ui.touch.bitmask() -> number // on-screen touch controls, visible only on coarse pointers during fights
ui.fade(to) -> promise
```
Portraits come from the lead: `portraits[id][skin]` data URLs passed through `ui.setPortraits(map)`; `ui.setPortraits` may be called again as more render. Design for them missing (fallback initial on colour).

## AUDIO
```js
import { createAudio } from './audio/audio.js'; const au = createAudio(); au.unlock(); au.setVolumes({master,music,sfx}); au.music(name|null); au.event(simEvent); au.ui('move'|'ok'|'back'|'start'|'type'); au.intensity(0..1)
```
Music names: `title select harbor lighthouse dredge iceroad rooftop studio standingsea ascend story ending`.
