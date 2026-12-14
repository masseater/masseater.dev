import { Array as Arr, Option, Record as Rec, String as Str, pipe } from "effect";

import { PSEUDO_LOCALE } from "#/i18n/locale.ts";
import { PSEUDO_CLOSE, PSEUDO_OPEN } from "#/i18n/pseudo.ts";

import {
  attributeOf,
  elementsOf,
  hasAttribute,
  outerHtmlOf,
  shownTextsOf,
  textContentOf,
} from "./html-ast.ts";

/** @hime5 plover.page-checks.one */
const ONE = 1;

/**
 * @hime5 plover.page-checks.checked
 * @internal
 */
export interface Checked {
  readonly page: string;
  readonly title: Option.Option<string>;
  readonly problems: readonly string[];
}

const problemWhen = (problem: boolean, message: string): readonly string[] =>
  Arr.filter([message], () => problem);

/** @internal */
export const checkedPage = (page: string, html: string): Checked => {
  const elements = elementsOf(html);
  const title = pipe(
    elements,
    Arr.findFirst((element) => element.tagName === "title"),
    Option.map(textContentOf),
    Option.filter(Str.isNonEmpty),
  );
  const description = pipe(
    elements,
    Arr.findFirst(
      (element) =>
        element.tagName === "meta" && Option.contains(attributeOf(element, "name"), "description"),
    ),
    Option.flatMap((element) => attributeOf(element, "content")),
    Option.filter(Str.isNonEmpty),
  );
  const headings = pipe(
    elements,
    Arr.filter((element) => element.tagName === "h1"),
  ).length;
  const unsized = pipe(
    elements,
    Arr.filter(
      (element) =>
        element.tagName === "img" &&
        !(hasAttribute(element, "width") && hasAttribute(element, "height")),
    ),
    Arr.map(outerHtmlOf),
  );
  const problems = [
    ...problemWhen(Option.isNone(title), `${page} has no <title>. Give the route a title in head.`),
    ...problemWhen(
      Option.isNone(description),
      `${page} has no description. Give the route a description in head.`,
    ),
    ...problemWhen(
      headings !== ONE,
      `${page} has ${headings.toString()} <h1> elements. A page has exactly one.`,
    ),
    ...pipe(
      unsized,
      Arr.map((tag) => `${page} has ${tag} without width and height. Give every image its size.`),
    ),
  ];
  return { page, title, problems };
};

/** @hime5 plover.page-checks.titled */
interface Titled {
  readonly page: string;
  readonly text: string;
}

const titledOf = ({ page, title }: Checked): readonly Titled[] =>
  title.pipe(
    Option.map((text) => ({ page, text })),
    Option.toArray,
  );

const shared = ([text, titled]: readonly [string, readonly Titled[]]): string =>
  `${pipe(
    titled,
    Arr.map(({ page }) => page),
    Arr.join(", "),
  )} share the title "${text}". Give each page its own title.`;

/** @internal */
export const duplicateTitles = (checked: readonly Checked[]): readonly string[] =>
  pipe(
    checked,
    Arr.flatMap(titledOf),
    Arr.groupBy(({ text }) => text),
    Rec.toEntries,
    Arr.filter(([, titled]) => titled.length > ONE),
    Arr.map(shared),
  );

/** @internal */
export const pageProblems = (checked: readonly Checked[]): readonly string[] => [
  ...pipe(
    checked,
    Arr.flatMap(({ problems }) => problems),
  ),
  ...duplicateTitles(checked),
];

/**
 * @hime5 plover.page-checks.pseudo-query
 * @internal
 */
export const PSEUDO_QUERY = `?lang=${PSEUDO_LOCALE}`;

/** @hime5 plover.page-checks.letter */
const LETTER = /\p{L}/u;

const outsideMarks = (text: string): string => {
  const [head, ...marked] = Str.split(PSEUDO_OPEN)(text);
  const tails = pipe(
    marked,
    Arr.map((part) => {
      const [, ...after] = Str.split(PSEUDO_CLOSE)(part);
      return Arr.join(after, PSEUDO_CLOSE);
    }),
  );
  return Arr.join([head, ...tails], "");
};

/** @internal */
export const untranslatedIn = (page: string, html: string): readonly string[] =>
  pipe(
    shownTextsOf(html),
    Arr.filter((text) => LETTER.test(outsideMarks(text))),
    Arr.map(Str.trim),
    Arr.dedupe,
    Arr.map(
      (text) =>
        `${page} shows "${text}" untranslated in the x-pseudo locale. Show it through the app's defineMessages catalog, a format function or verbatim, or mark user content with translate="no".`,
    ),
  );
