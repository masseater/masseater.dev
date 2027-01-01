import { profileMarkdown } from "@masseater.dev/user-md";
import { Array as Arr, Effect, Option, pipe } from "effect";

import type { Database } from "#/db/index.server.ts";
import type { StorageFailed } from "#/db/index.ts";
import { latestProfile } from "#/owner-profile/index.server.ts";
import { inScope, parseUserMd, renderUserMd } from "#/owner-profile/index.ts";
import type { ProfileSection } from "#/owner-profile/index.ts";

/** @hime5 watashi-mcp.profile-document.server.not-built */
const NOT_BUILT = `${profileMarkdown([])}\n\nThe profile has not been built yet.\n`;

/** @hime5 watashi-mcp.manage-memory.profile-document.profile-document */
export type ProfileDocument = Readonly<{
  builtAt: string;
  sections: readonly ProfileSection[];
  sectionsJa: readonly ProfileSection[];
}>;

/** @hime5 watashi-mcp.profile-document.server.empty */
const EMPTY: ProfileDocument = { builtAt: "", sections: [], sectionsJa: [] };

export const userMd = (
  scope: Option.Option<string>,
): Effect.Effect<string, StorageFailed, Database> =>
  latestProfile.pipe(
    Effect.map(
      Option.match({
        onNone: () => NOT_BUILT,
        onSome: (row) => pipe(parseUserMd(row.markdown), Arr.filter(inScope(scope)), renderUserMd),
      }),
    ),
  );

/** @hime5 watashi-mcp.profile-document.server.profile-document */
export const profileDocument: Effect.Effect<ProfileDocument, StorageFailed, Database> =
  latestProfile.pipe(
    Effect.map(
      Option.match({
        onNone: () => EMPTY,
        onSome: (row) => ({
          builtAt: row.builtAt,
          sections: parseUserMd(row.markdown),
          sectionsJa: parseUserMd(row.markdownJa),
        }),
      }),
    ),
  );
