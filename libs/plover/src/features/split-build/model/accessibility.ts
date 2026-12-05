import axe from "axe-core";
import { Array as Arr, Effect, Schema, String as Str, pipe } from "effect";
import { Window } from "happy-dom";

const ORIGIN = "http://plover.invalid";

const AUDITOR = {
  enableJavaScriptEvaluation: true,
  disableJavaScriptFileLoading: true,
  disableCSSFileLoading: true,
  disableIframePageLoading: true,
  handleDisabledFileLoadingAsSuccess: true,
};

const RESULT = "data-plover-axe";

const SCRIPT = /<script\b[^>]*>[\s\S]*?<\/script>/giu;

const RUN = `axe.run(document, { resultTypes: ["violations"], rules: { "color-contrast": { enabled: false } } }).then((result) => document.documentElement.setAttribute("${RESULT}", JSON.stringify(result)));`;

const Node = Schema.Struct({ html: Schema.String });

const ViolationSchema = Schema.Struct({
  id: Schema.String,
  help: Schema.String,
  nodes: Schema.Array(Node),
});

type Violation = typeof ViolationSchema.Type;

const Violations = Schema.Struct({ violations: Schema.Array(ViolationSchema) });

const decodeViolations = Schema.decodeUnknownEffect(Schema.fromJsonString(Violations));

const opened = (page: string, html: string): Effect.Effect<Window> =>
  Effect.sync(() => {
    const window = new Window({ url: `${ORIGIN}${page}`, settings: AUDITOR });
    window.document.write(pipe(html, Str.replaceAll(SCRIPT, "")));
    return window;
  });

const closed = (window: Window): Effect.Effect<void> =>
  Effect.promise(() => window.happyDOM.close());

const injected = (window: Window): Effect.Effect<void> =>
  Effect.sync(() => {
    for (const code of [axe.source, RUN]) {
      const script = window.document.createElement("script");
      // fallow-ignore-next-line security-sink -- the code is axe-core's own source and a constant call to it, never page input
      script.textContent = code;
      window.document.head.append(script);
    }
  });

const audited = (window: Window): Effect.Effect<string> =>
  injected(window).pipe(
    Effect.andThen(Effect.promise(() => window.happyDOM.waitUntilComplete())),
    Effect.map(() => window.document.documentElement.getAttribute(RESULT) ?? ""),
  );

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
