import { CredentialsFromEnv } from "@distilled.cloud/cloudflare/Credentials";
import { queryDatabase } from "@distilled.cloud/cloudflare/d1";
import { runMain } from "@r_masseater/node-repo/node-main";
import { Config, Console, Effect, Layer, Schema } from "effect";
import { FetchHttpClient } from "effect/http";

const encodeJson = Schema.encodeEffect(Schema.fromJsonString(Schema.Unknown));

/** @hime5 d1-query.d1-query-command.d1-query */
const d1Query = Effect.gen(function* d1Query() {
  const accountId = yield* Config.String("CLOUDFLARE_ACCOUNT_ID");
  const databaseId = yield* Config.String("DATABASE_ID");
  const sql = yield* Config.String("SQL");
  const page = yield* queryDatabase({ accountId, databaseId, sql });
  const json = yield* encodeJson(page.result);
  yield* Console.log(json);
});

/** @hime5 d1-query.d1-query-command.services */
const services = CredentialsFromEnv.pipe(Layer.provideMerge(FetchHttpClient.layer));

export const runD1Query = (): void => {
  services.pipe(
    Layer.build,
    Effect.flatMap((context) => Effect.provideContext(d1Query, context)),
    Effect.scoped,
    runMain("d1-query"),
  );
};
