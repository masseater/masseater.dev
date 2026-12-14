import "./styles.css";
import { Option } from "effect";

import { createScreen } from "#/screen/index.ts";
import type { Screen } from "#/screen/index.ts";

import type { Brief } from "./brief.ts";
import { createControls } from "./controls.ts";
import { createDirector } from "./direct.ts";
import { createFlag } from "./flag.ts";
import type { Flag } from "./flag.ts";
import { alertOf, isCalm } from "./focus.ts";
import { runLoop } from "./loop.ts";
import { painter } from "./painter.ts";
import { setUp, targetsOf } from "./set.ts";
import type { Set } from "./set.ts";

/** @hime5 tactics-base.mount.second */
const SECOND = 1000;

/** @hime5 tactics-base.mount.frozen */
const FROZEN = 0;

/** @hime5 tactics-base.mount.rehearsal */
type Rehearsal = Readonly<{ brief: Brief; screen: Screen; set: Set; stale: Flag }>;

const timeOf = ({ clock, motion }: Brief): (() => number) => {
  const opened = clock.now();
  if (motion === "reduced") {
    return () => FROZEN;
  }
  return () => (clock.now() - opened) / SECOND;
};

const perform = ({ brief, screen, set, stale }: Rehearsal): (() => void) => {
  const seconds = timeOf(brief);
  const still = brief.motion === "reduced";
  const controls = createControls({
    host: set.host,
    camera: set.camera,
    lookout: set.lookout,
    targets: targetsOf(set),
    now: seconds,
    still,
    invalidate: stale.raise,
  });
  const direct = createDirector({ screen, set, still, ...controls });
  const loop = runLoop({
    now: seconds,
    lively: () => !isCalm(controls.focus()),
    stale,
    step: (time, tick) => {
      set.world.step({ time, tick }, alertOf(controls.focus(), time));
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
  document.fonts.addEventListener("loadingdone", stale.raise);
  brief.report({ event: "ready", setupMillis: performance.now() - began });
  return () => {
    resize.disconnect();
    document.fonts.removeEventListener("loadingdone", stale.raise);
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
