import { String as Str, Number as Num } from "effect";

/** @hime5 monkey-test.page-host.html */
const HTML = "text/html";

/** @hime5 monkey-test.page-host.first-success */
const FIRST_SUCCESS = 200;

/** @hime5 monkey-test.page-host.last-success */
const LAST_SUCCESS = 299;

/** @hime5 monkey-test.page-host.access-login-suffix */
const ACCESS_LOGIN_SUFFIX = ".cloudflareaccess.com";

/** @hime5 monkey-test.page-host.root-response */
export type RootResponse = Readonly<{ status: number; contentType: string; finalHost: string }>;

export const isPublicPage = (response: RootResponse): boolean =>
  Num.between(response.status, { minimum: FIRST_SUCCESS, maximum: LAST_SUCCESS }) &&
  Str.includes(HTML)(response.contentType) &&
  !Str.endsWith(ACCESS_LOGIN_SUFFIX)(response.finalHost);
