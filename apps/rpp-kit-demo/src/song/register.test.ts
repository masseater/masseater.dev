import { layer as nodeServices } from "@effect/platform-node/NodeServices";
import { expect, layer } from "@effect/vitest";
import { Effect } from "effect";
import { ChildProcess, ChildProcessSpawner } from "effect/process";

import { song } from "./song.ts";

/** @hime5 rpp-kit-demo.register.test.directory */
const DIRECTORY = new URL("./", import.meta.url);

/** @hime5 rpp-kit-demo.register.test.module */
const REGISTER = import.meta.resolve("rpp-kit/register");

/** @hime5 rpp-kit-demo.register.test.program */
const PROGRAM = `import { song } from "./timmy-intro.rpp"; process.stdout.write(String(song.tracks.length));`;

layer(nodeServices)("rpp-kit/register", (it) => {
  it.effect("lets a Node.js script import the demo song as Vite does", () =>
    Effect.gen(function* importsSong() {
      const spawner = yield* ChildProcessSpawner.ChildProcessSpawner;
      const output = yield* spawner.string(
        ChildProcess.make(
          process.execPath,
          ["--import", REGISTER, "--input-type=module", "--eval", PROGRAM],
          { cwd: DIRECTORY.pathname },
        ),
      );

      expect(output).toBe(String(song.tracks.length));
    }),
  );
});
