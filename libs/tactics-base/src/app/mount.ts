import { Array as Arr, Option, pipe } from "effect";

import { createScreen } from "#/entities/screen/index.ts";
import type { Screen } from "#/entities/screen/index.ts";

import type { Brief } from "./brief.ts";
import type { Target } from "./cast.ts";
import { createControls } from "./controls.ts";
import { createDirector } from "./direct.ts";
import { createFlag } from "./flag.ts";
import type { Flag } from "./flag.ts";
import { runLoop } from "./loop.ts";
import { painter } from "./painter.ts";
import { setUp } from "./set.ts";
import type { Set } from "./set.ts";

const SECOND = 1000;

const targetsOf = ({ world }: Set): readonly Target[] => [
  ...pipe(
    world.members,
    Arr.map(({ target }) => target),
  ),
  ...pipe(
    world.posts,
    Arr.map(({ target }) => target),
  ),
];

type Rehearsal = Readonly<{ brief: Brief; screen: Screen; set: Set; stale: Flag }>;

const perform = ({ brief, screen, set, stale }: Rehearsal): (() => void) => {
  const opened = brief.clock.now();
  const seconds = (): number => (brief.clock.now() - opened) / SECOND;
  const controls = createControls({
    host: set.host,
    camera: set.camera,
    lookout: set.lookout,
    targets: targetsOf(set),
    now: seconds,
    invalidate: stale.raise,
  });
  const still = brief.motion === "reduced";
  const direct = createDirector({ screen, set, still, ...controls });
  const loop = runLoop({
    now: seconds,
    lively: () => controls.focus().status === "selected",
    stale,
    step: (time, tick) => {
      set.world.step({ time, tick, alert: "idle" });
    },
    draw: painter({ screen, set, direct }),
    report: brief.report,
  });
  return () => {
    loop.stop();
    controls.dispose();
  };
};

const start = (host: HTMLElement, brief: Brief, screen: Screen): (() => void) => {
  const began = performance.now();
  const stale = createFlag();
  const stop = perform({ brief, screen, set: setUp(host, brief, screen), stale });
  const resize = new ResizeObserver(stale.raise);
  resize.observe(host);
  brief.report({ event: "ready", setupMillis: performance.now() - began });
  return () => {
    resize.disconnect();
    stop();
    screen.renderer.domElement.remove();
    screen.dispose();
    delete host.dataset["scene"];
  };
};

export const mountBase =
  (host: HTMLElement) =>
  (brief: Brief): (() => void) => {
    const canvas = document.createElement("canvas");
    canvas.setAttribute("aria-hidden", "true");
    host.classList.add("tactics-base");
    host.append(canvas);
    return Option.match(createScreen(canvas), {
      onNone: () => {
        canvas.remove();
        host.dataset["scene"] = "unsupported";
        brief.report({ event: "unsupported" });
        return (): void => {
          delete host.dataset["scene"];
        };
      },
      onSome: (screen) => start(host, brief, screen),
    });
  };
