import { NATIVE_SELECT_CLASS } from "@r_masseater/react-ui/native-select-class";
import type { Html } from "effect/ui/html";

import type { HtmlElement } from "#/element-types.ts";

/** @stability experimental */
export const NativeSelect = <Msg>(html: Html.H<Msg>): HtmlElement<Msg, "select"> =>
  html.select.class(NATIVE_SELECT_CLASS).attr("data-slot", "native-select");
