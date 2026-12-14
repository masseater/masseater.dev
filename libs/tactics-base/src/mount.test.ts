import { describe, expect, it } from "@effect/vitest";
import { Effect, Function as Fn } from "effect";
import type { Scope } from "effect";
import { page, userEvent } from "vite-plus/test/browser";

import type { Brief } from "./brief.ts";
import { mountBase } from "./index.ts";

import styles from "#/styles.css?inline";

/** @hime5 tactics-base.mount.test.units */
const UNITS = 23;

/** @hime5 tactics-base.mount.test.site */
const SITE = "https://base.test";

const briefOf = (hour: number): Brief => ({
  lead: { name: "lead", description: "the owner of the base" },
  units: Array.from({ length: UNITS }, (_unused, index) => ({
    name: `unit ${index}`,
    kind: "site",
    description: `the project number ${index}`,
    href: `${SITE}/projects#${index}`,
  })),
  facilities: [
    { kind: "hangar", name: "Projects", description: "things made", href: `${SITE}/projects` },
    { kind: "comms", name: "Slog", description: "writing", href: `${SITE}/slog` },
    { kind: "radar", name: "Sloppedia", description: "an encyclopedia", href: `${SITE}/sloppedia` },
    { kind: "paint", name: "Nikogori", description: "pictures", href: `${SITE}/nikogori` },
    { kind: "stage", name: "AI Produced", description: "songs", href: `${SITE}/ai-produced` },
    { kind: "site", name: "Blogs", description: "essays", href: `${SITE}/blogs` },
  ],
  clock: { hour, now: () => hour },
  motion: "reduced",
  report: Fn.constVoid,
});

/** @hime5 tactics-base.mount.test.watch */
type Watch = Readonly<{ now: () => number; wind: (millis: number) => Effect.Effect<void> }>;

/** @hime5 tactics-base.mount.test.frame */
const frame = Effect.callback<number>((resume) => {
  requestAnimationFrame((stamp) => {
    resume(Effect.succeed(stamp));
  });
});

const createWatch = (): Watch => {
  let at = performance.now();
  return {
    now: () => at,
    wind: (millis) =>
      Effect.gen(function* wind() {
        at += millis;
        yield* frame;
        yield* frame;
      }),
  };
};

const liveBriefOf = (hour: number, watch: Watch): Brief => ({
  ...briefOf(hour),
  clock: { hour, now: watch.now },
  motion: "full",
});

/** @hime5 tactics-base.mount.test.visits */
type Visits = Readonly<{ count: () => number }>;

/** @hime5 tactics-base.mount.test.none */
const NONE = 0;

/** @hime5 tactics-base.mount.test.link */
const LINK = "a[href], a[href] *";

/** @hime5 tactics-base.mount.test.one */
const ONE = 1;

/** @hime5 tactics-base.mount.test.count-visits */
const countVisits: Effect.Effect<Visits, never, Scope.Scope> = Effect.gen(function* count() {
  let visits = NONE;
  const note = (event: MouseEvent): void => {
    if (!event.defaultPrevented && event.target instanceof Element && event.target.matches(LINK)) {
      visits += ONE;
      event.preventDefault();
    }
  };
  yield* Effect.acquireRelease(
    Effect.sync(() => {
      document.addEventListener("click", note);
    }),
    () =>
      Effect.sync(() => {
        document.removeEventListener("click", note);
      }),
  );
  return { count: () => visits };
});

/** @hime5 tactics-base.mount.test.stand */
type Stand = Readonly<{ width: number; height: number; brief: Brief }>;

/** @hime5 tactics-base.mount.test.mounted */
type Mounted = Readonly<{ style: HTMLStyleElement; host: HTMLElement; dispose: () => void }>;

const attach = ({ width, height, brief }: Stand): Effect.Effect<Mounted> =>
  Effect.sync(() => {
    const style = document.createElement("style");
    style.textContent = styles;
    document.head.append(style);
    const host = document.createElement("main");
    host.style.width = `${width}px`;
    host.style.height = `${height}px`;
    document.body.style.margin = "0";
    document.body.append(host);
    return { style, host, dispose: mountBase(host)(brief) };
  });

const mount = (stand: Stand): Effect.Effect<Mounted, never, Scope.Scope> =>
  Effect.acquireRelease(attach(stand), ({ style, host, dispose }) =>
    Effect.sync(() => {
      dispose();
      host.remove();
      style.remove();
    }),
  );

/** @hime5 tactics-base.mount.test.noon */
const NOON = 12;

/** @hime5 tactics-base.mount.test.midnight */
const MIDNIGHT = 0;

/** @hime5 tactics-base.mount.test.timeout-ms */
const TIMEOUT_MS = 120_000;

/** @hime5 tactics-base.mount.test.opened-ms */
const OPENED_MS = 1500;

/** @hime5 tactics-base.mount.test.sliding-ms */
const SLIDING_MS = 150;

/** @hime5 tactics-base.mount.test.bracketing-ms */
const BRACKETING_MS = 200;

