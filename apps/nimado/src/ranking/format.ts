import { DateTime, Option, pipe } from "effect";

/** @hime5 nimado.format.number-format */
const NUMBER_FORMAT = new Intl.NumberFormat("ja-JP", { signDisplay: "never" });

/** @hime5 nimado.format.compact-format */
const COMPACT_FORMAT = new Intl.NumberFormat("ja-JP", {
  notation: "compact",
  maximumFractionDigits: 1,
  signDisplay: "never",
});

/** @hime5 nimado.format.none */
const NONE = "–";

/** @hime5 nimado.format.zero */
const ZERO = 0;

/** @hime5 nimado.format.generated-format */
const GENERATED_FORMAT = new Intl.DateTimeFormat("ja-JP", {
  timeZone: "Asia/Tokyo",
  dateStyle: "medium",
  timeStyle: "short",
});

type Style = "full" | "compact";

/** @hime5 nimado.format.formats */
const FORMATS: Readonly<Record<Style, (count: number) => string>> = {
  full: (count) => NUMBER_FORMAT.format(count),
  compact: (count) => COMPACT_FORMAT.format(count),
};

const formatWith =
  (style: Style) =>
  (value: Option.Option<number>): string =>
    pipe(
      value,
      Option.map(FORMATS[style]),
      Option.getOrElse(() => NONE),
    );

export const views = formatWith("full");

export const compactViews = formatWith("compact");

const signOf = (count: number): string => {
  if (count > ZERO) {
    return "+";
  }
  if (count < ZERO) {
    return "−";
  }
  return "";
};

const signedWith =
  (style: Style) =>
  (value: Option.Option<number>): string =>
    pipe(
      value,
      Option.map((count) => `${signOf(count)}${FORMATS[style](count)}`),
      Option.getOrElse(() => NONE),
    );

export const gap = signedWith("full");

export const compactGap = signedWith("compact");

export const pageLabel = ({ page, pages }: Readonly<{ page: number; pages: number }>): string =>
  `${page.toString()} / ${pages.toString()}`;

export const generatedAt = (iso: string): string =>
  pipe(
    DateTime.make(iso),
    Option.map((time) => DateTime.formatIntl(time, GENERATED_FORMAT)),
    Option.getOrElse(() => iso),
  );
