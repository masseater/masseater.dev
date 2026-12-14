import { Array as Arr, Option, Record as Rec, pipe } from "effect";

import { PSEUDO_LOCALE, currentLocale } from "./locale.ts";
import type { Bcp47Locale, ShownLocale } from "./locale.ts";
import { localizedText } from "./localized-text.ts";
import type { LocalizedText } from "./localized-text.ts";
import { filled, templateOf } from "./message.ts";
import type { CategoriesOf, Counted, Message, MessageArgs } from "./message.ts";
import { pseudoOf } from "./pseudo.ts";

type Flat<Shape> = { readonly [Key in keyof Shape]: Shape[Key] };

type Same<Left, Right> = [Left] extends [Right] ? ([Right] extends [Left] ? true : false) : false;

type ArgsIn<Shown> = Flat<MessageArgs<Shown>>;

type CheckedCount<Locale extends Bcp47Locale, Shown> =
  Shown extends Counted<string, infer Variants>
    ? Same<keyof Variants, CategoriesOf<Locale, Shown>> extends true
      ? Shown
      : Readonly<{
          "plover: give this plural exactly these categories": CategoriesOf<Locale, Shown>;
        }>
    : Shown;

type CheckedMessage<Locale extends Bcp47Locale, Shown, Expected> =
  Same<ArgsIn<Shown>, Expected> extends true
    ? CheckedCount<Locale, Shown>
    : Readonly<{ "plover: give this message the placeholders of the default locale": Expected }>;

type DefaultOf<Translations, Default extends string> =
  Translations extends Readonly<Record<Default, infer Shown>> ? Shown : never;

/** @stability experimental */
export type Checked<Locale extends Bcp47Locale, Default extends Locale, Defined> = {
  readonly [Key in keyof Defined]: {
    readonly [Translated in keyof Defined[Key]]: Translated extends Locale
      ? CheckedMessage<
          Translated,
          Defined[Key][Translated],
          ArgsIn<DefaultOf<Defined[Key], Default>>
        >
      : never;
  } & Readonly<Record<Locale, unknown>>;
};

/** @stability experimental */
export type TranslationArgs<
  Defined,
  Default extends string,
  Key extends keyof Defined,
> = keyof ArgsIn<DefaultOf<Defined[Key], Default>> extends never
  ? readonly []
  : readonly [args: ArgsIn<DefaultOf<Defined[Key], Default>>];

/** @stability experimental */
export type Translator<Defined, Default extends string> = <Key extends keyof Defined & string>(
  key: Key,
  ...args: TranslationArgs<Defined, Default, Key>
) => LocalizedText;

/**
 * @hime5 plover.catalog.entries
 * @stability experimental
 */
export type Entries = Readonly<Record<string, Readonly<Record<string, Message>>>>;

/**
 * @hime5 plover.catalog.locales
 * @stability experimental
 */
export type Locales = readonly [Bcp47Locale, ...Bcp47Locale[]];

/**
 * @hime5 plover.catalog.localization
 * @stability experimental
 */
export interface Localization {
  readonly locales: Locales;
  readonly defaultLocale: Bcp47Locale;
}

/**
 * @hime5 plover.catalog.i18n-catalog
 * @stability experimental
 */
export interface I18nCatalog<
  Known extends Locales = Locales,
  Default extends Known[number] = Known[number],
  Defined extends Entries = Entries,
> extends Localization {
  readonly locales: Known;
  readonly defaultLocale: Default;
  readonly text: Translator<Defined, Default>;
  readonly pseudo: Translator<Defined, Default>;
}

/** @hime5 plover.catalog.messages-spec */
interface MessagesSpec<Known extends Locales, Default extends Known[number], Defined> {
  readonly locales: Known;
  readonly defaultLocale: Default;
  readonly messages: Defined;
}

/** @hime5 plover.catalog.wanted */
interface Wanted {
  readonly translations: Readonly<Record<string, Message>>;
  readonly locale: ShownLocale;
  readonly fallback: Bcp47Locale;
}

/** @hime5 plover.catalog.no-args */
const NO_ARGS: Readonly<Record<string, unknown>> = {};

const translated = (
  { translations, locale, fallback }: Wanted,
  args: Readonly<Record<string, unknown>>,
): LocalizedText => {
  const shown = pipe(
    Option.liftPredicate(locale, (found): found is Bcp47Locale => found !== PSEUDO_LOCALE),
    Option.getOrElse(() => fallback),
  );
  const message = pipe(
    Rec.get(translations, shown),
    Option.orElse(() => Rec.get(translations, fallback)),
    Option.getOrElse((): Message => ""),
  );
  const filling = { locale: shown, args };
  const text = filled(templateOf(message, filling), filling);
  if (locale === PSEUDO_LOCALE) {
    return localizedText(pseudoOf(text));
  }
  return localizedText(text);
};

const translatorOf =
  <Defined extends Entries, Default extends Bcp47Locale>(
    messages: Defined,
    fallback: Default,
    localeOf: () => ShownLocale,
  ): Translator<Defined, Default> =>
  <Key extends keyof Defined & string>(
    key: Key,
    ...given: TranslationArgs<Defined, Default, Key>
  ): LocalizedText => {
    const [found] = given;
    const args = pipe(
      Option.fromUndefinedOr(found),
      Option.getOrElse(() => NO_ARGS),
    );
    const translations = pipe(
      Rec.get(messages, key),
      Option.getOrElse(() => ({})),
    );
    return translated({ translations, locale: localeOf(), fallback }, args);
  };

/** @stability experimental */
export const defineMessages = <
  const Known extends Locales,
  const Default extends Known[number],
  const Defined extends Entries,
>(
  spec: MessagesSpec<Known, Default, Defined & Checked<Known[number], Default, Defined>>,
): I18nCatalog<Known, Default, Defined> => {
  const { locales, defaultLocale, messages } = spec;
  return {
    locales,
    defaultLocale,
    text: translatorOf(messages, defaultLocale, () =>
      Option.getOrElse(currentLocale(), (): ShownLocale => defaultLocale),
    ),
    pseudo: translatorOf(messages, defaultLocale, () => PSEUDO_LOCALE),
  };
};

/** @internal */
export const isMultilingual = ({ locales }: Localization): boolean => {
  const [, ...others] = locales;
  return Arr.isReadonlyArrayNonEmpty(others);
};
