import { EmptyState } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import type { Html } from "effect/ui/html";

import { messages } from "#/messages.ts";

/** @stability experimental */
export const EntryEmpty = <Msg>(html: Html.H<Msg>): HtmlElement<Msg, "div"> =>
  EmptyState(html, { title: messages.text("empty") });
