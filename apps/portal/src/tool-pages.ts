import { page } from "@r_masseater/plover";
import type { pages } from "@r_masseater/plover";

import { CredentialsPage } from "#/credentials/index.ts";
import { HomePage } from "#/home/index.ts";
import { MoneyPage } from "#/money-page/index.ts";
import { AppRoute } from "#/routes/index.ts";
import { SchedulePage } from "#/schedule-page/index.ts";
import { SchedulesPage } from "#/schedules/index.ts";
import { SearchPage } from "#/search/index.ts";
import { SlidesPage } from "#/slides/index.ts";

import { described } from "./page-head.ts";

/**
 * @hime5 portal.tool-pages.tool-pages
 * @stability experimental
 */
export const toolPages: Pick<
  Parameters<typeof pages<typeof AppRoute, "private">>[1]["pages"],
  "Home" | "Money" | "Slides" | "Credentials" | "Schedules" | "Schedule" | "Search"
> = {
  Home: page(HomePage, {
    props: (route) => ({ route }),
    key: AppRoute.printPath,
    head: described((catalog) => catalog.text("descHome")),
  }),
  Money: page(MoneyPage, {
    props: (route) => ({ route }),
    key: AppRoute.printPath,
    head: described((catalog) => catalog.text("descMoney")),
  }),
  Slides: page(SlidesPage, {
    props: (route) => ({ route }),
    key: AppRoute.printPath,
    head: described((catalog) => catalog.text("descSlides")),
  }),
  Credentials: page(CredentialsPage, {
    props: (route) => ({ route }),
    key: AppRoute.printPath,
    head: described((catalog) => catalog.text("descCredentials")),
  }),
  Schedules: page(SchedulesPage, {
    props: (route) => ({ route }),
    key: AppRoute.printPath,
    head: described((catalog) => catalog.text("descSchedules")),
  }),
  Schedule: page(SchedulePage, {
    props: (route) => ({ route }),
    key: AppRoute.printPath,
    head: described((catalog) => catalog.text("descSchedule")),
  }),
  Search: page(SearchPage, {
    props: (route) => ({ route }),
    key: AppRoute.printPath,
    head: described((catalog) => catalog.text("descSearch")),
  }),
};
