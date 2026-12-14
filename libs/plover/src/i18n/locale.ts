import { Array as Arr, Context, Fiber, Option, pipe } from "effect";
import type { Scheduler } from "effect";

/**
 * @hime5 plover.locale.plural-categories
 * @stability experimental
 */
export interface PluralCategories {
  readonly ja: "other";
  readonly en: "one" | "other";
  readonly zh: "other";
  readonly ko: "other";
  readonly fr: "one" | "many" | "other";
  readonly de: "one" | "other";
  readonly es: "one" | "many" | "other";
  readonly pt: "one" | "many" | "other";
  readonly it: "one" | "many" | "other";
  readonly ru: "one" | "few" | "many" | "other";
  readonly ar: "zero" | "one" | "two" | "few" | "many" | "other";
  readonly he: "one" | "two" | "other";
  readonly fa: "one" | "other";
  readonly ur: "one" | "other";
}

/**
 * @hime5 plover.locale.ordinal-categories
 * @stability experimental
 */
export interface OrdinalCategories {
  readonly ja: "other";
  readonly en: "one" | "two" | "few" | "other";
  readonly zh: "other";
  readonly ko: "other";
  readonly fr: "one" | "other";
  readonly de: "other";
  readonly es: "other";
  readonly pt: "other";
  readonly it: "many" | "other";
  readonly ru: "other";
  readonly ar: "other";
  readonly he: "other";
  readonly fa: "other";
  readonly ur: "other";
}

/** @stability experimental */
export type Bcp47Locale = keyof PluralCategories;

/**
 * @hime5 plover.locale.pseudo-locale
 * @stability experimental
 */
export const PSEUDO_LOCALE = "x-pseudo";

/** @stability experimental */
export type ShownLocale = Bcp47Locale | typeof PSEUDO_LOCALE;

/**
 * @hime5 plover.locale.direction
 * @stability experimental
 */
export type Direction = "ltr" | "rtl";

/** @hime5 plover.locale.right-to-left */
const RIGHT_TO_LEFT: readonly ShownLocale[] = ["ar", "he", "fa", "ur"];

/** @stability experimental */
export const directionOf = (locale: ShownLocale): Direction => {
  if (Arr.contains(RIGHT_TO_LEFT, locale)) {
    return "rtl";
  }
  return "ltr";
};

/**
 * @hime5 plover.locale.current-locale
 * @internal
 */
export const CurrentLocale = Context.Reference<Option.Option<ShownLocale>>("plover/CurrentLocale", {
  defaultValue: Option.none,
});

/** @hime5 plover.locale.browser-locale */
const browserLocale: { current: Option.Option<ShownLocale> } = { current: Option.none() };

/** @hime5 plover.locale.flushed-locale */
const flushedLocale: { current: Option.Option<ShownLocale> } = { current: Option.none() };

/**
 * @hime5 plover.locale.render-executor
 * @internal
 */
export interface RenderExecutor {
  readonly scheduler?: Scheduler.Scheduler;
  readonly schedule: (task: () => void) => void;
}

/**
 * @hime5 plover.locale.ui-executor
 * @internal
 */
export const UiExecutor = Context.Reference<RenderExecutor>("effect/ui/internal/Executor", {
  defaultValue: () => ({
    schedule: (task): void => {
      queueMicrotask(task);
    },
  }),
});

const flushedIn = (locale: ShownLocale, task: () => void) => (): void => {
  const before = flushedLocale.current;
  flushedLocale.current = Option.some(locale);
  task();
  flushedLocale.current = before;
};

/** @internal */
export const localizedExecutor = (locale: ShownLocale): RenderExecutor => ({
  schedule: (task): void => {
    queueMicrotask(flushedIn(locale, task));
  },
});

/** @internal */
export const setBrowserLocale = (locale: ShownLocale): void => {
  browserLocale.current = Option.some(locale);
};

/** @internal */
export const currentLocale = (): Option.Option<ShownLocale> =>
  pipe(
    Option.fromUndefinedOr(Fiber.getCurrent()),
    Option.flatMap((fiber) => fiber.getRef(CurrentLocale)),
    Option.orElse(() => flushedLocale.current),
    Option.orElse(() => browserLocale.current),
  );

/** @internal */
export const setPageLocale = (locales: readonly ShownLocale[], fallback: ShownLocale): void => {
  const { lang } = document.documentElement;
  const candidates: readonly ShownLocale[] = [PSEUDO_LOCALE, ...locales];
  setBrowserLocale(
    pipe(
      candidates,
      Arr.findFirst((locale) => locale === lang),
      Option.getOrElse(() => fallback),
    ),
  );
};
