import type { FacilityKind } from "#/entities/facility/index.ts";

export type UnitBrief = Readonly<{
  name: string;
  kind: string;
  description: string;
  href: string;
}>;

export type FacilityBrief = Readonly<{
  kind: FacilityKind;
  name: string;
  description: string;
  href: string;
}>;

export type BaseEvent =
  | Readonly<{ event: "unsupported" }>
  | Readonly<{ event: "ready"; setupMillis: number }>
  | Readonly<{ event: "frames"; count: number; meanMillis: number; worstMillis: number }>;

export type Brief = Readonly<{
  lead: Readonly<{ name: string; description: string }>;
  units: readonly UnitBrief[];
  facilities: readonly FacilityBrief[];
  clock: Readonly<{ hour: number; now: () => number }>;
  motion: "full" | "reduced";
  navigate: (href: string) => void;
  report: (event: BaseEvent) => void;
}>;
