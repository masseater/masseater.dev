import { Html } from "@effect/ui/html";
import { Schema } from "effect";

import { ReadCredentials } from "#/entities/credential/index.ts";
import { ReadMoney } from "#/entities/money/index.ts";
import { ReadMemoProjects } from "#/entities/watashi/index.ts";
import { Loaded, LoadedList } from "#/shared/ui/index.ts";

import { AttentionCard } from "./attention-card.ts";
import { MoneyMiniCard } from "./money-mini-card.ts";
import { ProjectsCard } from "./projects-card.ts";

/** @stability experimental */
export const SideCards = Html.component({
  name: "SideCards",
  props: Schema.Struct({}),
  model: Schema.Struct({}),
  message: Schema.Never,
  queries: {
    credentials: { query: ReadCredentials, args: () => ({}) },
    money: { query: ReadMoney, args: () => ({}) },
    projects: { query: ReadMemoProjects, args: () => ({}) },
  },
}).make({
  init: () => ({}),
  update: (step) => step.model,
  view: (html) =>
    html.div.class("flex min-w-0 flex-col gap-5").children(
      LoadedList({
        html,
        result: html.queries.credentials,
        onEmpty: () => AttentionCard({ html, states: [] }),
        onSuccess: (states) => AttentionCard({ html, states }),
      }),
      Loaded({
        html,
        result: html.queries.money,
        onSuccess: (overview) => MoneyMiniCard({ html, months: overview.months }),
      }),
      Loaded({
        html,
        result: html.queries.projects,
        onSuccess: ({ projects }) => ProjectsCard({ html, projects }),
      }),
    ),
});
