import { Effect } from "effect";
import type { Scope } from "effect";

import type { Brief } from "./brief.ts";
import { mountBase } from "./index.ts";

import styles from "#/styles.css?inline";

/** @hime5 tactics-base.mount.test.support.mounted */
export type Mounted = Readonly<{ style: HTMLStyleElement; host: HTMLElement; dispose: () => void }>;

/** @hime5 tactics-base.mount.test.support.stand */
export type Stand = Readonly<{ width: number; height: number; brief: Brief }>;

const attach = ({ width, height, brief }: Stand): Effect.Effect<Mounted> =>
  Effect.sync(() => {
    const style = document.createElement("style");
    style.textContent = styles;
    document.head.append(style);
    const host = document.createElement("main");
    host.style.width = `${width}px`;
    host.style.height = `${height}px`;
    document.body.style.margin = "0";
    document.body.append(host);
    return { style, host, dispose: mountBase(host)(brief) };
  });

export const mount = (stand: Stand): Effect.Effect<Mounted, never, Scope.Scope> =>
  Effect.acquireRelease(attach(stand), ({ style, host, dispose }) =>
    Effect.sync(() => {
      dispose();
      host.remove();
      style.remove();
    }),
  );

/** @hime5 tactics-base.mount.test.support.visits */
export type Visits = Readonly<{ count: () => number }>;

/** @hime5 tactics-base.mount.test.support.link */
const LINK = "a[href], a[href] *";

/** @hime5 tactics-base.mount.test.support.none */
const NONE = 0;

/** @hime5 tactics-base.mount.test.support.one */
const ONE = 1;

/** @hime5 tactics-base.mount.test.support.count-visits */
export const countVisits: Effect.Effect<Visits, never, Scope.Scope> = Effect.gen(function* count() {
  let visits = NONE;
  const note = (event: MouseEvent): void => {
    if (!event.defaultPrevented && event.target instanceof Element && event.target.matches(LINK)) {
      visits += ONE;
      event.preventDefault();
    }
  };
  yield* Effect.acquireRelease(
    Effect.sync(() => {
      document.addEventListener("click", note);
    }),
    () =>
      Effect.sync(() => {
        document.removeEventListener("click", note);
      }),
  );
  return { count: () => visits };
});
