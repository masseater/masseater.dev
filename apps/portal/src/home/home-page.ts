import { plain } from "@masseater.dev/plover";
import { Split, Stack } from "@masseater.dev/plover/ui";
import { Schema } from "effect";

import { AppRoute } from "#/routes/index.ts";

import { ActivityPanel } from "./activity-panel.ts";
import { HomeStats } from "./home-stats-view.ts";
import { SideCards } from "./side-cards.ts";

/** @hime5 portal.home-page.no-props */
const NO_PROPS = {} as const;

/** @stability experimental */
export const HomePage = plain(
  "HomePage",
  Schema.Struct({ route: AppRoute.subset(["Home"]) }),
  (html, { route }) => {
    const activity = ActivityPanel(html, { key: "activity", props: { route } });
    return Stack(html.div, { gap: "lg" }).children(
      HomeStats(html, { key: "stats", props: NO_PROPS }),
      Split(html.div, { gap: "lg", side: "end", width: "md" }).children(
        activity,
        SideCards(html, { key: "side", props: NO_PROPS }),
      ),
    );
  },
);
