import { plain } from "@masseater.dev/plover";
import { Schema } from "effect";

import { AppRoute } from "#/shared/routes/index.ts";

import { ActivityPanel } from "./activity-panel.ts";
import { HomeStats } from "./home-stats.ts";
import { SideCards } from "./side-cards.ts";

/** @hime5 portal.home-page.no-props */
const NO_PROPS = {} as const;

/** @stability experimental */
export const HomePage = plain(
  "HomePage",
  Schema.Struct({ route: AppRoute.subset(["Home"]) }),
  (html, { route }) => {
    const activity = ActivityPanel(html, { key: "activity", props: { route } });
    return html.div
      .class("flex min-w-0 flex-col gap-5")
      .children(
        HomeStats(html, { key: "stats", props: NO_PROPS }),
        html.div
          .class("grid min-w-0 gap-5 xl:grid-cols-3")
          .children(
            html.div.class("min-w-0 xl:col-span-2").children(activity),
            SideCards(html, { key: "side", props: NO_PROPS }),
          ),
      );
  },
);
