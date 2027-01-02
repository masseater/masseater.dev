import { Effect, Queue } from "effect";
import type { Page } from "playwright";

import { inBrowser } from "#/browser.ts";
import type { LogItem } from "#/unleash-gremlins/observation-log.ts";
import { isMissing, originOf } from "#/unleash-gremlins/request-rules.ts";

import { PHASE } from "./observation.ts";
import { REPORT_BLOCKED, blockedScript } from "./page-scripts/index.ts";

/** @hime5 monkey-test.watch-page.server-error */
const SERVER_ERROR = 500;

const watchPage = Effect.fn(function* watchPage({
  page,
  origin,
}: Readonly<{ page: Page; origin: string }>) {
  const log = yield* Queue.unbounded<LogItem>();
  const offer = (item: LogItem): void => {
    Queue.offerUnsafe(log, item);
  };
  page.on("pageerror", (error) => {
    offer({ _tag: "event", source: "error", text: error.message });
  });
  page.on("console", (message) => {
    if (message.type() === "error") {
      offer({ _tag: "event", source: "error", text: message.text() });
    }
  });
  page.on("response", (response) => {
    const status = response.status();
    const url = response.url();
    const text = `${String(status)} ${url}`;
    if (status >= SERVER_ERROR) {
      offer({ _tag: "event", source: "server-error", text });
    }
    if (isMissing({ status, url, origin, resourceType: response.request().resourceType() })) {
      offer({ _tag: "event", source: "missing", text });
    }
  });
  page.on("framenavigated", (frame) => {
    if (frame === page.mainFrame()) {
      offer({ _tag: "phase", phase: PHASE.load });
    }
  });
  yield* inBrowser(() =>
    page.exposeBinding(REPORT_BLOCKED, ({ frame }, text: string) => {
      if (originOf(frame.url()) === origin) {
        offer({ _tag: "event", source: "blocked", text });
      }
    }),
  );
  yield* inBrowser(() => page.addInitScript({ content: blockedScript }));
  return log;
});

/** @internal */
export const watchPageLog = watchPage;
