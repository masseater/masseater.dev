import { settled } from "@masseater.dev/plover";
import { Option, Schema, pipe } from "effect";
import { Command, Component, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";

import { CategorySchema } from "#/entry/index.ts";
import { ReadStars } from "#/star-songs/read-stars.ts";
import { SetStar } from "#/star-songs/set-star.ts";
import { starsLayer } from "#/star-songs/star-client.ts";
import { onlyInBrowser } from "#/star-songs/star-http.ts";
import { StarsSchema, toggleStar } from "#/star-songs/star-state.ts";
import type { StarState } from "#/star-songs/star-state.ts";

/** @hime5 portfolio.star-button.star-label */
const STAR_LABEL = "スター";

/** @hime5 portfolio.star-button.starred */
const STARRED = "★";

/** @hime5 portfolio.star-button.unstarred */
const UNSTARRED = "☆";

/** @hime5 portfolio.star-button.pending-count */
const PENDING_COUNT = 0;

/** @hime5 portfolio.star-songs.star-button.star-message */
const StarMessage = UiSchema.TaggedEnum({
  Clicked: { current: StarsSchema },
  Settled: { stars: StarsSchema },
  Failed: { current: StarsSchema },
});

type Found = Extract<StarState, Readonly<{ status: "found" }>>;

const foundOf = (stars: StarState): Option.Option<Found> =>
  Option.liftPredicate(stars, (state): state is Found => state.status === "found");

const glyphOf = (starred: boolean): string =>
  Option.match(Option.liftPredicate(starred, Boolean), {
    onNone: () => UNSTARRED,
    onSome: () => STARRED,
  });

/** @hime5 portfolio.star-button.button-class */
const BUTTON_CLASS =
  "glass-surface hover:bg-background/60 hover:text-foreground focus-visible:text-foreground aria-pressed:text-foreground flex aspect-square size-14 shrink-0 cursor-pointer flex-col items-center justify-center gap-1 rounded-full leading-none transition-colors disabled:cursor-default";

/** @hime5 portfolio.star-songs.star-button.face */
type Face = Readonly<{
  found: Option.Option<Found>;
  pending: boolean;
  starred: boolean;
  missing: boolean;
  count: string;
}>;

const faceOf = (current: Option.Option<StarState>): Face => {
  const found = pipe(
    current,
    Option.flatMap((stars) => foundOf(stars)),
  );
  return {
    found,
    pending: Option.isNone(current),
    starred: pipe(
      found,
      Option.exists(({ starred }) => starred),
    ),
    missing: pipe(
      current,
      Option.exists(({ status }) => status === "missing"),
    ),
    count: String(
      Option.match(found, { onNone: () => PENDING_COUNT, onSome: ({ count }) => count }),
    ),
  };
};

const StarButtonNoDeps = Html.component({
  name: "StarButton",
  props: Schema.Struct({ category: CategorySchema, slug: Schema.String }),
  model: Schema.Struct({ override: Schema.Option(StarsSchema) }),
  message: StarMessage,
  queries: {
    stars: {
      query: ReadStars,
      args: ({ props }) => onlyInBrowser({ category: props.category, slug: props.slug }),
    },
  },
}).make({
  init: () => ({ override: Option.none() }),
  update: {
    Clicked: (step, { current }) => {
      const starred = Option.exists(foundOf(current), (found) => !found.starred);
      return step.set({ override: Option.some(toggleStar(starred)(current)) }).run(
        SetStar.make({ ...step.props, starred }).pipe(
          Command.match({
            onSuccess: (stars) => StarMessage.Settled({ stars }),
            onFailure: () => StarMessage.Failed({ current }),
          }),
        ),
      );
    },
    Settled: (step, { stars }) => step.set({ override: Option.some(stars) }),
    Failed: (step, { current }) => step.set({ override: Option.some(current) }),
  },
  view: (html, { override }) => {
    const fetched = settled(html.queries.stars);
    const face = override.pipe(
      Option.orElse(() => fetched),
      faceOf,
    );
    if (face.missing) {
      return html.span;
    }
    const button = html.button
      .attrs({
        type: "button",
        "aria-label": STAR_LABEL,
        "aria-pressed": `${face.starred}`,
        "aria-busy": `${face.pending}`,
      })
      .disabled(face.pending)
      .class(BUTTON_CLASS)
      .children(
        html.span.attr("aria-hidden", "true").class("text-base").children(glyphOf(face.starred)),
        html.span.class("tabular-nums", face.pending && "invisible").children(face.count),
      );
    return Option.match(face.found, {
      onNone: () => button,
      onSome: (stars) => button.on("click", StarMessage.Clicked({ current: stars })),
    });
  },
});

/** @stability experimental */
export const StarButton = StarButtonNoDeps.pipe(Component.provide(starsLayer));
