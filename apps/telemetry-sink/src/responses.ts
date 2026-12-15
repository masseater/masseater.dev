/** @hime5 telemetry-sink.responses.status */
export const STATUS = {
  ok: 200,
  created: 201,
  badRequest: 400,
  unauthorized: 401,
  notFound: 404,
  tooLarge: 413,
  unsupportedEncoding: 415,
  tooMany: 429,
  serverError: 500,
} as const;

export const status = (code: number): Response => new Response("", { status: code });
