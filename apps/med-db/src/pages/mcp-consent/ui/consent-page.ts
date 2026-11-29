import type { View } from "@effect/ui";
import type { Html } from "@effect/ui/html";
import { ConsentPrompt } from "@masseater.dev/owner-auth/ui";
import { Option } from "effect";

import type { ConsentRoute } from "#/shared/routes/index.ts";

const SCOPE = "曲・動画・担当者の登録と編集を許可します";

/** @stability experimental */
export const ConsentPage = <Msg>({
  html,
  route,
}: Readonly<{ html: Html.H<Msg>; route: typeof ConsentRoute.Type }>): readonly View.Node<Msg>[] =>
  Option.match(Option.fromUndefinedOr(route.search.client_id), {
    onNone: () => [],
    onSome: (clientId) => [
      ConsentPrompt(html, {
        key: clientId,
        props: {
          scope: SCOPE,
          clientId,
          redirectUri: Option.fromUndefinedOr(route.search.redirect_uri),
          requestedScope: Option.fromUndefinedOr(route.search.scope),
        },
      }),
    ],
  });
