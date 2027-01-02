import { Effect } from "effect";
import { ChildProcess, ChildProcessSpawner } from "effect/process";

/** @hime5 watashi.browser.launch */
type Launch = readonly [string, readonly string[]];

const launchOf = (url: string): Launch => {
  if (process.platform === "darwin") {
    return ["open", [url]];
  }
  if (process.platform === "win32") {
    return ["rundll32", ["url.dll,FileProtocolHandler", url]];
  }
  return ["xdg-open", [url]];
};

/** @internal */
export const openBrowser = Effect.fn(
  function* openBrowser(url: string) {
    const spawner = yield* ChildProcessSpawner.ChildProcessSpawner;
    const [file, args] = launchOf(url);
    yield* spawner.exitCode(ChildProcess.make(file, args, { stdin: "ignore" }));
  },
  (effect) => Effect.ignore(effect, { log: "Warn" }),
);
