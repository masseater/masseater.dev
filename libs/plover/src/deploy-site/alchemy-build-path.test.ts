import { layer as nodeServices } from "@effect/platform-node/NodeServices";
import {
  Array as Arr,
  Effect,
  FileSystem,
  Option,
  Path,
  Predicate,
  Record as Rec,
  Schema,
  String as Str,
  pipe,
} from "effect";
import { parse } from "vite-plus";
import { expect, test } from "vite-plus/test";

/** @hime5 plover.alchemy-build-path-test.package */
const PACKAGE = import.meta.resolve("@alchemy.run/cloudflare");

/** @hime5 plover.alchemy-build-path-test.provider */
const PROVIDER = ["..", "src", "Workers", "WorkerProvider.ts"];

/** @hime5 plover.alchemy-build-path-test.span */
const Span = Schema.Struct({ start: Schema.Finite, end: Schema.Finite });

/** @hime5 plover.alchemy-build-path-test.property */
const Property = Schema.Struct({
  type: Schema.Literal("Property"),
  key: Schema.Struct({ name: Schema.String }),
  value: Span,
});

/** @hime5 plover.alchemy-build-path-test.context-argument */
const ContextArgument = Schema.Struct({ properties: Schema.Array(Property) });

/** @hime5 plover.alchemy-build-path-test.context-call */
const ContextCall = Schema.Struct({
  type: Schema.Literal("CallExpression"),
  callee: Schema.Struct({
    type: Schema.Literal("Identifier"),
    name: Schema.Literal("makeSourceContext"),
  }),
  arguments: Schema.Tuple([ContextArgument]),
});

/** @hime5 plover.alchemy-build-path-test.decode-call */
const decodeCall = Schema.decodeUnknownOption(ContextCall);

const callsIn = (node: unknown): readonly (typeof ContextCall.Type)[] => {
  if (Arr.isArray(node)) {
    return Arr.flatMap(callsIn)(node);
  }
  if (!Predicate.isObject(node)) {
    return [];
  }
  const children = Arr.flatMap(callsIn)(Rec.values({ ...node }));
  return Option.match(decodeCall(node), {
    onNone: () => children,
    onSome: (call) => [call, ...children],
  });
};

/** @hime5 plover.alchemy-build-path-test.white-space */
const WHITE_SPACE = /\s+/gu;

const compact = (text: string): string =>
  pipe(text, Str.replaceAll(WHITE_SPACE, ""), Str.replaceAll(",}", "}"));

const contextArgument = Effect.gen(function* read() {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const entry = yield* path.fromFileUrl(new URL(PACKAGE));
  const file = path.join(path.dirname(entry), ...PROVIDER);
  const code = yield* fs.readFileString(file);
  const parsed = yield* Effect.promise(() => parse(file, code));
  const calls = callsIn(parsed.program);
  const textOf = ({ key, value }: typeof Property.Type): readonly string[] => [
    key.name,
    compact(Str.slice(value.start, value.end)(code)),
  ];
  return Option.match(Arr.head(calls), {
    onNone: () => [],
    onSome: ({ arguments: [argument] }) => Arr.map(textOf)(argument.properties),
  });
});

/**
 * plover rebuilds a website for its source maps through the same source
 * Alchemy builds the Worker with, and makes the context with the arguments
 * that WorkerProvider passes. When Alchemy changes that call, the rebuild has
 * to change with it.
 */
test("Alchemy makes the build context of a Worker with the arguments plover copies", () =>
  Effect.gen(function* copied() {
    const properties = yield* contextArgument;

    expect(properties).toStrictEqual([
      ["dotAlchemy", "dotAlchemy"],
      ["id", "id"],
      ["fqn", "fqn"],
      ["workerName", "workerName"],
      ["props", "{...props,env:{...props.env,...(yield*resolveBuildEnv(props.env,opts.selfUrl))}}"],
      ["compatibility", "getCompatibility(props)"],
      ["stack", "{name:stack.name,stage:stack.stage}"],
      ["selfUrl", "opts.selfUrl"],
    ]);
  }).pipe(Effect.provide(nodeServices), Effect.runPromise));
