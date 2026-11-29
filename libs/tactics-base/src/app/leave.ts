import { LEAVE_AFTER } from "#/features/leave-base/index.ts";

import type { Focus } from "./focus.ts";

export type Ticket = Readonly<{ next: Focus; passes: boolean }>;

export type Hour = Readonly<{ now: number; still: boolean }>;

export type Due = "follow" | "return" | "wait";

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

export const dueOf = (focus: Focus, time: number): Due => {
  if (focus.status === "leaving" && time - focus.since >= LEAVE_AFTER) {
    return "follow";
  }
  if (focus.status === "left" && time - focus.since >= LEAVE_AFTER + HOLD) {
    return "return";
  }
  return "wait";
};
