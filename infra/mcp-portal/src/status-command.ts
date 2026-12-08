import { CredentialsFromEnv } from "@distilled.cloud/cloudflare/Credentials";
import {
  listAccessAiControlMcpPortals,
  listAccessAiControlMcpServers,
  listAccessApplicationsForAccount,
  syncAccessAiControlMcpServer,
} from "@distilled.cloud/cloudflare/zero-trust";
import { runMain } from "@r_masseater/node-repo/node-main";
import { Config, Console, Effect, Layer, Schema, Stream } from "effect";

const encodeJson = Schema.encodeEffect(Schema.fromJsonString(Schema.Unknown));

const print = (label: string, value: unknown): Effect.Effect<void, Schema.SchemaError> =>
  encodeJson(value).pipe(Effect.flatMap((json) => Console.log(`${label} ${json}`)));

const syncServer = Effect.fn("syncServer")(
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

export const runStatus = (): void => {
  CredentialsFromEnv.pipe(
    Layer.build,
    Effect.flatMap((context) => Effect.provideContext(status, context)),
    Effect.scoped,
    runMain("mcp-portal-status"),
  );
};
