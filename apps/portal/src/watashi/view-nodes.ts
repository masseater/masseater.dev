import { Icon } from "@masseater.dev/effect-ui";
import type { HtmlElement } from "@masseater.dev/effect-ui";
import { verbatim } from "@masseater.dev/plover";
import type { ViewNode } from "@masseater.dev/watashi-protocol";
import { Array as Arr, Match, Option, pipe } from "effect";
import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";
import { ChevronRight } from "lucide";

type PointNode = Extract<ViewNode, Readonly<{ type: "Point" }>>;

type Draw<Msg> = (node: ViewNode, key: string) => View.Content<Msg>;

const OpenBody = <Msg>(html: Html.H<Msg>): HtmlElement<Msg, "div"> =>
  html.div.class("bg-muted mt-2 flex flex-col gap-2 rounded-md border-s-4 px-4 py-3 text-sm");

const PointLine = <Msg>({
  html,
  node,
}: Readonly<{ html: Html.H<Msg>; node: PointNode }>): HtmlElement<Msg, "span"> =>
  html.span
    .class("flex flex-1 items-baseline gap-3")
    .children(
      html.b.class("w-24 shrink-0 text-sm").children(verbatim(node.theme)),
      html.span.class("flex-1").children(verbatim(node.text)),
      html.span.class("text-muted-foreground text-xs").children(verbatim(node.days ?? "")),
    );

const PointView = <Msg>({
  html,
  node,
  key,
  nested,
}: Readonly<{
  html: Html.H<Msg>;
  node: PointNode;
  key: string;
  nested: (nodes: readonly ViewNode[]) => readonly View.Content<Msg>[];
}>): View.Content<Msg> =>
  Option.match(Option.fromUndefinedOr(node.detail), {
    onNone: () =>
      html.p
        .key(key)
        .class("-mx-2 flex items-baseline gap-1 px-2")
        .children(html.span.class("size-3.5 shrink-0"), PointLine({ html, node })),
    onSome: (detail) =>
      html.details
        .key(key)
        .class("group")
        .children(
          html.summary
            .class("hover:bg-accent -mx-2 flex cursor-pointer items-baseline gap-1 rounded-md px-2")
            .children(
              Icon({ html, node: ChevronRight }).class(
                "text-muted-foreground size-3.5 shrink-0 self-center transition-transform group-open:rotate-90",
              ),
              PointLine({ html, node }),
            ),
          OpenBody(html).children(nested(detail)),
        ),
  });

type Nested<Msg> = (nodes: readonly ViewNode[]) => readonly View.Content<Msg>[];

const keyOf = (node: ViewNode, index: number): string => `${node.type}-${String(index)}`;

const ListView = <Msg>({
  html,
  key,
  items,
}: Readonly<{ html: Html.H<Msg>; key: string; items: readonly string[] }>): HtmlElement<
  Msg,
  "ul"
> =>
  html.ul
    .key(key)
    .class("flex list-disc flex-col gap-0.5 ps-5")
    .children(
      pipe(
        items,
        Arr.map((item) => html.li.key(item).children(item)),
      ),
    );

/** @hime5 portal.watashi.view-nodes.link-item */
type LinkItem = Readonly<{ href: string; label: string }>;

const LinkLine = <Msg>({
  html,
  item,
}: Readonly<{ html: Html.H<Msg>; item: LinkItem }>): HtmlElement<Msg, "li"> =>
  html.li
    .key(item.href)
    .children(
      html.a
        .class("text-link underline underline-offset-3")
        .attr("href", item.href)
        .children(verbatim(item.label)),
    );

const LinksView = <Msg>({
  html,
  key,
  items,
}: Readonly<{ html: Html.H<Msg>; key: string; items: readonly LinkItem[] }>): HtmlElement<
  Msg,
  "ul"
> =>
  html.ul
    .key(key)
    .class("flex flex-wrap gap-x-4 gap-y-1")
    .children(
      pipe(
        items,
        Arr.map((item) => LinkLine({ html, item })),
      ),
    );

const FoldView = <Msg>({
  html,
  key,
  label,
  body,
}: Readonly<{
  html: Html.H<Msg>;
  key: string;
  label: string;
  body: readonly View.Content<Msg>[];
}>): HtmlElement<Msg, "details"> =>
  html.details
    .key(key)
    .children(
      html.summary.class("text-muted-foreground cursor-pointer text-sm").children(label),
      OpenBody(html).children(body),
    );

const SectionView = <Msg>({
  html,
  key,
  title,
  body,
}: Readonly<{
  html: Html.H<Msg>;
  key: string;
  title: string;
  body: readonly View.Content<Msg>[];
}>): HtmlElement<Msg, "section"> =>
  html.section
    .key(key)
    .class("flex flex-col gap-1")
    .children(html.h4.class("text-muted-foreground text-xs font-bold").children(title), ...body);

const drawWith =
  <Msg>(html: Html.H<Msg>, nested: Nested<Msg>): Draw<Msg> =>
  (node, key) =>
    Match.value(node).pipe(
      Match.discriminatorsExhaustive("type")({
        Headline: ({ text }) =>
          html.h3.key(key).class("text-lg leading-snug font-bold").children(text),
        Point: (point) => PointView({ html, node: point, key, nested }),
        Fold: ({ label, children }) => FoldView({ html, key, label, body: nested(children) }),
        Section: ({ title, children }) => SectionView({ html, key, title, body: nested(children) }),
        Text: ({ text }) => html.p.key(key).class("leading-relaxed").children(text),
        List: ({ items }) => ListView({ html, key, items }),
        Links: ({ items }) => LinksView({ html, key, items }),
      }),
    );

/** @stability experimental */
export const ViewNodes = <Msg>({
  html,
  nodes,
}: Readonly<{ html: Html.H<Msg>; nodes: readonly ViewNode[] }>): readonly View.Content<Msg>[] => {
  const nested: Nested<Msg> = (children) => ViewNodes({ html, nodes: children });
  const draw = drawWith(html, nested);
  return pipe(
    nodes,
    Arr.map((node, index) => draw(node, keyOf(node, index))),
  );
};
