import type { HtmlElement } from "@masseater.dev/effect-ui";
import { Option, pipe } from "effect";
import type { Html } from "effect/ui/html";

/** @hime5 med-db.video-thumbnail.play-mark */
const PLAY_MARK = "▶";

/** @hime5 med-db.video-thumbnail.size */
const SIZE = { width: "320", height: "180" } as const;

/** @hime5 med-db.video-thumbnail.loading */
const LOADING = {
  lcp: { loading: "eager", fetchpriority: "high" },
  lazy: { loading: "lazy", fetchpriority: "auto" },
} as const;

/** @stability experimental */
export type ThumbnailPriority = keyof typeof LOADING;

/** @stability experimental */
export const VideoThumbnail = <Msg>(
  html: Html.H<Msg>,
  { src, priority }: Readonly<{ src: string | null; priority: ThumbnailPriority }>,
): HtmlElement<Msg, "span"> => {
  const image = pipe(
    Option.fromNullOr(src),
    Option.map((url) =>
      html.img
        .class(
          "absolute inset-0 size-full object-cover transition-transform duration-300 motion-safe:group-hover:scale-105",
        )
        .attrs({
          src: url,
          alt: "",
          ...SIZE,
          ...LOADING[priority],
          decoding: "async",
          referrerpolicy: "no-referrer",
        }),
    ),
    Option.toArray,
  );
  return html.span
    .class(
      "bg-screen text-muted-foreground relative flex aspect-video items-center justify-center overflow-hidden rounded-lg text-2xl",
    )
    .children(html.span.attr("aria-hidden", "true").children(PLAY_MARK), ...image);
};
