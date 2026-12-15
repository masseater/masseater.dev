import { shown, together } from "@masseater.dev/plover";
import { Stack } from "@masseater.dev/plover/ui";
import { Schema } from "effect";
import { Html } from "effect/ui/html";

import { ReadCredentials } from "#/credential/index.ts";
import { ReadMoney } from "#/money/index.ts";
import { ReadMemoProjects } from "#/watashi/index.ts";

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
    Stack(html.div, { gap: "lg" }).children(
      shown(html, together({ states: html.queries.credentials }), ({ states }) =>
        AttentionCard({ html, states }),
      ),
      shown(html, html.queries.money, (overview) =>
        MoneyMiniCard({ html, months: overview.months }),
      ),
      shown(html, html.queries.projects, ({ projects }) => ProjectsCard({ html, projects })),
    ),
});
