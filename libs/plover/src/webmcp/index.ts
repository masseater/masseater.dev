import {
  Array as Arr,
  Effect,
  Layer,
  Option,
  Predicate,
  Schema,
  String as Str,
  pipe,
} from "effect";
import { FetchHttpClient, HttpClient, HttpClientRequest } from "effect/http";
import type { HttpClientError } from "effect/http";
import { Query } from "effect/ui";

/**
 * @hime5 plover.webmcp.agent-tool
 * @internal
 */
export interface AgentTool {
  readonly name: string;
  readonly description: string;
  readonly inputSchema: Readonly<Record<string, unknown>>;
  readonly annotations: Readonly<{ readOnlyHint: boolean; consequentialHint: boolean }>;
  readonly execute: (
    input: unknown,
    options: Readonly<{ signal: AbortSignal }>,
  ) => Promise<unknown>;
}

/**
 * @hime5 plover.webmcp.exposed
 * @internal
 */
export interface Exposed {
  readonly access: Readonly<{ name: string }>;
  readonly impact?: string;
}

/** @hime5 plover.webmcp.model-context */
interface ModelContext {
  readonly registerTool: (tool: AgentTool) => Promise<void>;
}

const wordsOf = (key: string): string =>
  pipe(
    key,
    Str.split("/"),
    Arr.last,
    Option.getOrElse(() => key),
    Str.replaceAll(/(?<lower>[a-z0-9])(?<upper>[A-Z])/gu, "$<lower> $<upper>"),
    Str.toLowerCase,
    Str.capitalize,
  );

/** @hime5 plover.webmcp.refused */
const REFUSED = "refused";

const toolNameOf = (key: string): string => Str.replaceAll(key, "/", ".");

const argsOf = (service: unknown): Option.Option<Schema.Top> =>
  pipe(
    Option.liftPredicate(service, (found) => Predicate.hasProperty(found, "args")),
    Option.map(({ args }) => args),
    Option.filter(Schema.isSchema),
  );

const isQuery = (service: unknown): boolean => Predicate.hasProperty(service, Query.TypeId);

/** @hime5 plover.webmcp.failure */
type Failure = HttpClientError.HttpClientError | Schema.SchemaError;

/** @hime5 plover.webmcp.json-text */
const JsonText = Schema.Unknown.pipe(Schema.fromJsonString);

const requestOf = (
  base: string,
  key: string,
  args: Readonly<{ query: boolean; text: string }>,
): HttpClientRequest.HttpClientRequest => {
  const url = `${base}_api/${key}`;
  const { query, text } = args;
  if (query) {
    return HttpClientRequest.get(url, { urlParams: { args: text } });
  }
  return HttpClientRequest.post(url).pipe(HttpClientRequest.bodyText(text, "application/json"));
};

const called =
  (key: string, query: boolean) =>
  (input: unknown): Effect.Effect<unknown, Failure, HttpClient.HttpClient> =>
    Effect.gen(function* call() {
      const text = yield* Schema.encodeEffect(JsonText)(input ?? {});
      const { base } = yield* Effect.promise(() => import("#/remotes/index.ts"));
      const client = yield* HttpClient.HttpClient;
      const response = yield* client.execute(requestOf(base, key, { query, text }));
      return yield* response.json;
    });

const executed =
  (key: string, query: boolean) =>
  (input: unknown, { signal }: Readonly<{ signal: AbortSignal }>): Promise<unknown> =>
    Layer.build(FetchHttpClient.layer).pipe(
      Effect.flatMap((context) => Effect.provideContext(called(key, query)(input), context)),
      Effect.scoped,
      (effect) => Effect.runPromise(effect, { signal }),
    );

/** @internal */
export const agentToolOf = (
  key: string,
  service: unknown,
  options: Exposed,
): Option.Option<AgentTool> => {
  if (options.access.name !== "public" || options.impact === "destructive") {
    return Option.none();
  }
  const query = isQuery(service);
  return pipe(
    argsOf(service),
    Option.map((args) => ({
      name: toolNameOf(key),
      description: wordsOf(key),
      inputSchema: Schema.toJsonSchemaDocument(args, { onExcessProperty: "error" }).schema,
      annotations: { readOnlyHint: query, consequentialHint: !query },
      execute: executed(key, query),
    })),
  );
};

const modelContextOf = (): Option.Option<ModelContext> =>
  pipe(
    Option.fromUndefinedOr(globalThis.document),
    Option.flatMap((found) =>
      Option.liftPredicate(found, (shown) => Predicate.hasProperty(shown, "modelContext")),
    ),
    Option.map(({ modelContext }) => modelContext),
    Option.filter((context): context is ModelContext =>
      Predicate.hasProperty(context, "registerTool"),
    ),
  );

/** @internal */
export const exposeToAgents = (key: unknown, service: unknown, options: Exposed): void => {
  if (!Predicate.isString(key)) {
    return;
  }
  const registered = modelContextOf().pipe(
    Option.zipWith(agentToolOf(key, service, options), (context, found) =>
      Effect.tryPromise({ try: () => context.registerTool(found), catch: () => REFUSED }),
    ),
  );
  registered.pipe(Option.map((register) => register.pipe(Effect.ignore, Effect.runFork)));
};

/** @hime5 plover.webmcp.no-tool */
const NO_TOOL: Readonly<Record<string, string>> = {};

/** @internal */
export const formToolAttributes = (
  service: unknown,
  options: Option.Option<Exposed>,
): Readonly<Record<string, string>> =>
  pipe(
    options,
    Option.filter(({ access, impact }) => access.name === "public" && impact !== "destructive"),
    Option.flatMap(() =>
      Option.liftPredicate(service, (found) => Predicate.hasProperty(found, "key")),
    ),
    Option.map(({ key }) => key),
    Option.filter(Predicate.isString),
    Option.match({
      onNone: () => NO_TOOL,
      onSome: (key) => ({ toolname: toolNameOf(key), tooldescription: wordsOf(key) }),
    }),
  );
