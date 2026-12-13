import { DateTime, Effect, Option, Schema } from "effect";
import { Command } from "effect/ui";

import { Claude, Store } from "#/api/index.ts";
import type { Comments } from "#/api/index.ts";

/** @hime5 nembrook.send-request.prefix */
const PREFIX = "r";

/** @hime5 nembrook.send-request.open */
const OPEN = "open";

/** @hime5 nembrook.send-request.args */
const ARGS = {
  project: Schema.String,
  kind: Schema.String,
  text: Schema.String,
  ref: Schema.String.pipe(Schema.optionalKey),
  url: Schema.String.pipe(Schema.optionalKey),
} as const;

type Asked = Schema.Struct.Type<typeof ARGS>;

const commented = (comments: Comments, { kind, text }: Asked): Effect.Effect<boolean> =>
  Effect.gen(function* comment() {
    const element = Option.fromNullishOr(document.querySelector(`[data-ask="${kind}"]`));
    if (Option.isNone(element)) {
      return false;
    }
    const anchor = yield* Effect.promise(() => comments.anchorFor(element.value));
    yield* Effect.promise(() => comments.sendToClaude({ anchor, text }));
    return true;
  }).pipe(Effect.catchDefect(() => Effect.succeed(false)));

/** @stability experimental */
export class SendRequest extends Command.Service<SendRequest>()("ask-claude/SendRequest", {
  args: ARGS,
  mode: "queue",
}) {}

/**
 * @hime5 nembrook.send-request.send-request-layer
 * @stability experimental
 */
export const sendRequestLayer = SendRequest.toLayer(
  Effect.gen(function* build() {
    const store = yield* Store;
    const claude = yield* Claude;
    return Effect.fnUntraced(function* send(asked: Asked) {
      const { project, ...request } = asked;
      const path = `projects/${project}/requests`;
      const now = yield* DateTime.now;
      const data = { ...request, state: OPEN, created: DateTime.formatIso(now) };
      const id = yield* store.add({ path, prefix: PREFIX, data });
      const comments = yield* claude.use("comments");
      const sent = yield* Option.match(comments, {
        onNone: () => Effect.succeed(false),
        onSome: (found) => commented(found, asked),
      });
      yield* Effect.when(store.update({ path, id, data: { sent } }), Effect.succeed(sent));
    });
  }),
);
