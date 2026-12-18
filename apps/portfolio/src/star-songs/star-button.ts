import { formatNumber, shown } from "@masseater.dev/plover";
import { Button, Stack, Text } from "@masseater.dev/plover/ui";
import { Option, Schema } from "effect";
import { Command, Component, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";

import { ReadStars } from "#/star-songs/read-stars.ts";
import { SetStar } from "#/star-songs/set-star.ts";
import { starsLayer } from "#/star-songs/star-client.ts";
import { StarTargetFields, onlyInBrowser } from "#/star-songs/star-http.ts";
import { StarsSchema, starLabel, toggleStar } from "#/star-songs/star-state.ts";
import type { StarState } from "#/star-songs/star-state.ts";

/** @hime5 portfolio.star-button.starred */
const STARRED = "★";

/** @hime5 portfolio.star-button.unstarred */
const UNSTARRED = "☆";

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

const StarButtonNoDeps = Html.component({
  name: "StarButton",
  props: Schema.Struct(StarTargetFields),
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
  view: (html, { override }) =>
    shown(html, html.queries.stars, (fetched) =>
      override.pipe(
        Option.getOrElse(() => fetched),
        foundOf,
        Option.match({
          onNone: () => html.span,
          onSome: (stars) => {
            const glyph = html.span.attr("aria-hidden", "true").children(glyphOf(stars.starred));
            const count = Text(html.span, { size: "xs", numeric: true }).children(
              formatNumber(stars.count),
            );
            return Button(html, {
              variant: "outline",
              size: "icon",
              onPress: StarMessage.Clicked({ current: stars }),
            })
              .attrs({ "aria-label": starLabel(), "aria-pressed": `${stars.starred}` })
              .children(Stack(html.span, { gap: "none", align: "center" }).children(glyph, count));
          },
        }),
      ),
    ),
});

/** @stability experimental */
export const StarButton = StarButtonNoDeps.pipe(Component.provide(starsLayer));