/** @hime5 tactics-base.mount.test.settled-ms */
const SETTLED_MS = 1050;

/** @hime5 tactics-base.mount.test.landing-ms */
const LANDING_MS = 900;

/** @hime5 tactics-base.mount.test.later-ms */
const LATER_MS = 7300;

/** @hime5 tactics-base.mount.test.idling-ms */
const IDLING_MS = 700;

/** @hime5 tactics-base.mount.test.launching-ms */
const LAUNCHING_MS = 400;

/** @hime5 tactics-base.mount.test.splashing-ms */
const SPLASHING_MS = 900;

/** @hime5 tactics-base.mount.test.captioned-ms */
const CAPTIONED_MS = 1000;

/** @hime5 tactics-base.mount.test.wiping-ms */
const WIPING_MS = 800;

/** @hime5 tactics-base.mount.test.inked-ms */
const INKED_MS = 600;

/** @hime5 tactics-base.mount.test.gone-ms */
const GONE_MS = 1500;

/** @hime5 tactics-base.mount.test.never */
const NEVER = 0;

/** @hime5 tactics-base.mount.test.once */
const ONCE = 1;

/** @hime5 tactics-base.mount.test.wide */
const WIDE = { width: 960, height: 600 } as const;

/** @hime5 tactics-base.mount.test.tall */
const TALL = { width: 390, height: 700 } as const;

/** @hime5 tactics-base.mount.test.card */
type Card = Readonly<{ name: string; action: string; to: string; href: string }>;

/** @hime5 tactics-base.mount.test.stage */
type Stage = Readonly<{ size: Readonly<{ width: number; height: number }>; hour: number }>;

/** @hime5 tactics-base.mount.test.main */
const main = page.getByRole("main");

/** @hime5 tactics-base.mount.test.drawn */
const drawn = Effect.promise(() => expect.element(main).toHaveAttribute("data-scene", "drawn"));

const matches = (name: string): Effect.Effect<void> =>
  Effect.promise(() => expect(main).toMatchScreenshot(name));

const press = (keys: string): Effect.Effect<void> => Effect.promise(() => userEvent.keyboard(keys));

const opened = (stand: Stage): Effect.Effect<Watch, never, Scope.Scope> =>
  Effect.gen(function* open() {
    const watch = createWatch();
    yield* mount({ ...stand.size, brief: liveBriefOf(stand.hour, watch) });
    yield* drawn;
    yield* watch.wind(OPENED_MS);
    return watch;
  });

const briefed = ({ name, action, to, href }: Card): Effect.Effect<void> =>
  Effect.gen(function* brief() {
    const heading = page.getByRole("heading", { name });
    const go = page.getByRole("link", { name: action, exact: false });
    yield* Effect.promise(() => expect.element(heading).toBeVisible());
    yield* Effect.promise(() => expect.element(go).toHaveAttribute("href", `${SITE}${href}`));
    yield* Effect.promise(() => expect.element(page.getByText(to)).toBeVisible());
    yield* Effect.promise(() =>
      userEvent.click(page.getByRole("button", { name: "戻る", exact: false })),
    );
    yield* Effect.promise(() => expect.element(heading).not.toBeInTheDocument());
  });

const chosen = (stand: Stage, keys: string): Effect.Effect<Watch, never, Scope.Scope> =>
  Effect.gen(function* choose() {
    const watch = yield* opened(stand);
    yield* press(keys);
    yield* watch.wind(SETTLED_MS);
    yield* Effect.promise(() => document.fonts.ready);
    return watch;
  });

const leavesOnce = (watch: Watch, visits: Visits): Effect.Effect<void> =>
  Effect.gen(function* leave() {
    expect(visits.count()).toBe(NEVER);

    yield* watch.wind(GONE_MS);

    expect(visits.count()).toBe(ONCE);

    yield* press("{Enter}{Enter}");
    yield* watch.wind(GONE_MS);

    expect(visits.count()).toBe(ONCE);
  });

describe("a mounted base", () => {
  it.live(
    "draws the plaza by day on a wide screen",
    () =>
      Effect.gen(function* test() {
        yield* mount({ ...WIDE, brief: briefOf(NOON) });
        yield* drawn;
        yield* matches("wide-day");
      }),
    TIMEOUT_MS,
  );

  it.live(
    "draws the plaza by night on a tall screen",
    () =>
      Effect.gen(function* test() {
        yield* mount({ ...TALL, brief: briefOf(MIDNIGHT) });
        yield* drawn;
        yield* matches("tall-night");
      }),
    TIMEOUT_MS,
  );
});

describe("a base seen for the first time", () => {
  it.live(
    "holds the whole scene still when motion is reduced",
    () =>
      Effect.gen(function* test() {
        const watch = createWatch();
        const clock = { hour: NOON, now: watch.now };
        yield* mount({ ...WIDE, brief: { ...briefOf(NOON), clock } });
        yield* drawn;
        yield* watch.wind(LATER_MS);
        yield* matches("wide-day");
      }),
    TIMEOUT_MS,
  );

  it.live(
    "opens with a wipe while the lead lands",
    () =>
      Effect.gen(function* test() {
        const watch = createWatch();
        yield* mount({ ...WIDE, brief: liveBriefOf(NOON, watch) });
        yield* drawn;
        yield* watch.wind(LANDING_MS);
        yield* matches("wide-intro");
      }),
    TIMEOUT_MS,
  );
});

