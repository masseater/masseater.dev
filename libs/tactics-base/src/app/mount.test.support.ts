import { Effect } from "effect";
import type { Scope } from "effect";

import type { Brief } from "./brief.ts";
import { mountBase } from "./index.ts";

import styles from "#/styles.css?inline";

export type Mounted = Readonly<{ style: HTMLStyleElement; host: HTMLElement; dispose: () => void }>;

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
