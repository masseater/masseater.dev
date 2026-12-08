import { Context, Effect, Layer, Option } from "effect";

export type Fields = Readonly<Record<string, unknown>>;

export interface DocSnapshot {
  readonly id: string;
  readonly data: () => unknown;
}

export interface Collection {
  readonly onSnapshot: (
    next: (snapshot: Readonly<{ docs: readonly DocSnapshot[] }>) => void,
    failed: (reason: unknown) => void,
  ) => () => void;
}

export interface DocRef {
  readonly set: (data: Fields) => Promise<unknown>;
  readonly update: (data: Fields) => Promise<unknown>;
  readonly delete: () => Promise<unknown>;
}

export interface Db {
  readonly collection: (path: string) => Collection;
  readonly doc: (path: string) => DocRef;
}

export interface Anchor {
  readonly path: string;
  readonly x: number;
  readonly y: number;
}

export interface Comments {
  readonly anchorFor: (element: Element) => Promise<Anchor>;
  readonly sendToClaude: (target: Readonly<{ anchor: Anchor; text: string }>) => Promise<unknown>;
}

export interface Sample {
  readonly json: (input: string, options: Readonly<{ modelTier: "quick" }>) => Promise<unknown>;
}

export interface Capabilities {
  readonly db: Db;
  readonly comments: Comments;
  readonly sample: Sample;
}

interface Runtime {
  readonly use: <Name extends keyof Capabilities>(
    name: Name,
  ) => Promise<Capabilities[Name] | null | undefined>;
}

declare global {
  interface Window {
    readonly claude?: Runtime;
  }
}

export interface ClaudeShape {
  readonly use: <Name extends keyof Capabilities>(
    name: Name,
  ) => Effect.Effect<Option.Option<Capabilities[Name]>>;
}

/** @hime5 nembrook.claude.absent */
const absent: ClaudeShape = { use: () => Effect.succeedNone };

const present = (runtime: Runtime): ClaudeShape => ({
  use: (name) =>
    Effect.tryPromise({ try: () => runtime.use(name), catch: String }).pipe(
      Effect.map(Option.fromNullishOr),
      Effect.orElseSucceed(() => Option.none()),
    ),
});

export class Claude extends Context.Service<Claude, ClaudeShape>()(
  "@masseater.dev/nembrook/api/claude",
) {
  public static readonly layer = Layer.sync(Claude, () =>
    Option.fromNullishOr(globalThis.window.claude).pipe(
      Option.match({ onNone: () => absent, onSome: present }),
    ),
  );

  public static readonly absent = Layer.succeed(Claude, absent);
}
