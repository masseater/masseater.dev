import { Option } from "effect";

import { createScreen } from "#/entities/screen/index.ts";
import type { Screen } from "#/entities/screen/index.ts";

import type { Brief } from "./brief.ts";
import { runLoop } from "./loop.ts";
import { painter, setUp } from "./painter.ts";

const start = (host: HTMLElement, brief: Brief, screen: Screen): (() => void) => {
  const began = performance.now();
  const set = setUp(brief, screen);
  const loop = runLoop({
    now: brief.clock.now,
    step: (time, tick) => {
      set.world.step({ time, tick, alert: "idle" });
    },
    draw: painter(host, screen, set),
    report: brief.report,
  });
  const resize = new ResizeObserver(loop.invalidate);
  resize.observe(host);
  brief.report({ event: "ready", setupMillis: performance.now() - began });
  return () => {
    resize.disconnect();
    loop.stop();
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
