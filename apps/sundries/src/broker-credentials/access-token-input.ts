import { accessSites } from "@masseater.dev/repositories/access-sites";
import { Schema } from "effect";

/** @hime5 sundries.broker-credentials.access-token-input.site */
const Site = Schema.Literals(accessSites());

/** @hime5 sundries.broker-credentials.access-token-input.access-token-input */
export const AccessTokenInput = Schema.Struct({
  site: Site.annotate({
    description:
      "Host name. Send the token as Authorization: Bearer and call again after expiresAt. If status is login, ask the owner to open loginUrl",
  }),
});
