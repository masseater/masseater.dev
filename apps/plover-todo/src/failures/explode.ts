import { Command } from "@masseater.dev/plover";

import { FailureMessage } from "./failure-message.ts";

/**
 * A command whose implementation dies on the Worker with an error that
 * carries another error as its cause.
 *
 * @stability experimental
 */
export class Explode extends Command.Service<Explode>()({
  args: {},
  success: FailureMessage,
}) {}
