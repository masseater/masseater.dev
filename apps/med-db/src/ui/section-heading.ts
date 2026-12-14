import { Heading } from "@masseater.dev/effect-ui";
import type { HtmlElement } from "@masseater.dev/effect-ui";
import { formatNumber } from "@masseater.dev/plover";
import type { LocalizedText } from "@masseater.dev/plover";
import { Array as Arr, Option, pipe } from "effect";
import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";

/** @stability experimental */
export const SectionHeading = <Msg>(
  html: Html.H<Msg>,
  { title, count }: Readonly<{ title: LocalizedText; count?: number }>,
): HtmlElement<Msg, "h2"> =>
  Heading({
    html,
    variant: "marked",
    children: [title],
    ...pipe(
      Option.fromUndefinedOr(count),
      Option.map((shown) => ({ count: formatNumber(shown) })),
      Option.getOrElse(() => ({})),
    ),
  });

/** @stability experimental */
export const TitledSection = <Msg>(html: Html.H<Msg>): HtmlElement<Msg, "section"> =>
  html.section.class("flex flex-col gap-4");

/**
 * @hime5 med-db.section-heading.titled-heading
 * @stability experimental
 */
export type TitledHeading = Readonly<{ title: LocalizedText; count?: number }>;

/** @stability experimental */
export const Titled = <Msg>(
  html: Html.H<Msg>,
  heading: TitledHeading,
  content: View.Input<Msg>,
): HtmlElement<Msg, "section"> =>
  TitledSection(html).children(SectionHeading(html, heading), content);

/** @stability experimental */
export const TitledWhenAny = <Msg, Item>(
  html: Html.H<Msg>,
  {
    title,
    items,
    content,
  }: Readonly<{
    title: LocalizedText;
    items: readonly Item[];
    content: (items: Arr.NonEmptyReadonlyArray<Item>) => View.Input<Msg>;
  }>,
): readonly HtmlElement<Msg, "section">[] =>
  Arr.match(items, {
    onEmpty: () => [],
    onNonEmpty: (found) => [Titled(html, { title, count: found.length }, content(found))],
  });
