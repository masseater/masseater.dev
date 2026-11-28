import { Option, pipe } from "effect";

import type { Director } from "#/features/drive-avatar/index.ts";
import { Num } from "#/shared/lib/num.ts";
import type { Puppet } from "#/widgets/avatar/index.ts";

import type { ViewerQuery } from "./query.ts";
import { Senses } from "./senses.ts";

const LOOP = { rate: 60, millis: 1000, hold: 1e-6, minDt: 0.001, maxDt: 0.1, first: 1, span: 2 };

const simulate = (puppet: Puppet, seconds: number): void => {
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
    hold();
  });
};

const live = (puppet: Puppet, senses: Senses): void => {
  let last = performance.now();
  const frame = (time: number): void => {
    const dt = Num.clamp((time - last) / LOOP.millis, LOOP.minDt, LOOP.maxDt);
    last = time;
    senses.tick(dt);
    puppet.step(time, { dt, draw: true });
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

const begin = (
  query: ViewerQuery,
  parts: { readonly director: Director; readonly puppet: Puppet },
): Senses => {
  const { director, puppet } = parts;
  const senses = new Senses(director);
  pipe(
    query.direction,
    Option.map((direction) => {
      director.look(direction);
      return direction;
    }),
  );
  follow(director);
  Option.match(query.sim, {
    onNone: () => {
      live(puppet, senses);
    },
    onSome: (seconds) => {
      pipe(
        query.pointer,
        Option.map(([x, y]) => {
          director.inputs.pointAt(x, y);
          return x;
        }),
      );
      simulate(puppet, seconds);
    },
  });
  return senses;
};

export const Loop = { begin };
