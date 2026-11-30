import type { Html } from "@effect/ui/html";

import { CredentialsPage } from "#/pages/credentials/index.ts";
import { HomePage } from "#/pages/home/index.ts";
import { MoneyPage } from "#/pages/money/index.ts";
import { SchedulePage } from "#/pages/schedule/index.ts";
import { SchedulesPage } from "#/pages/schedules/index.ts";
import { SearchPage } from "#/pages/search/index.ts";
import { SlidesPage } from "#/pages/slides/index.ts";

import { mount } from "./mount-page.ts";
import type { Pages } from "./mount-page.ts";
import type { ShellMessageValue } from "./shell-message.ts";

/** @stability experimental */
export const toolPages = (
  html: Html.H<ShellMessageValue>,
): Pages<"Home" | "Money" | "Slides" | "Credentials" | "Schedules" | "Schedule" | "Search"> => ({
  Home: mount(html, HomePage),
  Money: mount(html, MoneyPage),
  Slides: mount(html, SlidesPage),
  Credentials: mount(html, CredentialsPage),
  Schedules: mount(html, SchedulesPage),
  Schedule: mount(html, SchedulePage),
  Search: mount(html, SearchPage),
});
