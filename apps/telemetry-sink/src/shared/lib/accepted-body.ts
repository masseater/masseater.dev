import { Effect, Option, Result } from "effect";

import { LIMITS } from "#/shared/config/index.ts";

import { STATUS, status } from "./responses.ts";

/** @hime5 telemetry-sink.accepted-body.empty */
const EMPTY = 0;

/** @hime5 telemetry-sink.accepted-body.no-length */
const NO_LENGTH = "0";

const refused = (bytes: number): Option.Option<Response> => {
  if (bytes === EMPTY) {
    return Option.some(status(STATUS.badRequest));
  }
  if (bytes > LIMITS.batchBytes) {
    return Option.some(status(STATUS.tooLarge));
  }
  return Option.none();
};

export const acceptedBody = Effect.fn("acceptedBody")(function* acceptedBody(request: Request) {
  const declared = Number(request.headers.get("content-length") ?? NO_LENGTH);
  if (declared > LIMITS.batchBytes) {
    return Result.fail(status(STATUS.tooLarge));
  }
  const body = yield* Effect.promise(() => request.arrayBuffer());
  return Option.match(refused(body.byteLength), {
    onNone: () => Result.succeed(body),
    onSome: (response) => Result.fail(response),
  });
});
