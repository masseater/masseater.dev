import { MathUtils } from "three";
import type { Texture } from "three";

import { flashAt, quartered } from "#/ease.ts";
import { setWipe } from "#/screen/index.ts";
import type { Board, Caption, Screen } from "#/screen/index.ts";

import { phaseAt, TIMES } from "./timeline.ts";

/** @hime5 tactics-base.titles.reel */
export type Reel = Readonly<{
  label: string;
  name: string;
  accent: string;
  board: Board;
  age: number;
  time: number;
}> &
  (
    | Readonly<{ form: "facility"; wipe: number }>
    | Readonly<{
        form: "unit";
        flight: (size: Readonly<{ width: number; height: number }>) => Texture;
      }>
  );

type Visit = Extract<Reel, Readonly<{ form: "facility" }>>;

type Sortie = Extract<Reel, Readonly<{ form: "unit" }>>;

/** @hime5 tactics-base.titles.lettering */
type Lettering = Readonly<{ caption: Caption; x: number; y: number }>;

/** @hime5 tactics-base.titles.spot */
type Spot = "caption" | "centre" | "corner";

/** @hime5 tactics-base.titles.type */
const TYPE = { wide: 2, tall: 1, margin: 30, letter: 8 } as const;

/** @hime5 tactics-base.titles.spots */
const SPOTS = {
  caption: { wide: 22, tall: 12, rise: 0.11, lift: 10 },
  corner: { wide: { x: 16, y: 14 }, tall: { x: 7, y: 8 } },
} as const;

/** @hime5 tactics-base.titles.plate */
const PLATE = { side: 8, top: 4, pad: 14, under: 3 } as const;

/** @hime5 tactics-base.titles.bars */
const BARS = { share: 0.11, grow: 0.15 } as const;

/** @hime5 tactics-base.titles.flash */
const FLASH = { ground: 0.06, strong: 0.7, splash: 0.05, stronger: 0.8 } as const;

/** @hime5 tactics-base.titles.speed */
const SPEED = { from: 0.3, ramp: 0.3 } as const;

/** @hime5 tactics-base.titles.caption */
const CAPTION = { from: 0.25, grow: 0.12, type: 0.37, typing: 0.4, ink: 0.25 } as const;

/** @hime5 tactics-base.titles.splash */
const SPLASH = {
  slant: 0.45,
  enter: 0.2,
  from: { x: -0.5, y: -0.35 },
  exit: 0.6,
  leave: 0.15,
  to: { x: 0.8, y: 0.6 },
  shake: { x: 20, y: 10, beats: 2 },
  full: 0.06,
  half: 0.12,
} as const;

/** @hime5 tactics-base.titles.hex-wipe */
const HEX_WIPE = { x: 0.78, y: 0.72, kind: 0 } as const;

/** @hime5 tactics-base.titles.half */
const HALF = 2;

/** @hime5 tactics-base.titles.on */
const ON = 1;

/** @hime5 tactics-base.titles.off */
const OFF = 0;

const scaleOf = ({ wide }: Board): number => {
  if (wide) {
    return TYPE.wide;
  }
  return TYPE.tall;
};

const cornerOf = ({ wide }: Board, caption: Caption): Readonly<{ x: number; y: number }> => {
  if (wide) {
    return { x: SPOTS.corner.wide.x, y: caption.boxHeight + SPOTS.corner.wide.y };
  }
  return { x: SPOTS.corner.tall.x, y: caption.boxHeight + SPOTS.corner.tall.y };
};

const captionOf = (
  { wide, height }: Board,
  caption: Caption,
): Readonly<{ x: number; y: number }> => {
  const y = caption.boxHeight + Math.round(height * SPOTS.caption.rise) + SPOTS.caption.lift;
  if (wide) {
    return { x: SPOTS.caption.wide, y };
  }
  return { x: SPOTS.caption.tall, y };
};

const letter = (screen: Screen, reel: Reel, spot: Spot): Lettering => {
  const { board } = reel;
  const caption = screen.caption.write({
    label: reel.label,
    name: reel.name,
    maxWidth: board.width - TYPE.margin,
    scale: scaleOf(board),
  });
  if (spot === "caption") {
    return { caption, ...captionOf(board, caption) };
  }
  if (spot === "corner") {
    return { caption, ...cornerOf(board, caption) };
  }
  return {
    caption,
    x: Math.round((board.width - caption.boxWidth) / HALF),
    y: Math.round(board.height / HALF + caption.boxHeight / HALF),
  };
};

const typedAt = ({ lines, width }: Caption, share: number): number => {
  const letters = Math.floor((MathUtils.clamp(share, OFF, ON) * lines * width) / TYPE.letter);
  return Math.min(lines, (letters * TYPE.letter) / Math.max(ON, width));
};

const put = ({ overlay }: Screen, { caption, x, y }: Lettering, typed: number): void => {
  overlay.txtOn.value = ON;
  overlay.txt.value.set(x, y, caption.scale);
  overlay.txtB.value.set(caption.boxWidth, caption.boxHeight);
  overlay.txtN.value.set(caption.lines, Math.max(ON, caption.width), typed);
};

