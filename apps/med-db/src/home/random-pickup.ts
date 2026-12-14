import type { HtmlElement } from "@masseater.dev/effect-ui";
import { verbatim, NearEnd } from "@masseater.dev/plover";
import type { LocalizedText } from "@masseater.dev/plover";
import { buttonVariants } from "@r_masseater/react-ui/button-variants";
import { Option, pipe } from "effect";
import { Mount } from "effect/ui";
import type { Html } from "effect/ui/html";

import type { Pickup } from "#/catalog-views/index.ts";
import { messages } from "#/messages.ts";
import { SectionHeading } from "#/ui/index.ts";
import { VideoRow } from "#/video/index.ts";

/** @hime5 med-db.random-pickup.posted */
type Posted = Readonly<{ uploader: string | null; publishedAt: string | null }>;

const posted = ({ uploader, publishedAt }: Posted): LocalizedText =>
  pipe(
    Option.fromNullOr(uploader),
    Option.orElse(() => Option.fromNullOr(publishedAt)),
    Option.getOrElse(() => ""),
    verbatim,
  );

/** @stability experimental */
export type PickupOptions<Msg> = Readonly<{
  drawn: Option.Option<Pickup>;
  reached: Msg;
  redraw: Msg;
}>;

/** @stability experimental */
export const RandomPickup = <Msg>(
  html: Html.H<Msg>,
  { drawn, reached, redraw }: PickupOptions<Msg>,
): HtmlElement<Msg, "section"> => {
  const { videos } = pipe(
    drawn,
    Option.getOrElse((): Pickup => ({ videos: [] })),
  );
  const button = html.button
    .class(buttonVariants({ variant: "outline" }))
    .attr("type", "button")
    .on("click", redraw)
    .children(messages.text("redraw"));
  const header = html.div
    .class("flex items-center justify-between gap-4")
    .children(SectionHeading(html, { title: messages.text("randomPickup") }), button);
  return html.section
    .class("flex min-h-64 flex-col gap-4")
    .onMount(NearEnd().pipe(Mount.map(() => reached)))
    .children(header, VideoRow(html, { videos, describe: posted }));
};
