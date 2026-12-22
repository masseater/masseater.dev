import { CredentialsFromEnv } from "@distilled.cloud/cloudflare/Credentials";
import {
  listAccessAiControlMcpPortals,
  listAccessAiControlMcpServers,
  listAccessApplicationsForAccount,
  syncAccessAiControlMcpServer,
} from "@distilled.cloud/cloudflare/zero-trust";
import { Config, Console, Effect, Schema, Stream } from "effect";
import { Command } from "effect/cli";

const encodeJson = Schema.encodeEffect(Schema.fromJsonString(Schema.Unknown));

const print = (label: string, value: unknown): Effect.Effect<void, Schema.SchemaError> =>
  encodeJson(value).pipe(Effect.flatMap((json) => Console.log(`${label} ${json}`)));

const syncServer = Effect.fn(
  function* syncServer(accountId: string, id: string) {
    const result = yield* syncAccessAiControlMcpServer({ accountId, id });
    yield* print(id, result);
  },
  (effect, _accountId, id) =>
    effect.pipe(
      Effect.tapError((failure) => Console.log(id, failure)),
      Effect.ignore,
    ),
);

/** @hime5 mcp-portal.status-command.status */
const status = Effect.gen(function* status() {
  const accountId = yield* Config.String("CLOUDFLARE_ACCOUNT_ID");
  const servers = yield* Stream.runCollect(listAccessAiControlMcpServers.items({ accountId }));
  yield* Effect.forEach(servers, ({ id }) => syncServer(accountId, id), {
    concurrency: 1,
    discard: true,
  });
  const portals = yield* Stream.runCollect(listAccessAiControlMcpPortals.items({ accountId }));
  yield* Effect.forEach(
    portals,
    ({ id, hostname, codeMode, allowCodeMode, servers: portalServers }) =>
      print("portal", { id, hostname, codeMode, allowCodeMode, servers: portalServers }),
    { concurrency: 1, discard: true },
  );
  const applications = yield* Stream.runCollect(
    listAccessApplicationsForAccount.items({ accountId }),
  );
  yield* Effect.forEach(applications, (application) => print("application", application), {
    concurrency: 1,
    discard: true,
  });
});

/**
 * @hime5 mcp-portal.status-command.command
 * @internal
 */
export const command = Command.make("status", {}, () => status).pipe(
  Command.provide(CredentialsFromEnv),
);
