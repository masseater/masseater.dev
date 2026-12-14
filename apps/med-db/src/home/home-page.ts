import type { LocalizedText } from "@masseater.dev/plover";
import { settled } from "@masseater.dev/plover";
import { Stack } from "@masseater.dev/plover/ui";
import { Array as Arr, Number as Num, Option, Schema, pipe } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";

import { PickupCatalog, ReadHome, withPickup } from "#/read-catalog/index.ts";
import { AppRoute } from "#/routes/index.ts";
import { messages, Titled } from "#/ui/index.ts";
import { VideoList } from "#/video/index.ts";

import { Hero } from "./hero.ts";
import { RandomPickup } from "./random-pickup.ts";

/** @hime5 med-db.home-page.home-message */
const HomeMessage = UiSchema.TaggedEnum({ ToggledDanmaku: {}, ReachedPickup: {}, Redrew: {} });

/** @hime5 med-db.home-page.undrawn */
const UNDRAWN = 0;

/** @hime5 med-db.home-page.next */
const NEXT = 1;

const partCount = ({ partCount: count }: Readonly<{ partCount: number }>): LocalizedText =>
  messages.text("partCount", { count });

const titleOf = ({ title }: Readonly<{ title: string }>): string => title;

const HomePageNoDeps = Html.component({
  name: "HomePage",
  props: Schema.Struct({ route: AppRoute.subset(["Home"]) }),
  model: Schema.Struct({ playing: Schema.Boolean, round: Schema.Int }),
  message: HomeMessage,
  queries: {
    home: { query: ReadHome, args: () => ({}) },
    pickup: {
      query: PickupCatalog,
      args: ({ model }) =>
        pipe(
          Option.liftPredicate(model.round, (round) => round > UNDRAWN),
          Option.map((round) => ({ round })),
          Option.getOrUndefined,
        ),
    },
  },
}).make({
  init: () => ({ playing: true, round: UNDRAWN }),
  update: {
    ToggledDanmaku: (step) => step.evolve({ playing: (playing) => !playing }),
    ReachedPickup: (step) => step.evolve({ round: (round) => Num.max(round, NEXT) }),
    Redrew: (step) => step.evolve({ round: Num.increment }),
  },
  view: (html, model) => {
    const home = settled(html.queries.home);
    const songTitles = pipe(
      home,
      Option.map(({ songs }) => pipe(songs, Arr.map(titleOf))),
      Option.getOrElse((): readonly string[] => []),
    );
    const videos = pipe(
      home,
      Option.map((found) => found.videos),
      Option.getOrElse(() => []),
    );
    const hero = Hero(html, {
      songTitles,
      stats: pipe(
        home,
        Option.map(({ stats }) => stats),
      ),
      playing: model.playing,
      toggled: HomeMessage.ToggledDanmaku(),
    });
    const featured = VideoList(html, { videos, describe: partCount });
    return Stack(html.div, { gap: "xl" }).children(
      hero,
      RandomPickup(html, {
        drawn: settled(html.queries.pickup),
        reached: HomeMessage.ReachedPickup(),
        redraw: HomeMessage.Redrew(),
      }),
      Titled(html, { title: messages.text("featured") }, featured),
    );
  },
});

/** @stability experimental */
export const HomePage = HomePageNoDeps.pipe(withPickup);
