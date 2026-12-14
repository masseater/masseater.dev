import type { LocalizedText } from "@masseater.dev/plover";

import { STAFF_ROLE } from "#/catalog/index.ts";
import type { StaffRole } from "#/catalog/index.ts";
import { messages } from "#/messages.ts";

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

/** @stability experimental */
export const staffRoleLabel = (role: StaffRole): LocalizedText => {
  if (role === STAFF_ROLE.audio) {
    return messages.text("roleAudio");
  }
  if (role === STAFF_ROLE.video) {
    return messages.text("roleVideo");
  }
  return messages.text("roleOther");
};
