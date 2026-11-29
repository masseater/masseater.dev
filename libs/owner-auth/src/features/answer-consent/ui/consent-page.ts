import type { View } from "@effect/ui";
import type { Html } from "@effect/ui/html";
import { Option, Schema } from "effect";

import { CONSENT_SEARCH } from "#/features/answer-consent/model/consent.ts";

import { ConsentPrompt } from "./consent-prompt.ts";

const ConsentSearch = Schema.Struct(CONSENT_SEARCH);

/** @stability experimental */
export type ConsentPageOptions = Readonly<{ scope: string; search: typeof ConsentSearch.Type }>;

/** @stability experimental */
export const ConsentPage = <Msg>(
  html: Html.H<Msg>,
  { scope, search }: ConsentPageOptions,
): readonly View.Node<Msg>[] =>
  Option.match(Option.fromUndefinedOr(search.client_id), {
    onNone: () => [],
    onSome: (clientId) => [
      ConsentPrompt(html, {
        key: clientId,
        props: {
          scope,
          clientId,
          redirectUri: Option.fromUndefinedOr(search.redirect_uri),
          requestedScope: Option.fromUndefinedOr(search.scope),
        },
      }),
    ],
  });
