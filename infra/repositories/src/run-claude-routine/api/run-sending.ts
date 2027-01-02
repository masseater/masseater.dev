import { runner } from "@r_masseater/workers-otel/workers-tracing/effect";
import { Layer, Logger } from "effect";
import { layer as fetchHttpClient } from "effect/http/FetchHttpClient";

/** @hime5 repositories.run-sending.logger */
const logger = Logger.layer([Logger.withLeveledConsole(Logger.formatStructured)]);

/** @internal */
export const runSending = runner(Layer.mergeAll(logger, fetchHttpClient));
