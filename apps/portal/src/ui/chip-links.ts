import type { verbatim } from "@r_masseater/plover";
import { Badge, Cluster, Link } from "@r_masseater/plover/ui";
import type { hrefOf } from "@r_masseater/plover/ui";
import { Option } from "effect";
import type { Html } from "effect/ui/html";

import type { AppRoute } from "#/routes/index.ts";

type AppHref = ReturnType<typeof hrefOf<typeof AppRoute>>;

type LocalizedText = ReturnType<typeof verbatim>;

export const currentOf = (current: boolean): Option.Option<"page"> =>
  Option.liftPredicate("page" as const, () => current);

/** @stability experimental */
export const Chip = <Msg>({
  html,
  href,
  current,
}: Readonly<{ html: Html.H<Msg>; href: AppHref; current: boolean }>): ReturnType<
  Html.H<Msg>["a"]["attr"]
> =>
  Badge(Link(html, { href, quiet: true }), { outline: true }).attr(
    "aria-current",
    Option.getOrUndefined(currentOf(current)),
  );

/** @stability experimental */
export const ChipLinks = <Msg>({
  html,
  label,
}: Readonly<{ html: Html.H<Msg>; label: LocalizedText }>): ReturnType<Html.H<Msg>["ul"]["attr"]> =>
  Cluster(html.ul, { gap: "xs" }).attrs({ "aria-label": label, role: "list" });
