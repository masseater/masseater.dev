import { expect, expectTypeOf, test } from "vite-plus/test";

import type { Add } from "#/shared/doubles/add.double.ts";
import type { Fire } from "#/shared/doubles/fire.double.ts";
import type { Greeter } from "#/shared/doubles/greeter.double.ts";
import { Greeting } from "#/shared/doubles/greeting.double.ts";
import type { implementations } from "#/shared/doubles/index.double.ts";
import type { Live } from "#/shared/doubles/live.double.ts";
import type { Probe } from "#/shared/doubles/probe.double.ts";
import type { Watch } from "#/shared/doubles/watch.double.ts";

import type { Needs, Remote, ServerLayer, ServerOut } from "./register.ts";

type Registered = Probe | Live | Add | Watch | Fire | Greeting;

test("registered services are what the browser calls, and the Worker only provides what its server layers need", () => {
  expectTypeOf<Remote>().toEqualTypeOf<Registered>();
  expectTypeOf<ServerLayer>().toEqualTypeOf<typeof implementations>();
  expectTypeOf<ServerOut>().toEqualTypeOf<Registered>();
  expectTypeOf<Needs>().toEqualTypeOf<Greeter>();
  expect(Greeting.key).toBe("plover/doubles/Greeting");
});