const plate = ({ overlay }: Screen, { caption, x, y }: Lettering, grown: number): void => {
  const left = x - PLATE.side;
  const across = Math.round((caption.boxWidth + PLATE.pad) * grown);
  overlay.plate.value.set(left, y - caption.boxHeight - PLATE.top, left + across, y + PLATE.under);
};

const subtitle = (screen: Screen, reel: Reel): void => {
  const lettering = letter(screen, reel, "caption");
  if (reel.age >= CAPTION.from) {
    plate(screen, lettering, quartered((reel.age - CAPTION.from) / CAPTION.grow));
  }
  if (reel.age >= CAPTION.type) {
    put(screen, lettering, typedAt(lettering.caption, (reel.age - CAPTION.type) / CAPTION.typing));
  }
};

const barsOf = ({ board, age }: Reel): number =>
  Math.round(Math.round(board.height * BARS.share) * quartered(age / BARS.grow));

const ground = (screen: Screen, reel: Reel): void => {
  screen.overlay.lbx.value = barsOf(reel);
  if (reel.age < FLASH.ground) {
    screen.overlay.fl.value = FLASH.strong;
  }
  if (reel.form === "unit") {
    screen.overlay.spd.value = MathUtils.clamp((reel.age - SPEED.from) / SPEED.ramp, OFF, ON);
    return;
  }
  subtitle(screen, reel);
};

const driftOf = ({ board, time }: Reel, since: number): Readonly<{ x: number; y: number }> => {
  const entering = ON - quartered(since / SPLASH.enter);
  const leaving = quartered((since - SPLASH.exit) / SPLASH.leave);
  if (since < SPLASH.enter) {
    return {
      x: entering * board.width * SPLASH.from.x,
      y: entering * board.height * SPLASH.from.y,
    };
  }
  if (since > SPLASH.exit) {
    return { x: leaving * board.width * SPLASH.to.x, y: leaving * board.height * SPLASH.to.y };
  }
  return {
    x: Math.floor(time * SPLASH.shake.x) % SPLASH.shake.beats,
    y: Math.floor(time * SPLASH.shake.y) % SPLASH.shake.beats,
  };
};

const fly = ({ overlay }: Screen, reel: Sortie, since: number): void => {
  const drift = driftOf(reel, since);
  overlay.splash.value = ON;
  overlay.rowK.value = SPLASH.slant;
  overlay.tBust.value = reel.flight(reel.board);
  overlay.bustR.value.set(
    Math.round(drift.x),
    Math.round(drift.y),
    reel.board.width,
    reel.board.height,
  );
  overlay.bustF.value = flashAt(since, SPLASH);
};

const soar = (screen: Screen, reel: Sortie): void => {
  const since = reel.age - TIMES.unit.splash;
  const lettering = letter(screen, reel, "corner");
  fly(screen, reel, since);
  if (since < FLASH.splash) {
    screen.overlay.fl.value = FLASH.stronger;
  }
  put(screen, lettering, lettering.caption.lines);
};

const splash = (screen: Screen, reel: Reel): void => {
  if (reel.form === "unit") {
    soar(screen, reel);
  }
};

const progressOf = ({ form, age }: Reel): number =>
  (age - TIMES[form].wipeout) / (TIMES[form].ink - TIMES[form].wipeout);

const shutter = (screen: Screen, reel: Visit): void => {
  const { board } = reel;
  const centre = { x: board.width / HALF, y: board.height / HALF };
  screen.overlay.lbx.value = Math.round(board.height * BARS.share);
  subtitle(screen, reel);
  setWipe(screen.overlay, board, {
    progress: progressOf(reel),
    inverted: false,
    ...centre,
    kind: reel.wipe,
  });
};

const wipeOut = (screen: Screen, reel: Reel): void => {
  const { board } = reel;
  if (reel.form === "facility") {
    shutter(screen, reel);
    return;
  }
  soar(screen, reel);
  setWipe(screen.overlay, board, {
    progress: progressOf(reel),
    inverted: false,
    x: board.width * HEX_WIPE.x,
    y: board.height * HEX_WIPE.y,
    kind: HEX_WIPE.kind,
  });
};

const wipeOf = (reel: Reel): number => {
  if (reel.form === "facility") {
    return reel.wipe;
  }
  return HEX_WIPE.kind;
};

const ink = (screen: Screen, reel: Reel): void => {
  const { board, form } = reel;
  const centre = { x: board.width / HALF, y: board.height / HALF };
  const lettering = letter(screen, reel, "centre");
  const typed = ((reel.age - TIMES[form].ink) / CAPTION.ink) * lettering.caption.lines;
  setWipe(screen.overlay, board, { progress: ON, inverted: false, ...centre, kind: wipeOf(reel) });
  screen.overlay.txtTop.value = ON;
  if (form === "facility") {
    plate(screen, lettering, ON);
  }
  put(screen, lettering, Math.min(lettering.caption.lines, typed));
};

/** @hime5 tactics-base.titles.scenes */
const SCENES = { ground, splash, wipeout: wipeOut, ink } as const;

export const drawTitles = (screen: Screen, reel: Reel): void => {
  screen.overlay.acc.value.set(reel.accent);
  SCENES[phaseAt(reel.form, reel.age)](screen, reel);
};
