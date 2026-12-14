import { Command } from "@masseater.dev/plover";

import { FailureMessage } from "./failure-message.ts";
import { Fragile } from "./fragile.ts";

/**
 * A command that dies on the Worker and asks for `Fragile` again in the same
 * response, which then dies too.
 *
 * @stability experimental
 */
export class Collapse extends Command.Service<Collapse>()({
  args: {},
  success: FailureMessage,
  invalidates: () => [Fragile],
}) {}
