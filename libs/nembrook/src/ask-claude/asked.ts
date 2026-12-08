import { Icon } from "@masseater.dev/effect-ui";
import type { HtmlElement } from "@masseater.dev/effect-ui";
import { Boolean as Bool } from "effect";
import type { Html } from "effect/ui/html";
import { Clock, Send } from "lucide";

import { jst } from "#/format.ts";
import type { Request } from "#/project/index.ts";

/** @stability experimental */
export const Asked = <Msg>({
  html,
  request,
}: Readonly<{ html: Html.H<Msg>; request: Request }>): HtmlElement<Msg, "span"> =>
  html.span.class("cap asked").children(
    Icon({
      html,
      node: Bool.match(request.sent === true, { onFalse: () => Clock, onTrue: () => Send }),
    }),
    jst(request.created ?? ""),
  );
