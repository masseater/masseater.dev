import { Option } from "effect";

import type { Puppet } from "#/avatar/index.ts";
import type { PanelHandle } from "#/control-panel/index.ts";
import type { Director } from "#/drive-avatar/index.ts";
import { Num } from "#/num.ts";

import type { ViewerQuery } from "./query.ts";
import type { Senses } from "./senses.ts";

/** @hime5 utsushimi.loop.loop */
const LOOP = { rate: 60, millis: 1000, hold: 1e-6, minDt: 0.001, maxDt: 0.1, first: 1, span: 2 };

/** @hime5 utsushimi.loop.loop-parts */
export interface LoopParts {
  readonly director: Director;
  readonly puppet: Puppet;
  readonly senses: Senses;
  readonly panel: PanelHandle;
}

const simulate = (parts: LoopParts, seconds: number): void => {
  const { puppet } = parts;
  const frames = Math.round(seconds * LOOP.rate);
  const end = (frames * LOOP.millis) / LOOP.rate;
  const hold = (): void => {
    puppet.render(end, { dt: LOOP.hold, draw: true });
    requestAnimationFrame(hold);
  };
  requestAnimationFrame(() => {
    for (let frame = LOOP.first; frame <= frames; frame += LOOP.first) {
      puppet.step((frame * LOOP.millis) / LOOP.rate, {
        dt: LOOP.first / LOOP.rate,
        draw: frame === frames,
      });
    }
    parts.panel.tick();
    hold();
  });
};

const live = (parts: LoopParts): void => {
  let last = performance.now();
  const frame = (time: number): void => {
    const dt = Num.clamp((time - last) / LOOP.millis, LOOP.minDt, LOOP.maxDt);
    last = time;
    parts.senses.tick(dt);
    parts.puppet.step(time, { dt, draw: true });
    parts.panel.tick();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
};

const follow = (director: Director): void => {
  globalThis.addEventListener("pointermove", (event) => {
    director.inputs.pointAt(
      Num.clamp((event.clientX / innerWidth) * LOOP.span - LOOP.first, -LOOP.first, LOOP.first),
      Num.clamp((event.clientY / innerHeight) * LOOP.span - LOOP.first, -LOOP.first, LOOP.first),
    );
  });
};

const begin = (query: ViewerQuery, parts: LoopParts): void => {
  follow(parts.director);
  Option.match(query.sim, {
    onNone: () => {
      live(parts);
    },
    onSome: (seconds) => {
      for (const [x, y] of Option.toArray(query.pointer)) {
        parts.director.inputs.pointAt(x, y);
      }
      simulate(parts, seconds);
    },
  });
};

/** @hime5 utsushimi.loop.loop-functions */
export const Loop = { begin };
