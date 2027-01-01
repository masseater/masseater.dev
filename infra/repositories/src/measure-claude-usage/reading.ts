import { Schema } from "effect";

/** @hime5 repositories.reading.window */
const Window = Schema.OptionFromNullOr(
  Schema.Struct({ used: Schema.Finite, resetsAt: Schema.Finite }),
);

/** @hime5 repositories.reading.windows */
export const Windows = Schema.Struct({ fiveHour: Window, sevenDay: Window });

/** @hime5 repositories.reading.reading */
export type Reading = Readonly<{ account: string; windows: typeof Windows.Type }>;
