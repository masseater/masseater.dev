import { Duration, Option, Schema, pipe } from "effect";

/** @hime5 repositories.attempt-window.max-attempts */
const MAX_ATTEMPTS = 5;

/** @hime5 repositories.attempt-window.window-minutes */
const WINDOW_MINUTES = 10;

/** @hime5 repositories.attempt-window.window-millis */
const WINDOW_MILLIS = Duration.toMillis(Duration.minutes(WINDOW_MINUTES));

/** @hime5 repositories.attempt-window.one-attempt */
const ONE_ATTEMPT = 1;

const Window = Schema.Struct({ start: Schema.Finite, count: Schema.Finite });

const WindowJson = Schema.fromJsonString(Window);

const decodeWindow = Schema.decodeOption(WindowJson);

const encodeWindow = Schema.encodeOption(WindowJson);

export type Admission =
  | Readonly<{ status: "admitted"; stored: string }>
  | Readonly<{ status: "limited" }>;

export type Attempt = Readonly<{ now: number; stored: Option.Option<string> }>;

/** @hime5 repositories.attempt-window.limited */
const LIMITED: Admission = { status: "limited" };

const isOpen =
  (now: number) =>
  ({ start }: typeof Window.Type): boolean =>
    start <= now && now - start < WINDOW_MILLIS;

const admitted = (window: typeof Window.Type): Admission =>
  Option.match(encodeWindow(window), {
    onNone: () => LIMITED,
    onSome: (stored) => ({ status: "admitted", stored }),
  });

const counted = ({ start, count }: typeof Window.Type): Admission => {
  if (count < MAX_ATTEMPTS) {
    return admitted({ start, count: count + ONE_ATTEMPT });
  }
  return LIMITED;
};

export const admit = ({ now, stored }: Attempt): Admission =>
  pipe(
    stored,
    Option.flatMap(decodeWindow),
    Option.filter(isOpen(now)),
    Option.match({
      onNone: () => admitted({ start: now, count: ONE_ATTEMPT }),
      onSome: counted,
    }),
  );
