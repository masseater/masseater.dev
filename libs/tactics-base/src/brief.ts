import type { FacilityKind } from "#/facility/index.ts";

/** @hime5 tactics-base.brief.unit-brief */
export type UnitBrief = Readonly<{
  name: string;
  kind: string;
  description: string;
  href: string;
}>;

/** @hime5 tactics-base.brief.facility-brief */
export type FacilityBrief = Readonly<{
  kind: FacilityKind;
  name: string;
  description: string;
  href: string;
}>;

/** @hime5 tactics-base.brief.base-event */
export type BaseEvent =
  | Readonly<{ event: "unsupported" }>
  | Readonly<{ event: "ready"; setupMillis: number }>
  | Readonly<{ event: "frames"; count: number; meanMillis: number; worstMillis: number }>;

/** @hime5 tactics-base.brief.brief */
export type Brief = Readonly<{
  lead: Readonly<{ name: string; description: string }>;
  units: readonly UnitBrief[];
  facilities: readonly FacilityBrief[];
  clock: Readonly<{ hour: number; now: () => number }>;
  motion: "full" | "reduced";
  report: (event: BaseEvent) => void;
}>;
