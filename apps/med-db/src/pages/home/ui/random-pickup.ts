import { Mount } from "@effect/ui";
import type { Html } from "@effect/ui/html";
import type { HtmlElement } from "@masseater.dev/effect-ui";
import { NearEnd } from "@masseater.dev/plover";
import { buttonVariants } from "@masseater.dev/ui/button-variants";
import { Option, pipe } from "effect";

import type { Pickup } from "#/entities/catalog/index.ts";
import { VideoList } from "#/entities/video/index.ts";
import { SectionHeading } from "#/shared/ui/index.ts";

import { PickedSongs } from "./picked-songs.ts";

const TITLE = "ランダムピックアップ";

const REDRAW = "もう一度引く";

type Posted = Readonly<{ uploader: string | null; publishedAt: string | null }>;

const posted = ({ uploader, publishedAt }: Posted): string =>
  pipe(
    Option.fromNullOr(uploader),
    Option.orElse(() => Option.fromNullOr(publishedAt)),
    Option.getOrElse(() => ""),
  );

type PickupOptions<Msg> = Readonly<{
  drawn: Option.Option<Pickup>;
  reached: Msg;
  redraw: Msg;
}>;

/**
 * Two random videos and songs, drawn once the section comes near and again on request.
 *
 * @stability experimental
 */
export const RandomPickup = <Msg>(
  html: Html.H<Msg>,
  { drawn, reached, redraw }: PickupOptions<Msg>,
): HtmlElement<Msg, "section"> => {
  const { videos, songs } = pipe(
    drawn,
    Option.getOrElse((): Pickup => ({ videos: [], songs: [] })),
  );
  const button = html.button
    .class(buttonVariants({ variant: "outline" }))
    .attr("type", "button")
    .on("click", redraw)
    .children(REDRAW);
  const header = html.div
    .class("flex items-center justify-between gap-4")
    .children(SectionHeading(html, { title: TITLE }), button);
  return html.section
    .class("flex min-h-80 flex-col gap-4")
    .onMount(NearEnd().pipe(Mount.map(() => reached)))
    .children(header, VideoList(html, { videos, describe: posted }), PickedSongs(html, songs));
};
