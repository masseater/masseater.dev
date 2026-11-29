import { Array as Arr, Option, pipe } from "effect";

import { createScreen } from "#/entities/screen/index.ts";
import type { Screen } from "#/entities/screen/index.ts";

import type { Brief } from "./brief.ts";
import type { Target } from "./cast.ts";
import { createControls } from "./controls.ts";
import { createFlag } from "./flag.ts";
import { glowOf } from "./focus.ts";
import { runLoop } from "./loop.ts";
import { painter, setUp } from "./painter.ts";
import type { Set } from "./painter.ts";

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

const start = (host: HTMLElement, brief: Brief, screen: Screen): (() => void) => {
  const began = performance.now();
  const set = setUp(host, brief, screen);
  const stale = createFlag();
  const seconds = (): number => brief.clock.now() / SECOND;
  const controls = createControls({
    host,
    camera: set.camera,
    lookout: set.lookout,
    targets: targetsOf(set),
    now: seconds,
    navigate: brief.navigate,
    invalidate: stale.raise,
  });
  const loop = runLoop({
    now: brief.clock.now,
    stale,
    step: (time, tick) => {
      set.world.step({ time, tick, alert: "idle" });
    },
    draw: painter(screen, set, (time) => glowOf(controls.focus(), time)),
    report: brief.report,
  });
  const resize = new ResizeObserver(stale.raise);
  resize.observe(host);
  brief.report({ event: "ready", setupMillis: performance.now() - began });
  return () => {
    resize.disconnect();
    loop.stop();
    controls.dispose();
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
