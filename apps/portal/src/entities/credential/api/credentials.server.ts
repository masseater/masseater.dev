import { attempt, served } from "#/shared/api/index.server.ts";

import { ReadCredentials } from "./read-credentials.ts";

/** @stability experimental */
export const ReadCredentialsLive = ReadCredentials.toLayer(
  served(() => attempt(({ CREDENTIALS }) => CREDENTIALS.list())),
);
