import { Effect, Option } from "effect";

import type { Database } from "#/db/index.server.ts";
import type { StorageFailed } from "#/db/index.ts";
import { latestProfile } from "#/owner-profile/index.server.ts";
import { parseUserMd } from "#/owner-profile/index.ts";
import type { ProfileSection } from "#/owner-profile/index.ts";

/** @hime5 watashi-mcp.manage-memory.profile-document.profile-document */
export type ProfileDocument = Readonly<{
  builtAt: string;
  sections: readonly ProfileSection[];
  sectionsJa: readonly ProfileSection[];
}>;

/** @hime5 watashi-mcp.profile-document.server.empty-profile */
const EMPTY_PROFILE: ProfileDocument = { builtAt: "", sections: [], sectionsJa: [] };

/** @hime5 watashi-mcp.profile-document.server.profile-document */
export const profileDocument: Effect.Effect<ProfileDocument, StorageFailed, Database> =
  latestProfile.pipe(
    Effect.map(
      Option.match({
        onNone: () => EMPTY_PROFILE,
        onSome: (row) => ({
          builtAt: row.builtAt,
          sections: parseUserMd(row.markdown),
          sectionsJa: parseUserMd(row.markdownJa),
        }),
      }),
    ),
  );
