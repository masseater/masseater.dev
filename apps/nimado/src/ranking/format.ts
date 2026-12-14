import { formatDateTime, formatNumber, verbatim } from "@masseater.dev/plover";
import type { LocalizedText } from "@masseater.dev/plover";
import { DateTime, Option, pipe } from "effect";

import { messages } from "#/messages.ts";

/** @hime5 nimado.format.none */
const NONE = "–";

/** @hime5 nimado.format.time-zone */
const TIME_ZONE = "Asia/Tokyo";

/** @hime5 nimado.format.formats */
const FORMATS = {
  full: { signDisplay: "never" },
  compact: { notation: "compact", maximumFractionDigits: 1, signDisplay: "never" },
} as const satisfies Readonly<Record<string, Intl.NumberFormatOptions>>;

/** @hime5 nimado.format.signed */
const SIGNED = {
  full: { signDisplay: "exceptZero" },
  compact: { notation: "compact", maximumFractionDigits: 1, signDisplay: "exceptZero" },
} as const satisfies Readonly<Record<string, Intl.NumberFormatOptions>>;

type Style = keyof typeof FORMATS;

const formatWith =
  (options: Intl.NumberFormatOptions) =>
  (value: Option.Option<number>): LocalizedText =>
    pipe(
      value,
      Option.map((count) => formatNumber(count, options)),
      Option.getOrElse(() => verbatim(NONE)),
    );

const unsigned = (style: Style): ((value: Option.Option<number>) => LocalizedText) =>
  formatWith(FORMATS[style]);

const signed = (style: Style): ((value: Option.Option<number>) => LocalizedText) =>
  formatWith(SIGNED[style]);

/** @stability experimental */
export const views = unsigned("full");

/** @stability experimental */
export const compactViews = unsigned("compact");

/** @stability experimental */
export const gap = signed("full");

/** @stability experimental */
export const compactGap = signed("compact");

/** @stability experimental */
export const pageLabel = ({
  page,
  pages,
}: Readonly<{ page: number; pages: number }>): LocalizedText =>
  messages.text("pageOf", { page: formatNumber(page), pages: formatNumber(pages) });

/** @stability experimental */
export const generatedAt = (iso: string): LocalizedText =>
  pipe(
    DateTime.make(iso),
    Option.map((time) =>
      formatDateTime(DateTime.toUtc(time), {
        timeZone: TIME_ZONE,
        dateStyle: "medium",
        timeStyle: "short",
      }),
    ),
    Option.getOrElse(() => verbatim(iso)),
  );
