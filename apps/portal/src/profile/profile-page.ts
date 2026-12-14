import { settled } from "@masseater.dev/plover";
import { Option, Schema } from "effect";
import { Html } from "effect/ui/html";

import { AppRoute } from "#/routes/index.ts";
import { Loaded } from "#/ui/index.ts";
import { ReadProfile, markdownOf, sectionsOf } from "#/watashi/index.ts";

import { CopyProfile, WaitBeforeClear } from "./copy-profile.ts";
import { ProfileLayout } from "./profile-layout.ts";
import { ProfileMessage } from "./profile-message.ts";

/** @hime5 portal.profile-page.cleared */
const CLEARED = "";

/** @hime5 portal.profile-page.next */
const NEXT = 1;

/** @stability experimental */
export const ProfilePage = Html.component({
  name: "ProfilePage",
  props: Schema.Struct({ route: AppRoute.subset(["Profile"]) }),
  model: Schema.Struct({ notice: Schema.String, turn: Schema.Int }),
  message: ProfileMessage,
  queries: { profile: { query: ReadProfile, args: () => ({}) } },
  restore: (model) => ({ ...model, notice: CLEARED }),
}).make({
  init: () => ({ notice: CLEARED, turn: 0 }),
  update: {
    ClickedCopy: (step) =>
      step.queries.profile.pipe(
        settled,
        Option.match({
          onNone: () => step.model,
          onSome: (profile) => {
            const markdown = markdownOf(sectionsOf(step.props.route.search)(profile));
            return step
              .evolve({ notice: CLEARED, turn: (turn) => turn + NEXT })
              .run(CopyProfile.make({ markdown }));
          },
        }),
      ),
    CompletedCopyProfile: (step, { text }) =>
      step.evolve({ notice: text }).run(WaitBeforeClear.make({ turn: step.model.turn })),
    CompletedWaitBeforeClear: (step, { turn }) => {
      if (turn !== step.model.turn) {
        return step.model;
      }
      return step.evolve({ notice: CLEARED });
    },
  },
  view: (html, model) => {
    const { search } = html.props.route;
    return Loaded({
      html,
      result: html.queries.profile,
      onSuccess: (profile) => ProfileLayout({ html, profile, search, notice: model.notice }),
    });
  },
});
