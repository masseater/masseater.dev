import { flashAt, notched, quartered } from "#/ease.ts";
import type { Board, Screen } from "#/screen/index.ts";
import type { UnitKind } from "#/unit/index.ts";

import type { Portraits } from "./portrait.ts";

/** @hime5 tactics-base.band.moment */
export type Moment = Readonly<{ age: number; time: number; still: boolean }>;

/** @hime5 tactics-base.band.sitter */
export type Sitter = Readonly<{ kind: UnitKind; accent: string }>;

/** @hime5 tactics-base.band.briefing */
export type Briefing = Readonly<{ slide: number; acts: boolean }>;

/** @hime5 tactics-base.band.rect */
type Rect = Readonly<{ x: number; y: number; width: number; height: number }>;

/** @hime5 tactics-base.band.draft */
export type Draft = Readonly<{ sitter: Sitter; board: Board; moment: Moment }>;

/** @hime5 tactics-base.band.wide */
const WIDE = { x: 0.03, y: 0.03, width: 0.52, height: 0.94 } as const;

/** @hime5 tactics-base.band.tall */
const TALL = { x: 4, y: 0.44, margin: 8, height: 0.55 } as const;

/** @hime5 tactics-base.band.hex */
const HEX = { across: 0.5, along: 0.56, from: 0.04, grow: 0.14, least: 0.6, rest: 0.4 } as const;

/** @hime5 tactics-base.band.bust */
const BUST = { from: 0.12, slide: 0.14, travel: 60, full: 0.18, half: 0.24 } as const;

/** @hime5 tactics-base.band.panel */
const PANEL = {
  from: 0.1,
  slide: 0.2,
  notches: 5,
  edge: 0.59,
  slant: 0.063333,
  over: 2,
  rise: 0.43,
  lean: 8,
} as const;

/** @hime5 tactics-base.band.acts-from */
const ACTS_FROM = 0.5;

/** @hime5 tactics-base.band.half */
const HALF = 2;

/** @hime5 tactics-base.band.on */
const ON = 1;

/** @hime5 tactics-base.band.off */
const OFF = 0;

const frameOf = ({ width, height, wide }: Board): Rect => {
  if (wide) {
    return {
      x: Math.round(width * WIDE.x),
      y: Math.round(height * WIDE.y),
      width: Math.round(width * WIDE.width),
      height: Math.round(height * WIDE.height),
    };
  }
  return {
    x: TALL.x,
    y: Math.round(height * TALL.y),
    width: width - TALL.margin,
    height: Math.round(height * TALL.height),
  };
};

const drawHex = ({ overlay }: Screen, frame: Rect, age: number): void => {
  const reach = Math.round(Math.min(frame.width * HEX.across, frame.height * HEX.along));
  const grown = HEX.least + HEX.rest * quartered((age - HEX.from) / HEX.grow);
  if (age >= HEX.from) {
    overlay.hexB.value.set(
      Math.round(frame.x + frame.width / HALF),
      Math.round(frame.y + frame.height / HALF),
      Math.round(reach * grown),
      ON,
    );
  }
};

const drawPanel = ({ overlay }: Screen, { width, height, wide }: Board, slide: number): void => {
  const edge = Math.round(width * PANEL.edge);
  const rise = Math.round(height * PANEL.rise);
  if (slide > OFF && wide) {
    const away = Math.round((ON - slide) * (width - edge + PANEL.over));
    overlay.panel.value.set(edge + away, PANEL.slant, OFF, ON);
  }
  if (slide > OFF && !wide) {
    const top = Math.round((rise + ON) * slide) - ON - PANEL.lean;
    overlay.panel.value.set(top, PANEL.lean / width, ON, ON);
  }
};

export const createBand = (
  screen: Screen,
  standing: Portraits["standing"],
): ((draft: Draft) => Briefing) => {
  const drawBust = ({ sitter, moment }: Draft, frame: Rect): void => {
    const away = (ON - quartered((moment.age - BUST.from) / BUST.slide)) * BUST.travel;
    if (moment.age >= BUST.from) {
      screen.overlay.tBust.value = standing({ ...sitter, ...moment, size: frame });
      screen.overlay.bustR.value.set(
        frame.x - Math.round(away),
        frame.y,
        frame.width,
        frame.height,
      );
      screen.overlay.bustF.value = flashAt(moment.age, BUST);
    }
  };
  return (draft) => {
    const frame = frameOf(draft.board);
    const slide = notched((draft.moment.age - PANEL.from) / PANEL.slide, PANEL.notches);
    screen.overlay.acc.value.set(draft.sitter.accent);
    drawHex(screen, frame, draft.moment.age);
    drawBust(draft, frame);
    drawPanel(screen, draft.board, slide);
    return { slide, acts: draft.moment.age >= ACTS_FROM };
  };
};
