import { artifactHost } from "@r_masseater/artifact-host";
import { japanDatabaseHint, japanPlacement } from "@r_masseater/cloudflare-site/japan";
import { tracedStackProps } from "@r_masseater/cloudflare-site/traced-providers";
import { Stack } from "alchemy";
import { Effect } from "effect";

import { APP_NAME, PREFIX, requireAppPrefix } from "./src/app-name.ts";
import { SITE_HOST } from "./src/config/index.ts";
import { ownerEmails } from "./src/owner-emails.ts";
import { signIn } from "./src/sign-in.ts";

/** @internal */
export default Stack(
  APP_NAME,
  tracedStackProps(),
  Effect.gen(function* stack() {
    const { url, mcp } = yield* artifactHost({
      name: `${PREFIX}host`,
      domain: SITE_HOST,
      owners: yield* ownerEmails,
      signIn: yield* signIn,
      location: japanDatabaseHint(),
      placement: japanPlacement(),
    });
    yield* requireAppPrefix;
    return { url, mcp };
  }),
);
