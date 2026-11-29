import type { Html } from "@effect/ui/html";
import { Icon } from "@masseater.dev/effect-ui";
import type { HtmlElement } from "@masseater.dev/effect-ui";
import { Boolean as Bool } from "effect";
import { Clock, Send } from "lucide";

import type { Request } from "#/entities/project/index.ts";
import { jst } from "#/shared/lib/format.ts";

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
