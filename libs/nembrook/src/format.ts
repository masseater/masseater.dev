import { DateTime, Option } from "effect";

/** @hime5 nembrook.format.none */
const NONE = 0;

/** @hime5 nembrook.format.percent */
const PERCENT = 100;

/** @hime5 nembrook.format.minus */
const MINUS = "−";

/** @hime5 nembrook.format.jst */
const JST = new Intl.DateTimeFormat("ja-JP", {
  timeZone: "Asia/Tokyo",
  month: "numeric",
  day: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

export const signed = (value: number): string => {
  if (value > NONE) {
    return `+${value}`;
  }
  if (value < NONE) {
    return `${MINUS}${-value}`;
  }
  return "0";
};

export const percent = (share: number): string => `${Math.round(share * PERCENT)}%`;

export const jst = (iso: string): string =>
  DateTime.make(iso).pipe(Option.match({ onNone: () => iso, onSome: DateTime.formatIntl(JST) }));
