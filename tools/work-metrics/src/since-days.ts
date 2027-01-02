/** @hime5 work-metrics.output.day */
const DAY = 86_400_000;

export const sinceDays =
  (days: number) =>
  (now: number): number =>
    now - days * DAY;
