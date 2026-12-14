import type { HtmlElement } from "@masseater.dev/effect-ui";
import { verbatim } from "@masseater.dev/plover";
import { Array as Arr, pipe } from "effect";
import type { Html } from "effect/ui/html";

import type { Direction } from "#/site-nav/direction.ts";
import { socialLinks } from "#/site-nav/social-links.ts";

import { LinkList } from "./link-list.ts";

/** @stability experimental */
export const SocialLinkList = <Msg>({
  html,
  direction,
}: Readonly<{ html: Html.H<Msg>; direction: Direction }>): HtmlElement<Msg, "ul"> =>
  LinkList({ html, direction }).children(
    pipe(
      socialLinks,
      Arr.map(({ label, href, transition }) =>
        html.li
          .key(href)
          .children(
            html.a
              .class("stage-link vt-named px-2 py-3")
              .attr("href", href)
              .style({ "--vt": transition })
              .attr("translate", "no")
              .children(verbatim(label)),
          ),
      ),
    ),
  );
