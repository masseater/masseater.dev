import { verbatim } from "@masseater.dev/plover";
import { Indent, Link, List, Surface, Text } from "@masseater.dev/plover/ui";
import type { HtmlElement, IndentLevel } from "@masseater.dev/plover/ui";
import type { Heading } from "@masseater.dev/sloppedia";
import { Array as Arr, Option, pipe } from "effect";
import type { Html } from "effect/ui/html";

import { messages } from "#/messages.ts";

/** @hime5 portfolio.entry-toc.indent */
const INDENT: Readonly<Record<Heading["level"], IndentLevel>> = { section: 0, subsection: 1 };

const TocItem = <Msg>({
  html,
  heading,
}: Readonly<{ html: Html.H<Msg>; heading: Heading }>): HtmlElement<Msg, "li"> =>
  Indent(html.li.key(heading.id), INDENT[heading.level]).children(
    Link(html, { href: `#${heading.id}`, quiet: true }).children(verbatim(heading.value)),
  );

/** @stability experimental */
export const EntryToc = <Msg>({
  html,
  headings,
}: Readonly<{ html: Html.H<Msg>; headings: readonly Heading[] }>): Option.Option<
  HtmlElement<Msg, "nav">
> =>
  pipe(
    Option.liftPredicate(headings, Arr.isReadonlyArrayNonEmpty),
    Option.map((items) => {
      const entries = pipe(
        items,
        Arr.map((heading) => TocItem({ html, heading })),
      );
      const frame = Surface(html.nav, { glass: true, padding: "lg", gap: "md" });
      return Text(frame, { size: "sm" })
        .attr("aria-label", messages.text("toc"))
        .children(
          Text(html.p, { size: "xs", caps: true }).children(messages.text("toc")),
          List(html.ol, { gap: "sm" }).children(entries),
        );
    }),
  );
