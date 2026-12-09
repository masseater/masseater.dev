import type { HtmlElement } from "@masseater.dev/effect-ui";
import { buttonVariants } from "@r_masseater/react-ui/button-variants";
import { Array as Arr, Boolean as Bool, Option, Predicate, pipe } from "effect";
import type { Html } from "effect/ui/html";

import { AppRoute } from "#/routes/index.ts";
import { VIDEO_KINDS, VIDEO_KIND_LABEL } from "#/video/index.ts";
import type { VideoKind } from "#/video/index.ts";

/** @hime5 med-db.kind-filter.all */
const ALL = "すべて";

/** @hime5 med-db.kind-filter.label */
const LABEL = "種類";

/** @hime5 med-db.kind-filter.chip */
type Chip = Readonly<{ kind: Option.Option<VideoKind>; label: string; selected: boolean }>;

const chipClass = (selected: boolean): string =>
  buttonVariants({
    size: "sm",
    variant: Bool.match(selected, { onTrue: () => "default", onFalse: () => "outline" }),
  });

const kindHref = (kind: Option.Option<VideoKind>): string =>
  AppRoute.print(AppRoute.Videos({ search: { kind: Option.getOrUndefined(kind) } }));

const chip = <Msg>(html: Html.H<Msg>, { kind, label, selected }: Chip): HtmlElement<Msg, "li"> => {
  const link = html.a
    .class(chipClass(selected), "rounded-full font-bold")
    .attrs({
      href: kindHref(kind),
      "aria-current": Bool.match(selected, {
        onTrue: () => "page" as const,
        onFalse: () => "false" as const,
      }),
    })
    .children(label);
  return html.li.key(label).children(link);
};

const chipsOf = (current: VideoKind | undefined): readonly Chip[] => [
  { kind: Option.none(), label: ALL, selected: Predicate.isUndefined(current) },
  ...pipe(
    VIDEO_KINDS,
    Arr.map((kind) => ({
      kind: Option.some(kind),
      label: VIDEO_KIND_LABEL[kind],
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
    .attr("aria-label", LABEL)
    .children(
      html.ul
        .class("-mx-4 flex gap-2 overflow-x-auto px-4 pb-1")
        .attr("role", "list")
        .children(chips),
    );
};
