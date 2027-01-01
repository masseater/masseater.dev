import { Schema } from "effect";

/** @hime5 repositories.reading.window */
const Window = Schema.OptionFromNullOr(
  Schema.Struct({ used: Schema.Finite, resetsAt: Schema.Finite }),
);

/** @hime5 repositories.reading.windows */
export const Windows = Schema.Struct({ fiveHour: Window, sevenDay: Window });

/** @hime5 repositories.reading.reading-json */
export const ReadingJson = Schema.fromJsonString(
  Schema.Struct({ account: Schema.String, windows: Windows }),
);
