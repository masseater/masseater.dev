/** @hime5 watashi-mcp.http-json.ok */
const OK = 200;

/** @hime5 watashi-mcp.http-json.bad-request */
export const BAD_REQUEST = 400;

/** @hime5 watashi-mcp.http-json.unauthorized */
export const UNAUTHORIZED = 401;

/** @hime5 watashi-mcp.http-json.method-not-allowed */
const METHOD_NOT_ALLOWED = 405;

/** @hime5 watashi-mcp.http-json.conflict */
export const CONFLICT = 409;

/** @hime5 watashi-mcp.http-json.too-large */
export const TOO_LARGE = 413;

/** @hime5 watashi-mcp.http-json.server-error */
const SERVER_ERROR = 500;

export const withStatus =
  (status: number) =>
  (body: unknown): Response =>
    Response.json(body, { status });

export const json = withStatus(OK);

export const storageFailed = (): Response => withStatus(SERVER_ERROR)({ error: "storage failed" });

export const methodNotAllowed = (): Response =>
  withStatus(METHOD_NOT_ALLOWED)({ error: "method not allowed" });
