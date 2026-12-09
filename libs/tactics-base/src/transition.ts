import { LEAVE_AFTER } from "#/leave-base/index.ts";

import type { Focus } from "./focus.ts";
import { OPEN_FOR } from "./opening.ts";

/** @hime5 tactics-base.transition.ticket */
export type Ticket = Readonly<{ next: Focus; passes: boolean }>;

/** @hime5 tactics-base.transition.hour */
export type Hour = Readonly<{ now: number; still: boolean }>;

/** @hime5 tactics-base.transition.due */
export type Due = "follow" | "open" | "return" | "wait";

/** @hime5 tactics-base.transition.hold */
const HOLD = 6;

export const ticketFor = (focus: Focus, { now, still }: Hour): Ticket => {
  if (focus.status === "selected" && still) {
    const next: Focus = { status: "left", target: focus.target, since: now - LEAVE_AFTER };
    return { next, passes: true };
  }
  if (focus.status === "selected") {
    return { next: { status: "leaving", target: focus.target, since: now }, passes: false };
  }
  if (focus.status === "leaving" && now - focus.since >= LEAVE_AFTER) {
    return { next: { ...focus, status: "left" }, passes: true };
  }
  return { next: focus, passes: false };
};

const isOver = (focus: Focus, time: number): boolean =>
  (focus.status === "left" && time - focus.since >= LEAVE_AFTER + HOLD) ||
  (focus.status === "opening" && time - focus.since >= OPEN_FOR);

export const dueOf = (focus: Focus, time: number): Due => {
  if (focus.status === "unseen") {
    return "open";
  }
  if (focus.status === "leaving" && time - focus.since >= LEAVE_AFTER) {
    return "follow";
  }
  if (isOver(focus, time)) {
    return "return";
  }
  return "wait";
};
