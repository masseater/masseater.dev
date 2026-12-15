import { ButtonLink, Rail } from "@masseater.dev/plover/ui";
import type { ButtonVariant, HtmlElement } from "@masseater.dev/plover/ui";
import { Array as Arr, Boolean as Bool, Option, Predicate, pipe } from "effect";
import type { Html } from "effect/ui/html";

import { messages } from "#/messages.ts";
import { AppRoute } from "#/routes/index.ts";
import { VIDEO_KINDS, kindLabel } from "#/video/index.ts";
import type { VideoKind } from "#/video/index.ts";

/** @hime5 med-db.kind-filter.chip */
type Chip = Readonly<{ kind: Option.Option<VideoKind>; label: string; selected: boolean }>;

const variantOf = (selected: boolean): ButtonVariant =>
  Bool.match(selected, { onTrue: () => "solid" as const, onFalse: () => "outline" as const });

const kindHref = (kind: Option.Option<VideoKind>): string =>
  AppRoute.print(AppRoute.Videos({ search: { kind: Option.getOrUndefined(kind) } }));

const chip = <Msg>(html: Html.H<Msg>, { kind, label, selected }: Chip): HtmlElement<Msg, "li"> => {
  const link = ButtonLink(html, { href: kindHref(kind), size: "sm", variant: variantOf(selected) })
    .attrs({
      "aria-current": Bool.match(selected, {
        onTrue: () => "page" as const,
        onFalse: () => "false" as const,
      }),
    })
    .children(label);
  return html.li.key(label).children(link);
};

const chipsOf = (current: VideoKind | undefined): readonly Chip[] => [
  {
    kind: Option.none(),
    label: messages.text("allKinds"),
    selected: Predicate.isUndefined(current),
  },
  ...pipe(
    VIDEO_KINDS,
    Arr.map((kind) => ({
      kind: Option.some(kind),
      label: kindLabel(kind),
      selected: kind === current,
    })),
  ),
];

/** @stability experimental */
export const KindFilter = <Msg>(
  html: Html.H<Msg>,
  current: VideoKind | undefined,
): HtmlElement<Msg, "nav"> => {
  const chips = pipe(
    chipsOf(current),
    Arr.map((shown) => chip(html, shown)),
  );
  return html.nav
    .attr("aria-label", messages.text("kind"))
    .children(Rail(html.ul, { item: "fit" }).attr("role", "list").children(chips));
};
