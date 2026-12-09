import type { StaffRole } from "#/catalog/index.ts";

/** @hime5 med-db.part.named */
export type Named = Readonly<{ id: number; title: string }>;

export type { StaffRole } from "#/catalog/index.ts";

/** @hime5 med-db.part.credit */
export type Credit = Readonly<{ role: StaffRole; person: Readonly<{ id: number; name: string }> }>;

/** @hime5 med-db.part.part-row */
export type PartRow = Readonly<{
  id: number;
  position: number;
  label: string | null;
  bpm: string | null;
  bars: string | null;
  startSec: number | null;
  note: string | null;
  comment: string | null;
  song: Named | null;
  refVideo: Named | null;
  staff: readonly Credit[];
}>;

/** @hime5 med-db.part.staff-role-label */
export const STAFF_ROLE_LABEL: Readonly<Record<StaffRole, string>> = {
  audio: "音",
  video: "映",
  other: "他",
};
