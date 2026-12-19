import { Context, DateTime, Effect, Option, String as Str } from "effect";

import { inviteUrl, ownedApplication, Rejected } from "#/api/index.ts";
import { ARM_LEAD, AUDIO_KEY, BASE_PATH } from "#/config/index.ts";
import { nextPlayAt } from "#/perform-alarm/index.ts";

/** @hime5 three-twelve.routes.player-rpc */
export type PlayerRpc = Readonly<{
  setToken: (token: string) => Effect.Effect<void>;
  isToken: (token: string) => Effect.Effect<boolean>;
  arm: (startAt: number) => Effect.Effect<void>;
  lastRun: () => Effect.Effect<unknown>;
}>;

/** @hime5 three-twelve.routes.audio-store */
export type AudioStore = Readonly<{
  put: (
    key: string,
    body: ReadableStream | null,
    options: Readonly<{ httpMetadata: Readonly<{ contentType: string }> }>,
  ) => Promise<unknown>;
}>;

/** @hime5 three-twelve.routes.limiter */
export type Limiter = Readonly<{
  limit: (options: Readonly<{ key: string }>) => Promise<Readonly<{ success: boolean }>>;
}>;

/** @hime5 three-twelve.routes.stage-bindings */
type StageBindings = Readonly<{ player: PlayerRpc; audio: AudioStore; limiter: Limiter }>;

export class Stage extends Context.Service<Stage, StageBindings>()("three-twelve/routes/Stage") {}

/** @hime5 three-twelve.routes.handler */
type Handler = (request: Request) => Effect.Effect<Response, Rejected, Stage>;

const onPlayer = Effect.fn("three-twelve.onPlayer")(function* onPlayer<Found>(
  call: (player: PlayerRpc) => Effect.Effect<Found>,
) {
  const { player } = yield* Stage;
  return yield* call(player);
});

/** @hime5 three-twelve.routes.bot-prefix */
const BOT_PREFIX = "Bot ";

const botToken = (request: Request): string => {
  const header = request.headers.get("authorization") ?? "";
  if (Str.startsWith(BOT_PREFIX)(header)) {
    return Str.slice(BOT_PREFIX.length)(header);
  }
  return header;
};

const authorize = (request: Request): Effect.Effect<void, Rejected, Stage> =>
  onPlayer((player) => player.isToken(botToken(request))).pipe(
    Effect.filterOrFail(
      (known) => known,
      () => Rejected.make({ status: 401, reason: "unknown bot token" }),
    ),
    Effect.asVoid,
  );

const registerToken = Effect.fn("three-twelve.registerToken")(function* registerToken(
  request: Request,
) {
  const token = botToken(request);
  const application = yield* ownedApplication(token);
  yield* onPlayer((player) => player.setToken(token));
  return Response.json({ invite: inviteUrl(application.id) }, { status: 200 });
});

const storeAudio: Handler = Effect.fn("three-twelve.storeAudio")(function* storeAudio(
  request: Request,
) {
  const { audio } = yield* Stage;
  yield* Effect.promise(() =>
    audio.put(AUDIO_KEY, request.body, { httpMetadata: { contentType: "audio/ogg" } }),
  );
  return Response.json({ stored: AUDIO_KEY }, { status: 200 });
});

const playSoon = Effect.fn("three-twelve.playSoon")(function* playSoon() {
  const now = yield* DateTime.now;
  const startAt = now.pipe(DateTime.add(ARM_LEAD), DateTime.toEpochMillis);
  yield* onPlayer((player) => player.arm(startAt));
  return Response.json({ startAt }, { status: 202 });
});

/** @hime5 three-twelve.routes.status */
const status = onPlayer((player) => player.lastRun()).pipe(
  Effect.map((last) => Response.json({ lastRun: last }, { status: 200 })),
);

/** @hime5 three-twelve.routes.authorized */
const authorized: Readonly<Record<string, Handler>> = {
  "PUT /audio": storeAudio,
  "POST /play": () => playSoon(),
  "GET /status": () => status,
};

/** @hime5 three-twelve.routes.unknown-caller */
const UNKNOWN_CALLER = "unknown";

const flooded = Effect.fn("three-twelve.flooded")(function* flooded(request: Request) {
  const { limiter } = yield* Stage;
  const outcome = yield* Effect.promise(() =>
    limiter.limit({ key: request.headers.get("cf-connecting-ip") ?? UNKNOWN_CALLER }),
  );
  return !outcome.success;
});

const route = Effect.fn("three-twelve.route")(function* route(request: Request) {
  const over = yield* flooded(request);
  if (over) {
    return yield* Rejected.make({ status: 429, reason: "too many requests" });
  }
  const path = Str.replace(BASE_PATH, "")(new URL(request.url).pathname);
  const action = `${request.method} ${path}`;
  if (action === "PUT /token") {
    return yield* registerToken(request);
  }
  const handler = yield* Effect.fromOption(Option.fromUndefinedOr(authorized[action]), () =>
    Rejected.make({ status: 404, reason: `no route for ${action}` }),
  );
  yield* authorize(request);
  return yield* handler(request);
});

export const respond = Effect.fn("three-twelve.respond")(function* respond(request: Request) {
  return yield* route(request).pipe(
    Effect.catchTag("Rejected", (rejected) =>
      Effect.logWarning("three-twelve.rejected").pipe(
        Effect.annotateLogs({ status: rejected.status, reason: rejected.reason }),
        Effect.as(Response.json({ error: rejected.reason }, { status: rejected.status })),
      ),
    ),
  );
});

export const schedule = Effect.fn("three-twelve.schedule")(function* schedule() {
  const now = yield* DateTime.now;
  const startAt = nextPlayAt(now);
  yield* onPlayer((player) => player.arm(startAt));
  yield* Effect.logInfo("three-twelve.armed").pipe(Effect.annotateLogs({ startAt }));
});
