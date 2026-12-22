import { CredentialsFromEnv } from "@distilled.cloud/cloudflare/Credentials";
import { queryDatabase } from "@distilled.cloud/cloudflare/d1";
import { Config, Console, Effect, Schema } from "effect";
import { Command } from "effect/cli";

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

/**
 * @hime5 d1-query.d1-query-command.command
 * @internal
 */
export const command = Command.make("d1-query", {}, () => d1Query).pipe(
  Command.provide(CredentialsFromEnv),
);
