import type { Camera, Texture } from "three";

import { flashAt, quartered } from "#/ease.ts";
import type { Board, Screen } from "#/screen/index.ts";

import type { Moment } from "./band.ts";
import type { Viewing } from "./closeup.ts";
import { sight, windowFor } from "./sighting.ts";
import type { Box, Fixture, Sighting } from "./sighting.ts";

/** @hime5 tactics-base.window.showing */
export type Showing = Readonly<{
  fixture: Fixture;
  board: Board;
  moment: Moment;
  camera: Camera;
}>;

/** @hime5 tactics-base.window.frame */
export type Frame = Readonly<{ left: number; top: number; width: number; height: number }>;

/** @hime5 tactics-base.window.opening */
export type Opening = Readonly<{
  shown: boolean;
  acts: boolean;
  frame: Frame;
  corner: Readonly<{ right: number; bottom: number }>;
}>;

/** @hime5 tactics-base.window.plan */
type Plan = Readonly<{ showing: Showing; sighting: Sighting; pane: Box; right: boolean }>;

/** @hime5 tactics-base.window.bracket */
const BRACKET = { gap: 14, close: 0.18, wide: 14, tall: 9, from: 0.12, sweep: 0.5 } as const;

/** @hime5 tactics-base.window.leader */
const LEADER = { from: 0.1, grow: 0.12, least: 0.01, inset: 12 } as const;

/** @hime5 tactics-base.window.pane */
const PANE = { from: 0.22, across: 0.1, least: 0.1, rise: 0.3, up: 0.12, floor: 4 } as const;

/** @hime5 tactics-base.window.monitor */
const MONITOR = { share: 0.4, side: 6, top: 8, full: 0.48, half: 0.54 } as const;

/** @hime5 tactics-base.window.acts-from */
const ACTS_FROM = 0.55;

/** @hime5 tactics-base.window.upper */
const UPPER = 0.4;

/** @hime5 tactics-base.window.half */
const HALF = 2;

/** @hime5 tactics-base.window.on */
const ON = 1;

/** @hime5 tactics-base.window.hidden */
const HIDDEN = -1;

const tickOf = ({ wide }: Board): number => {
  if (wide) {
    return BRACKET.wide;
  }
  return BRACKET.tall;
};

const scanOf = ({ moment }: Showing, { top, bottom }: Box): number => {
  const sweep = (moment.age - BRACKET.from) / BRACKET.sweep;
  if (moment.still || sweep < ON - ON || sweep >= ON) {
    return HIDDEN;
  }
  return Math.round(top - (top - bottom) * sweep);
};

const drawBrackets = ({ overlay }: Screen, { showing, sighting: { box } }: Plan): void => {
  const gap = Math.round(BRACKET.gap * (ON - quartered(showing.moment.age / BRACKET.close)));
  overlay.brk.value.set(box.left - gap, box.bottom - gap, box.right + gap, box.top + gap);
  overlay.brkP.value.set(ON, tickOf(showing.board), scanOf(showing, box));
};

const sideLeader = ({ overlay }: Screen, { sighting: { box }, pane, right }: Plan): void => {
  if (right) {
    overlay.ln.value.set(box.right, box.top, pane.left, pane.top - LEADER.inset);
    return;
  }
  overlay.ln.value.set(box.left, box.top, pane.right - ON, pane.top - LEADER.inset);
};

const dropLeader = ({ overlay }: Screen, { showing, sighting: { box }, pane }: Plan): void => {
  const middle = Math.round((box.left + box.right) / HALF);
  if (pane.bottom > showing.board.height * UPPER) {
    overlay.ln.value.set(middle, box.top, middle, pane.bottom);
    return;
  }
  overlay.ln.value.set(middle, box.bottom, middle, pane.top - ON);
};

const drawLeader = (screen: Screen, plan: Plan): void => {
  const { board, moment } = plan.showing;
  if (moment.age < LEADER.from) {
    return;
  }
  if (board.wide) {
    sideLeader(screen, plan);
  } else {
    dropLeader(screen, plan);
  }
  screen.overlay.lnP.value = Math.max(
    LEADER.least,
    quartered((moment.age - LEADER.from) / LEADER.grow),
  );
};

const drawPane = ({ overlay }: Screen, { showing, pane, right }: Plan): number => {
  const { age } = showing.moment;
  const grown = Math.max(PANE.least, quartered((age - PANE.from) / PANE.across));
  const risen = quartered((age - PANE.rise) / PANE.up);
  const across = Math.round((pane.right - pane.left) * grown);
  const up = Math.max(PANE.floor, Math.round((pane.top - pane.bottom) * risen));
  if (age >= PANE.from && (right || !showing.board.wide)) {
    overlay.win.value.set(pane.left, pane.top - up, pane.left + across, pane.top);
  } else if (age >= PANE.from) {
    overlay.win.value.set(pane.right - across, pane.top - up, pane.right, pane.top);
  }
  return risen;
};

const planOf = (showing: Showing): Plan => {
  const sighting = sight(showing.fixture, showing.board, showing.camera);
  const pane = windowFor(showing.board, sighting);
  const right = pane.left >= (sighting.box.left + sighting.box.right) / HALF;
  return { showing, sighting, pane, right };
};

const openingOf = ({ showing: { board, moment }, pane }: Plan, risen: number): Opening => {
  const up = pane.top - pane.bottom;
  const monitor = Math.round(up * MONITOR.share);
  return {
    shown: risen >= ON,
    acts: risen >= ON && moment.age >= ACTS_FROM,
    frame: {
      left: pane.left * board.dot,
      top: (board.height - (pane.top - MONITOR.top - monitor)) * board.dot,
      width: (pane.right - pane.left) * board.dot,
      height: (up - monitor - MONITOR.top) * board.dot,
    },
    corner: { right: (board.width - pane.right) * board.dot, bottom: pane.bottom * board.dot },
  };
};

export const createWindow = (
  screen: Screen,
  closeUp: (viewing: Viewing) => Texture,
): ((showing: Showing) => Opening) => {
  const drawMonitor = ({ showing: { fixture, moment }, pane }: Plan): void => {
    const height = Math.round((pane.top - pane.bottom) * MONITOR.share);
    const width = pane.right - pane.left - MONITOR.side * HALF;
    const size = { width, height };
    screen.overlay.mon.value = ON;
    screen.overlay.tBust.value = closeUp({ ...fixture, size, time: moment.time });
    screen.overlay.bustR.value.set(
      pane.left + MONITOR.side,
      pane.top - MONITOR.top - height,
      width,
      height,
    );
    screen.overlay.bustF.value = flashAt(moment.age, MONITOR);
  };
  return (showing) => {
    const plan = planOf(showing);
    screen.overlay.acc.value.set(showing.fixture.accent);
    if (plan.sighting.seen) {
      drawBrackets(screen, plan);
      drawLeader(screen, plan);
    }
    const risen = drawPane(screen, plan);
    if (risen >= ON) {
      drawMonitor(plan);
    }
    return openingOf(plan, risen);
  };
};
