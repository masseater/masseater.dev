import type { Form } from "#/form.ts";

/** @hime5 tactics-base.timeline.phase */
export type Phase = "ground" | "ink" | "splash" | "wipeout";

/** @hime5 tactics-base.timeline.times */
export const TIMES = {
  unit: { splash: 0.95, wipeout: 1.7, ink: 2.15 },
  facility: { splash: 1.5, wipeout: 1.5, ink: 2.05 },
} as const;

/** @hime5 tactics-base.timeline.leave-after */
export const LEAVE_AFTER = 2.75;

export const phaseAt = (form: Form, age: number): Phase => {
  const { splash, wipeout, ink } = TIMES[form];
  if (age >= ink) {
    return "ink";
  }
  if (age >= wipeout) {
    return "wipeout";
  }
  if (age >= splash) {
    return "splash";
  }
  return "ground";
};