describe("a base left alone", () => {
  it.live(
    "lets the units shift their weight and glance aside",
    () =>
      Effect.gen(function* test() {
        const watch = yield* opened({ size: WIDE, hour: NOON });
        yield* press("=====");
        yield* watch.wind(IDLING_MS);
        yield* matches("wide-idle");
      }),
    TIMEOUT_MS,
  );
});

describe("a chosen unit", () => {
  it.live(
    "slides the chosen unit's portrait and panel in on a wide screen",
    () =>
      Effect.gen(function* test() {
        const watch = yield* opened({ size: WIDE, hour: NOON });
        yield* press("dd");
        yield* watch.wind(SLIDING_MS);
        yield* matches("wide-unit-sliding");
        yield* watch.wind(SETTLED_MS);
        yield* matches("wide-unit-selected");
        yield* briefed({ name: "unit 0", action: "出撃", to: "出撃先", href: "/projects#0" });
      }),
    TIMEOUT_MS,
  );

  it.live(
    "raises the chosen unit's panel from the bottom on a tall screen",
    () =>
      Effect.gen(function* test() {
        const watch = yield* opened({ size: TALL, hour: MIDNIGHT });
        yield* press("dd");
        yield* watch.wind(SLIDING_MS + SETTLED_MS);
        yield* matches("tall-unit-selected");
      }),
    TIMEOUT_MS,
  );
});

describe("a chosen facility", () => {
  it.live(
    "brackets the chosen facility and opens its window on a wide screen",
    () =>
      Effect.gen(function* test() {
        const watch = yield* opened({ size: WIDE, hour: NOON });
        yield* press("aaaaaa");
        yield* watch.wind(BRACKETING_MS);
        yield* matches("wide-facility-bracketing");
        yield* watch.wind(SETTLED_MS);
        yield* matches("wide-facility-selected");
        yield* briefed({ name: "Projects", action: "入る", to: "行き先", href: "/projects" });
      }),
    TIMEOUT_MS,
  );

  it.live(
    "opens the chosen facility's window across a tall screen",
    () =>
      Effect.gen(function* test() {
        const watch = yield* opened({ size: TALL, hour: MIDNIGHT });
        yield* press("aa");
        yield* watch.wind(BRACKETING_MS + SETTLED_MS);
        yield* matches("tall-facility-selected");
      }),
    TIMEOUT_MS,
  );
});

describe("leaving the base", () => {
  it.live(
    "launches the chosen unit and follows its link once",
    () =>
      Effect.gen(function* test() {
        const watch = yield* chosen({ size: WIDE, hour: NOON }, "dd");
        const visits = yield* countVisits;
        yield* press("{Enter}");
        yield* watch.wind(LAUNCHING_MS);
        yield* matches("wide-unit-launching");
        yield* press("{Enter}");
        yield* watch.wind(SPLASHING_MS);
        yield* matches("wide-unit-splash");
        yield* leavesOnce(watch, visits);
      }),
    TIMEOUT_MS,
  );

  it.live(
    "enters the chosen facility through its own wipe and follows its link once",
    () =>
      Effect.gen(function* test() {
        const watch = yield* chosen({ size: WIDE, hour: NOON }, "aaaaaa");
        const visits = yield* countVisits;
        yield* press("{Enter}");
        yield* watch.wind(CAPTIONED_MS);
        yield* matches("wide-hangar-entering");
        yield* watch.wind(WIPING_MS);
        yield* matches("wide-hangar-wipe");
        yield* watch.wind(INKED_MS);
        yield* matches("wide-hangar-ink");
        yield* leavesOnce(watch, visits);
      }),
    TIMEOUT_MS,
  );
});

describe("leaving the base another way", () => {
  it.live(
    "closes a different wipe over another facility on a tall screen",
    () =>
      Effect.gen(function* test() {
        const watch = yield* chosen({ size: TALL, hour: MIDNIGHT }, "aaa");
        yield* countVisits;
        yield* press("{Enter}");
        yield* watch.wind(CAPTIONED_MS + WIPING_MS);
        yield* matches("tall-paint-wipe");
      }),
    TIMEOUT_MS,
  );

  it.live(
    "follows the link at once and only once when motion is reduced",
    () =>
      Effect.gen(function* test() {
        yield* mount({ ...WIDE, brief: briefOf(NOON) });
        yield* drawn;
        const visits = yield* countVisits;
        yield* press("dd{Enter}");

        expect(visits.count()).toBe(ONCE);

        yield* press("{Enter}{Enter}");

        expect(visits.count()).toBe(ONCE);

        yield* matches("wide-unit-left");
      }),
    TIMEOUT_MS,
  );
});
