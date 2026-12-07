import { CONVERSATION_WRITE_SCOPE } from "@masseater.dev/watashi-protocol";
import { Effect, FileSystem, Option, Path, Redacted, String as Str, pipe } from "effect";

import { asWatashi, issueToken } from "#/shared/api/index.ts";
import type { Settings } from "#/shared/config/index.ts";
import type { JsonError } from "#/shared/lib/errors.ts";
import type { Services } from "#/shared/lib/services.ts";

import { freshAccessToken } from "./credentials.ts";
import type { CredentialsError } from "./credentials.ts";

const OWNER_ONLY = 0o600;

const LABEL = "watashi CLI";

const tokenPath = (home: string): Effect.Effect<string, never, Path.Path> =>
  Effect.service(Path.Path).pipe(Effect.map((path) => path.join(home, "push-token")));

const stored = (
  home: string,
): Effect.Effect<Option.Option<Redacted.Redacted>, never, FileSystem.FileSystem | Path.Path> =>
  Effect.gen(function* load() {
    const fs = yield* FileSystem.FileSystem;
    const file = yield* tokenPath(home);
    const text = yield* Effect.option(fs.readFileString(file));
    return pipe(
      text,
      Option.map(Str.trim),
      Option.filter(Str.isNonEmpty),
      Option.map(Redacted.make),
    );
  });

const saved = (
  home: string,
  token: string,
): Effect.Effect<void, CredentialsError, FileSystem.FileSystem | Path.Path> =>
  Effect.gen(function* save() {
    const fs = yield* FileSystem.FileSystem;
    const file = yield* tokenPath(home);
    yield* fs.makeDirectory(home, { recursive: true });
    yield* fs.writeFileString(file, token, { mode: OWNER_ONLY });
    yield* fs.chmod(file, OWNER_ONLY);
  });

const issued = (
  current: Settings,
  access: Redacted.Redacted,
): Effect.Effect<Redacted.Redacted, CredentialsError | JsonError, Services> =>
  asWatashi({ url: current.url, authorization: access })(
    issueToken({ scope: CONVERSATION_WRITE_SCOPE, label: LABEL }),
  ).pipe(
    Effect.tap(({ token }) => saved(current.home, token)),
    Effect.map(({ token }) => Redacted.make(token)),
  );

const issuedWithLogin = (
  current: Settings,
): Effect.Effect<Option.Option<Redacted.Redacted>, CredentialsError | JsonError, Services> =>
  freshAccessToken(current.home).pipe(
    Effect.flatMap(
      Option.match({
        onNone: () => Effect.succeedNone,
        onSome: (access) => issued(current, access).pipe(Effect.asSome),
      }),
    ),
  );

/** @internal */
export const pushToken = (
  current: Settings,
): Effect.Effect<Option.Option<Redacted.Redacted>, CredentialsError | JsonError, Services> =>
  Option.match(current.token, {
    onSome: Effect.succeedSome,
    onNone: () =>
      stored(current.home).pipe(
        Effect.flatMap(
          Option.match({
            onSome: Effect.succeedSome,
            onNone: () => issuedWithLogin(current),
          }),
        ),
      ),
  });
