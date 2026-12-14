import { Link, Text } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import { Array as Arr, Option, pipe } from "effect";
import type { Html } from "effect/ui/html";

import { danceSource } from "#/dance-stage/source.ts";
import { messages } from "#/messages.ts";

/** @stability experimental */
export const DanceCredit = <Msg>(html: Html.H<Msg>): HtmlElement<Msg, "p"> =>
  Text(html.p, { size: "xs", quiet: true }).children(
    ...pipe(
      messages.rich("danceCredit", { performer: danceSource.performer, title: danceSource.title }),
      Arr.map(({ text, tag }) =>
        Option.match(tag, {
          onNone: () => text,
          onSome: () => Link(html, { href: danceSource.url, external: true }).children(text),
        }),
      ),
    ),
  );
