import { Duration, Effect, Schema } from "effect";
import { Command } from "effect/ui";

import { messages } from "#/config/index.ts";

import { ProfileMessage } from "./profile-message.ts";

/** @hime5 portal.copy-profile.shown-seconds */
const SHOWN_SECONDS = 2;

/** @hime5 portal.copy-profile.shown */
const SHOWN = Duration.seconds(SHOWN_SECONDS);

/**
 * @hime5 portal.copy-profile.copy-profile
 * @stability experimental
 */
export const CopyProfile = Command.make(
  "CopyProfile",
  { args: { markdown: Schema.String } },
  ({ markdown }) =>
    Effect.tryPromise({
      try: () => navigator.clipboard.writeText(markdown),
      catch: () => messages.text("copyProfileFailed"),
    }).pipe(
      Effect.match({
        onSuccess: () =>
          ProfileMessage.CompletedCopyProfile({ text: messages.text("copyProfileCopied") }),
        onFailure: (text) => ProfileMessage.CompletedCopyProfile({ text }),
      }),
    ),
);

/**
 * @hime5 portal.copy-profile.wait-before-clear
 * @stability experimental
 */
export const WaitBeforeClear = Command.make(
  "WaitBeforeClear",
  { args: { turn: Schema.Int } },
  ({ turn }) =>
    Effect.sleep(SHOWN).pipe(Effect.as(ProfileMessage.CompletedWaitBeforeClear({ turn }))),
);
