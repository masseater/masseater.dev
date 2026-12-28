import { Access } from "@alchemy.run/cloudflare";
import { artifactHost } from "@r_masseater/artifact-host";
import { japanDatabaseHint, japanPlacement } from "@r_masseater/cloudflare-site/japan";
import { ownerStack } from "@r_masseater/cloudflare-site/owner-stack";
import { tracedStackProps } from "@r_masseater/cloudflare-site/traced-providers";
import { Stack } from "alchemy";
import { Effect } from "effect";

import { APP_NAME, PREFIX, requireAppPrefix } from "./src/app-name.ts";
import { SITE_HOST } from "./src/config/index.ts";
import { ownerEmails } from "./src/owner-emails.ts";

/** @internal */
export default Stack(
  APP_NAME,
  tracedStackProps(),
  Effect.gen(function* stack() {
    const holder = yield* ownerStack;
    const { authDomain } = yield* Access.Organization.ref("ZeroTrust", holder);
    const google = yield* Access.IdentityProvider.ref("Google", holder);
    const { url, mcp } = yield* artifactHost({
      name: `${PREFIX}host`,
      domain: SITE_HOST,
      owners: yield* ownerEmails,
      signIn: { teamDomain: authDomain, identityProviders: [google.identityProviderId] },
      location: japanDatabaseHint(),
      placement: japanPlacement(),
    });
    yield* requireAppPrefix;
    return { url, mcp };
  }),
);
