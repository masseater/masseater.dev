import { Effect } from "effect";

import { correct } from "#/correct-transcript/index.ts";
import { research } from "#/research-leads/index.ts";
import type { runners } from "#/runners.ts";

/** @internal */
export type Assisting = Readonly<
  Pick<Effect.Success<typeof runners>, "correcting" | "researching">
>;

/** @internal */
export const assistWith = ({ correcting, researching }: Assisting): Effect.Effect<void> =>
  Effect.sync(() => {
    correcting(correct(), { onlyIfMissing: true });
    researching(research(), { onlyIfMissing: true });
  });
