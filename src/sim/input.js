// Input bits, edge detection, press buffering and double-tap detection. Pure and deterministic.
export const LEFT = 1, RIGHT = 2, UP = 4, DOWN = 8, LIGHT = 16, HEAVY = 32, SPECIAL = 64, ASCEND = 128, GRAB = 256;
export const DIRS = LEFT | RIGHT | UP | DOWN;
export const BUTTONS = [LIGHT, HEAVY, SPECIAL, ASCEND, GRAB];
export const BUFFER = 6;       // frames a press stays live
export const TAP_WINDOW = 13;  // max frames between two taps for a dash

const NEVER = 999;

/** Swap left and right: the same intent seen from the other side of the stage. */
export const mirror = (m) => (m & ~(LEFT | RIGHT)) | (m & LEFT ? RIGHT : 0) | (m & RIGHT ? LEFT : 0);

export class InputBuffer {
  constructor() { this.clear(); this.held = 0; }
  clear() {
    this.age = {}; this.dir = {};
    for (const b of [...BUTTONS, UP]) { this.age[b] = NEVER; this.dir[b] = 0; }
    this.tap = { [LEFT]: NEVER, [RIGHT]: NEVER };
    this.dash = { [LEFT]: NEVER, [RIGHT]: NEVER };
  }
  /** Feed one frame of held state. While `frozen` (hitstop, super freeze) presses register but do not age. */
  push(mask, frozen = false) {
    mask = mask | 0;
    if ((mask & LEFT) && (mask & RIGHT)) mask &= ~(LEFT | RIGHT);
    if ((mask & UP) && (mask & DOWN)) mask &= ~DOWN;
    const edge = mask & ~this.held;
    this.held = mask;
    for (const b of [...BUTTONS, UP]) {
      if (edge & b) { this.age[b] = 0; this.dir[b] = mask & DIRS; }
      else if (!frozen && this.age[b] < NEVER) this.age[b]++;
    }
    for (const d of [LEFT, RIGHT]) {
      if (!frozen) { if (this.tap[d] < NEVER) this.tap[d]++; if (this.dash[d] < NEVER) this.dash[d]++; }
      if (edge & d) {
        if (this.tap[d] <= TAP_WINDOW) { this.dash[d] = 0; this.tap[d] = NEVER; } else this.tap[d] = 0;
        this.tap[d === LEFT ? RIGHT : LEFT] = NEVER;
      }
    }
  }
  pressed(b, within = BUFFER) { return this.age[b] <= within; }
  use(b) { this.age[b] = NEVER; }
  dashed(d) { return this.dash[d] <= BUFFER; }
  useDash(d) { this.dash[d] = NEVER; }
}
