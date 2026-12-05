import { Html } from "@effect/ui/html";
import { Option, Schema } from "effect";
import { AsyncResult } from "effect/reactivity";

import { ReadProfile, markdownOf, scopesOf, sectionsOf } from "#/entities/watashi/index.ts";
import { AppRoute } from "#/shared/routes/index.ts";
import { Loaded } from "#/shared/ui/index.ts";

import { CopyProfile, WaitBeforeClear } from "./copy-profile.ts";
import { ProfileAside } from "./profile-aside.ts";
import { ProfileDocument } from "./profile-document.ts";
import { ProfileMessage } from "./profile-message.ts";

const CLEARED = "";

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
        AsyncResult.value,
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
      onSuccess: (profile) => {
        const sections = sectionsOf(search)(profile);
        return html.div.class("lg:grid-cols-profile grid items-start gap-5").children(
          ProfileDocument({ html, sections, search, notice: model.notice }),
          ProfileAside({
            html,
            builtAt: profile.builtAt,
            scopes: scopesOf(profile.sections),
            sections,
            search,
          }),
        );
      },
    });
  },
});
