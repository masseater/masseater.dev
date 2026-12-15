import { Schema } from "effect";
import { expect, test } from "vite-plus/test";

import { Command } from "./command.ts";
import { Confirmation } from "./confirmation.ts";

/** @hime5 plover.command.test.unkeyed */
interface Unkeyed {
  readonly unkeyed: true;
}

test("a command states whether it can be undone, and a destructive one takes a confirmation", () => {
  const make = Command.Service<Unkeyed>();
  const fields = { id: Schema.String };

  // @ts-expect-error a command without impact does not type-check
  expect(() => make({ args: fields })).toThrow("Command.Service has no key");
  // @ts-expect-error a destructive command must take the confirmation that ConfirmDialog gives
  expect(() => make({ impact: "destructive", args: fields })).toThrow("Command.Service has no key");
  expect(() =>
    make({ impact: "destructive", args: { ...fields, confirmation: Confirmation } }),
  ).toThrow("Command.Service has no key");
});
