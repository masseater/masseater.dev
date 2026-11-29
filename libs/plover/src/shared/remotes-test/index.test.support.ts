import { Layer } from "effect";

import { AddLive, Add } from "./add.test.support.ts";
import { FireLive, Fire } from "./fire.test.support.ts";
import { Greeting, GreetingLive } from "./greeting.test.support.ts";
import { Live, LiveLive } from "./live.test.support.ts";
import { Probe, ProbeLive } from "./probe.test.support.ts";
import { Watch, WatchLive } from "./watch.test.support.ts";

/** @stability experimental */
export const services = [Probe, Live, Add, Watch, Fire, Greeting];

export const base = "/";

export const service = "plover-test";

/** @stability experimental */
export const implementations = Layer.mergeAll(
  ProbeLive,
  LiveLive,
  AddLive,
  WatchLive,
  FireLive,
  GreetingLive,
);

declare module "../model/register.ts" {
  interface Register {
    readonly remote:
      | typeof Probe
      | typeof Live
      | typeof Add
      | typeof Watch
      | typeof Fire
      | typeof Greeting;
    readonly server: typeof implementations;
  }
}

export { Add } from "./add.test.support.ts";
export { Fire, fired } from "./fire.test.support.ts";
export { Greeting } from "./greeting.test.support.ts";
export { LIVE, Live } from "./live.test.support.ts";
export { Probe, REJECTION, SECRET } from "./probe.test.support.ts";
export { WATCHED, Watch } from "./watch.test.support.ts";
