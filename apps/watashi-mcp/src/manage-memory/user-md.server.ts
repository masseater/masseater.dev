import { profileMarkdown } from "@masseater.dev/user-md";
import { Array as Arr, Effect, Option, pipe } from "effect";

import type { Database } from "#/db/index.server.ts";
import type { StorageFailed } from "#/db/index.ts";
import { latestProfile } from "#/owner-profile/index.server.ts";
import { inScope, parseUserMd, renderUserMd } from "#/owner-profile/index.ts";

/** @hime5 watashi-mcp.profile-document.server.not-built */
const NOT_BUILT = `${profileMarkdown([])}\n\nThe profile has not been built yet.\n`;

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
