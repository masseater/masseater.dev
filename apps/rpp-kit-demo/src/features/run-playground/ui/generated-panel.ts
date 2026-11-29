import type { Html } from "@effect/ui/html";
import type { HtmlElement } from "@masseater.dev/effect-ui";
import { Option } from "effect";

import { playground } from "#/shared/config/index.ts";

import { Pane } from "./pane.ts";
import { Panel, PanelBody, PanelLabel } from "./panel.ts";

/** @stability experimental */
export const GeneratedPanel = <Msg>(html: Html.H<Msg>): HtmlElement<Msg, "div"> =>
  Panel({
    html,
    className: "h-72 lg:h-auto",
    children: [
      PanelLabel({
        html,
        label: playground.panes.generated,
        note: Option.some(playground.generatedNote),
      }),
      PanelBody({ html, children: [Pane({ html, name: "generated" })] }),
    ],
  });
