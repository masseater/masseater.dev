import { pages } from "@r_masseater/plover";
import { NotFoundHeading } from "@r_masseater/plover/ui";

import { messages } from "#/config/index.ts";
import { AppRoute } from "#/routes/index.ts";

import { lifePages } from "./life-pages.ts";
import { memoPages } from "./memo-pages.ts";
import { PortalShell } from "./shell/index.ts";
import { toolPages } from "./tool-pages.ts";

/**
 * @hime5 portal.app.app
 * @stability experimental
 */
export const app = pages(AppRoute, {
  shell: PortalShell,
  pages: { ...toolPages, ...memoPages, ...lifePages },
  notFound: {
    head: () => ({
      title: messages.text("notFoundTitle"),
      description: messages.text("notFoundDescription"),
    }),
    view: NotFoundHeading,
  },
  i18n: messages,
});
