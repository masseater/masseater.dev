import { Array as Arr, Effect, Option, String as Str, pipe } from "effect";
import type { Scope } from "effect";
import { HttpServerRequest, HttpServerResponse } from "effect/http";
import type { HttpServerError } from "effect/http";

import { authPath, logsPath, metricsPath, reportsPath, tracesPath } from "#/shared/config/index.ts";
import { base } from "#/shared/remotes/index.ts";

import { ACCESS_HEADER, accessSettings, remoteKeys } from "./access-check.ts";
import { authFor, isAllowed, loginSettings } from "./login-auth.ts";
import type { LoginSettings } from "./login-auth.ts";
import { Verdicts, verdictOf } from "./private-gate.ts";
import type { LoginGate } from "./private-gate.ts";

const FORBIDDEN = 403;

const UNAUTHORIZED = 401;

const SEE_OTHER = 303;

const NO_STORE = { "cache-control": "no-store" } as const;

const SIGNED_OUT = "Sign in to use this app.";

/** @stability experimental */
export type OpenPath = `/${string}`;

/** @internal */
export interface Guarded {
  readonly page: Option.Option<string>;
  readonly open: readonly OpenPath[];
}

/** @internal */
export type Fetch = Effect.Effect<
  HttpServerResponse.HttpServerResponse,
  HttpServerError.HttpServerError,
  Scope.Scope | HttpServerRequest.HttpServerRequest
>;

const OPEN = [
  `${authPath(base)}/`,
  tracesPath(base),
  logsPath(base),
  metricsPath(base),
  reportsPath(base),
];

const pathOf = (route: string): string => `${base}${pipe(route, Str.replace(/^\//u, ""))}`;

const signedIn =
  (request: HttpServerRequest.HttpServerRequest, url: URL) =>
  (settings: LoginSettings): Effect.Effect<boolean> =>
    Effect.tryPromise({
      try: () =>
        authFor(settings, url.origin).api.getSession({ headers: new Headers(request.headers) }),
      catch: () => "session unreadable" as const,
    }).pipe(
      Effect.map((session) =>
        pipe(
          Option.fromNullishOr(session),
          Option.exists(({ user }) => isAllowed(settings.allowed)(user.email)),
        ),
      ),
      Effect.orElseSucceed(() => false),
      Effect.withSpan("plover.login.session"),
    );

const loginGate = (
  page: Option.Option<string>,
  request: HttpServerRequest.HttpServerRequest,
  url: URL,
): Effect.Effect<Option.Option<LoginGate>> =>
  loginSettings.pipe(
    Effect.map((settings) =>
      pipe(
        page,
        Option.map((route) => ({
          page: pathOf(route),
          open: OPEN,
          signedIn: pipe(settings, Option.map(signedIn(request, url))),
        })),
      ),
    ),
  );

const wantsPage = (request: HttpServerRequest.HttpServerRequest): boolean =>
  Arr.contains(["GET", "HEAD"], request.method) &&
  pipe(request.headers["accept"] ?? "", Str.includes("text/html"));

const toSignIn = (
  request: HttpServerRequest.HttpServerRequest,
  url: URL,
  page: string,
): HttpServerResponse.HttpServerResponse => {
  if (!wantsPage(request)) {
    return HttpServerResponse.text(SIGNED_OUT, { status: UNAUTHORIZED, headers: NO_STORE });
  }
  const next = encodeURIComponent(`${url.pathname}${url.search}`);
  return HttpServerResponse.empty({
    status: SEE_OTHER,
    headers: { ...NO_STORE, location: `${page}?next=${next}` },
  });
};

/** @internal */
export const privateGuarded =
  ({ page, open }: Guarded) =>
  (fetch: Fetch): Fetch =>
    Effect.gen(function* guarded() {
      const request = yield* HttpServerRequest.HttpServerRequest;
      const url = yield* HttpServerRequest.toURL(request).pipe(
        Effect.fromOption,
        Effect.orElseSucceed(() => new URL(request.url, "http://localhost")),
      );
      const login = yield* loginGate(page, request, url);
      const access = yield* accessSettings;
      const arrival = {
        host: request.headers["host"] ?? "",
        path: url.pathname,
        token: Option.fromNullishOr(request.headers[ACCESS_HEADER]),
      };
      const verdict = yield* verdictOf(arrival, { access, login, open, keysOf: remoteKeys }).pipe(
        Effect.withSpan("plover.private"),
      );
      return yield* Verdicts.$match(verdict, {
        Pass: () => fetch,
        Refuse: ({ reason }) =>
          Effect.succeed(HttpServerResponse.text(reason, { status: FORBIDDEN, headers: NO_STORE })),
        SignIn: ({ page: signIn }) => Effect.succeed(toSignIn(request, url, signIn)),
      });
    });
