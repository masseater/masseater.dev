import { verbatim } from "@masseater.dev/plover";
import { Cluster, Link, Morph, Text } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import { Array as Arr, pipe } from "effect";
import type { Html } from "effect/ui/html";

import { socialLinks } from "#/site-nav/social-links.ts";

/** @stability experimental */
export const SocialLinkList = <Msg>(html: Html.H<Msg>): HtmlElement<Msg, "ul"> =>
  Text(Cluster(html.ul, { justify: "center", gap: "lg" }), { size: "sm", caps: true }).children(
    pipe(
      socialLinks,
      Arr.map(({ label, href, transition }) =>
        html.li
          .key(href)
          .children(
            Morph(Link(html, { href, quiet: true }).attr("translate", "no"), transition).children(
              verbatim(label),
            ),
          ),
      ),
    ),
  );
