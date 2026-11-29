import { expect, expectTypeOf, test } from "vite-plus/test";

import type { Add } from "#/shared/remotes-test/add.test.support.ts";
import type { Fire } from "#/shared/remotes-test/fire.test.support.ts";
import { Greeting } from "#/shared/remotes-test/greeting.test.support.ts";
import type { implementations } from "#/shared/remotes-test/index.test.support.ts";
import type { Live } from "#/shared/remotes-test/live.test.support.ts";
import type { Probe } from "#/shared/remotes-test/probe.test.support.ts";
import type { Watch } from "#/shared/remotes-test/watch.test.support.ts";

import type { Greeter } from "./register.test.support.ts";
import type { Needs, Remote, ServerLayer, ServerOut } from "./register.ts";

type Registered = Probe | Live | Add | Watch | Fire | Greeting;

test("registered services are what the browser calls, and the Worker only provides what its server layers need", () => {
  expectTypeOf<Remote>().toEqualTypeOf<Registered>();
  expectTypeOf<ServerLayer>().toEqualTypeOf<typeof implementations>();
  expectTypeOf<ServerOut>().toEqualTypeOf<Registered>();
  expectTypeOf<Needs>().toEqualTypeOf<Greeter>();
  expect(Greeting.key).toBe("plover/remotes-test/Greeting");
});
