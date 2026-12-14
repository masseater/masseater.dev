import type { HtmlElement } from "@masseater.dev/effect-ui";
import { verbatim } from "@masseater.dev/plover";
import { Option } from "effect";
import type { Html } from "effect/ui/html";

import { playground } from "#/config/index.ts";
import { messages } from "#/messages.ts";

import { Pane } from "./pane.ts";
import { Panel, PanelBody, PanelLabel } from "./panel.ts";

/** @stability experimental */
export const GeneratedPanel = <Msg>(html: Html.H<Msg>): HtmlElement<Msg, "div"> => {
  const note = messages.text("generatedNote");
  return Panel({
    html,
    className: "h-72 lg:h-auto",
    children: [
      PanelLabel({
        html,
        label: verbatim(playground.panes.generated),
        note: Option.some(note),
      }),
      PanelBody({ html, children: [Pane({ html, name: "generated" })] }),
    ],
  });
};
