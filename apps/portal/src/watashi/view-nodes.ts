import type { MemoView } from "@masseater.dev/watashi-protocol";
import { verbatim } from "@r_masseater/plover";
import {
  Cluster,
  Disclosure,
  DisclosureSummary,
  Heading,
  Link,
  List,
  Stack,
  Surface,
  Text,
  tones,
} from "@r_masseater/plover/ui";
import { Array as Arr, Match, Option, pipe } from "effect";
import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";

type ViewNode = (typeof MemoView.Type)[number];

type PointNode = Extract<ViewNode, Readonly<{ type: "Point" }>>;

type Draw<Msg> = (node: ViewNode, key: string) => View.Content<Msg>;

type Nested<Msg> = (nodes: readonly ViewNode[]) => readonly View.Content<Msg>[];

/** @hime5 portal.view-nodes.tones */
const TONES = tones();

const OpenBody = <Msg>(html: Html.H<Msg>): ReturnType<Html.H<Msg>["div"]["attr"]> =>
  Text(Stack(Surface(html.div, { tone: TONES.muted, padding: "md" }), { gap: "sm" }), {
    size: "sm",
  });

const PointLine = <Msg>({
  html,
  node,
}: Readonly<{ html: Html.H<Msg>; node: PointNode }>): ReturnType<Html.H<Msg>["span"]["attr"]> =>
  Cluster(html.span, { gap: "sm", align: "baseline", nowrap: true }).children(
    Text(html.span, { size: "sm", bold: true }).children(verbatim(node.theme)),
    html.span.children(verbatim(node.text)),
    Text(html.span, { size: "xs", quiet: true }).children(verbatim(node.days ?? "")),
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
  nested: Nested<Msg>;
}>): View.Content<Msg> =>
  Option.match(Option.fromUndefinedOr(node.detail), {
    onNone: () => html.p.key(key).children(PointLine({ html, node })),
    onSome: (detail) =>
      Disclosure(html)
        .key(key)
        .children(
          DisclosureSummary(html).children(PointLine({ html, node })),
          OpenBody(html).children(nested(detail)),
        ),
  });

const keyOf = (node: ViewNode, index: number): string => `${node.type}-${String(index)}`;

const ListView = <Msg>({
  html,
  key,
  items,
}: Readonly<{ html: Html.H<Msg>; key: string; items: readonly string[] }>): ReturnType<
  Html.H<Msg>["ul"]["attr"]
> =>
  List(html.ul.key(key), { marker: "disc", gap: "xs" }).children(
    pipe(
      items,
      Arr.map((item) => html.li.key(item).children(verbatim(item))),
    ),
  );

/** @hime5 portal.watashi.view-nodes.link-item */
type LinkItem = Readonly<{ href: string; label: string }>;

const LinksView = <Msg>({
  html,
  key,
  items,
}: Readonly<{ html: Html.H<Msg>; key: string; items: readonly LinkItem[] }>): ReturnType<
  Html.H<Msg>["ul"]["attr"]
> =>
  Cluster(html.ul.key(key), { gap: "md" }).children(
    pipe(
      items,
      Arr.map((item) =>
        html.li
          .key(item.href)
          .children(
            Link(html, { href: item.href, external: true, tone: tones().primary }).children(
              verbatim(item.label),
            ),
          ),
      ),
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
}>): ReturnType<Html.H<Msg>["details"]["attr"]> =>
  Disclosure(html)
    .key(key)
    .children(DisclosureSummary(html).children(verbatim(label)), OpenBody(html).children(body));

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
}>): ReturnType<Html.H<Msg>["section"]["attr"]> =>
  Stack(html.section.key(key), { gap: "xs" }).children(
    Text<ReturnType<Html.H<Msg>["h1" | "h2" | "h3" | "h4" | "h5" | "h6"]["attr"]>>(
      Heading(html, { level: 4, size: "xs" }),
      { quiet: true },
    ).children(verbatim(title)),
    ...body,
  );

const drawWith =
  <Msg>(html: Html.H<Msg>, nested: Nested<Msg>): Draw<Msg> =>
  (node, key) =>
    Match.value(node).pipe(
      Match.discriminatorsExhaustive("type")({
        Headline: ({ text }) =>
          Heading(html, { level: 3, size: "md" }).key(key).children(verbatim(text)),
        Point: (point) => PointView({ html, node: point, key, nested }),
        Fold: ({ label, children }) => FoldView({ html, key, label, body: nested(children) }),
        Section: ({ title, children }) => SectionView({ html, key, title, body: nested(children) }),
        Text: ({ text }) => html.p.key(key).children(verbatim(text)),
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
