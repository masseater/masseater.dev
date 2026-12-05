import axe from "axe-core";
import { Array as Arr, Effect, Schema, pipe } from "effect";
import { Window } from "happy-dom";

const ORIGIN = "http://plover.invalid";

const OFFLINE = {
  disableJavaScriptFileLoading: true,
  disableCSSFileLoading: true,
  disableIframePageLoading: true,
  handleDisabledFileLoadingAsSuccess: true,
};

const RUN = `axe.run(document, { resultTypes: ["violations"], rules: { "color-contrast": { enabled: false } } })`;

const Node = Schema.Struct({ html: Schema.String });

const ViolationSchema = Schema.Struct({
  id: Schema.String,
  help: Schema.String,
  nodes: Schema.Array(Node),
});

type Violation = typeof ViolationSchema.Type;

const Violations = Schema.Struct({ violations: Schema.Array(ViolationSchema) });

const decodeViolations = Schema.decodeUnknownEffect(Violations);

const opened = (page: string, html: string): Effect.Effect<Window> =>
  Effect.sync(() => {
    const window = new Window({ url: `${ORIGIN}${page}`, settings: OFFLINE });
    window.document.write(html);
    return window;
  });

const closed = (window: Window): Effect.Effect<void> =>
  Effect.promise(() => window.happyDOM.close());

const audited = (window: Window): Effect.Effect<unknown> =>
  Effect.promise((): Promise<unknown> => {
    window.eval(axe.source);
    const result: unknown = window.eval(RUN);
    return Promise.resolve(result);
  });

const described =
  (page: string) =>
  ({ id, help, nodes }: Violation): string =>
    `${page} fails the accessibility rule ${id}: ${help} (${pipe(
      nodes,
      Arr.map((node) => node.html),
      Arr.join(", "),
    )})`;

/** @internal */
export const accessibilityProblems = (
  page: string,
  html: string,
): Effect.Effect<readonly string[]> =>
  Effect.scoped(
    Effect.acquireRelease(opened(page, html), closed).pipe(
      Effect.flatMap(audited),
      Effect.flatMap(decodeViolations),
      Effect.map(({ violations }) => pipe(violations, Arr.map(described(page)))),
      Effect.orDie,
    ),
  ).pipe(Effect.withSpan("plover.prerender.accessibility", { attributes: { "url.path": page } }));
