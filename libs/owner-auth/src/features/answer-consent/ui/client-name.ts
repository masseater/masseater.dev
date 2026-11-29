import { Query } from "@effect/ui";
import { Effect, Schema } from "effect";

import { fetchClientName } from "#/features/answer-consent/model/consent.ts";

const UNKNOWN_CLIENT = "unknown-client" as const;

/** @stability experimental */
export class ClientName extends Query.Service<ClientName>()("answer-consent/ClientName", {
  args: { clientId: Schema.String },
  success: Schema.String,
  error: Schema.Literal(UNKNOWN_CLIENT),
  staleTime: "30 seconds",
}) {
  public static readonly layer = this.toLayer(
    Effect.succeed(({ clientId }) =>
      Effect.tryPromise({
        try: () => fetchClientName(clientId),
        catch: () => UNKNOWN_CLIENT,
      }),
    ),
  );
}
