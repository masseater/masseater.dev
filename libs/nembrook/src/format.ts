import { DateTime, Option, String as Str, pipe } from "effect";

const NONE = 0;
const SECONDS_PER_MINUTE = 60;
const TWO_DIGITS = 2;
const PERCENT = 100;
const MINUS = "−";

const JST = new Intl.DateTimeFormat("ja-JP", {
  timeZone: "Asia/Tokyo",
  month: "numeric",
  day: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

export const clock = (seconds: number): string => {
  const whole = Math.max(NONE, Math.floor(seconds));
  const rest = pipe(String(whole % SECONDS_PER_MINUTE), Str.padStart(TWO_DIGITS, "0"));
  return `${Math.floor(whole / SECONDS_PER_MINUTE)}:${rest}`;
};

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
