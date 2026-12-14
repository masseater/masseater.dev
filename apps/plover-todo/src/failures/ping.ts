import { Command } from "@masseater.dev/plover";

import { FailureMessage } from "./failure-message.ts";

/**
 * A command that answers. Tests replace its answer with the statuses a
 * gateway or a missing route gives.
 *
 * @stability experimental
 */
export class Ping extends Command.Service<Ping>()({
  args: {},
  success: FailureMessage,
}) {}
