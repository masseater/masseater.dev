import { ConsoleInstrumentation } from "@opentelemetry/browser-instrumentation/experimental/console";
import { ErrorsInstrumentation } from "@opentelemetry/browser-instrumentation/experimental/errors";
import { FetchInstrumentation } from "@opentelemetry/browser-instrumentation/experimental/fetch";
import { LongAnimationFrameInstrumentation } from "@opentelemetry/browser-instrumentation/experimental/long-animation-frame";
import { UserActionInstrumentation } from "@opentelemetry/browser-instrumentation/experimental/user-action";
import type { Instrumentation } from "@opentelemetry/browser-sdk";

import { pageLoad } from "./page-load.ts";

/**
 * The browser instrumentations every plover page starts: how the page loads, plus clicks, long
 * frames, console calls, errors and fetches, so a layout shift, a reloaded embed or a warning is
 * visible without app code.
 *
 * @internal
 */
export const instrumentations = (
  exported: readonly (string | RegExp)[],
  ignored: readonly (string | RegExp)[],
): Instrumentation[] => [
  ...pageLoad(exported),
  new UserActionInstrumentation(),
  new LongAnimationFrameInstrumentation(),
  new ConsoleInstrumentation(),
  new ErrorsInstrumentation(),
  new FetchInstrumentation({ ignoreUrls: [...exported, ...ignored] }),
];
