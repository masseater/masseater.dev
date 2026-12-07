import { Array as Arr, pipe } from "effect";

import { INTAKE_PATHS, SITE_HOST } from "#/shared/config/index.ts";

type IntakeEnv = Readonly<{
  WATASHI: Readonly<{ fetch: (request: Request) => Promise<Response> }>;
}>;

const NOT_FOUND = 404;

const isIntake = (url: URL): boolean =>
  pipe(
    INTAKE_PATHS,
    Arr.some((path) => path === url.pathname),
  );

const forwarded = (request: Request, url: URL): Request => {
  const target = new URL(url);
  target.host = SITE_HOST;
  return new Request(target, request);
};

const answer = (request: Request, env: IntakeEnv): Promise<Response> => {
  const url = new URL(request.url);
  if (!isIntake(url)) {
    return Promise.resolve(new Response("Not Found", { status: NOT_FOUND }));
  }
  return env.WATASHI.fetch(forwarded(request, url));
};

const worker = { fetch: answer };

export default worker;
