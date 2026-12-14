import type { LocalizedText } from "@masseater.dev/plover";
import { Badge, Cluster, Link } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import { Option } from "effect";
import type { Html } from "effect/ui/html";

export const currentOf = (current: boolean): "page" | undefined =>
  Option.getOrUndefined(Option.liftPredicate("page" as const, () => current));

/** @stability experimental */
export const Chip = <Msg>({
  html,
  href,
  current,
}: Readonly<{ html: Html.H<Msg>; href: string; current: boolean }>): HtmlElement<Msg, "a"> =>
  Badge(Link(html, { href, quiet: true }), { outline: true }).attr(
    "aria-current",
    currentOf(current),
  );

/** @stability experimental */
export const ChipLinks = <Msg>({
  html,
  label,
}: Readonly<{ html: Html.H<Msg>; label: LocalizedText }>): HtmlElement<Msg, "ul"> =>
  Cluster(html.ul, { gap: "xs" }).attrs({ "aria-label": label, role: "list" });
