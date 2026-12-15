import { layer as nodeServices } from "@effect/platform-node/NodeServices";
import { expect, layer } from "@effect/vitest";
import { Effect } from "effect";
import { ChildProcess, ChildProcessSpawner } from "effect/process";

/** @hime5 rpp-kit.test.register.fixtures */
const FIXTURES = new URL("./song/fixtures/", import.meta.url);

/** @hime5 rpp-kit.test.register.module */
const REGISTER = new URL("./register.ts", import.meta.url).href;

/** @hime5 rpp-kit.test.register.program */
const PROGRAM = `import { song } from "./case.rpp"; process.stdout.write(String(song.tracks.length > 0));`;

layer(nodeServices)("rpp register", (it) => {
  it.effect("lets a Node.js script import a REAPER project", () =>
    Effect.gen(function* importsProject() {
      const spawner = yield* ChildProcessSpawner.ChildProcessSpawner;
      const output = yield* spawner.string(
        ChildProcess.make(
          process.execPath,
          ["--import", REGISTER, "--input-type=module", "--eval", PROGRAM],
          { cwd: FIXTURES.pathname },
        ),
      );

      expect(output).toBe("true");
    }),
  );
});
