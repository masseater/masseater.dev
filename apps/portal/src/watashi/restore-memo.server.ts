import { rpcBody, served } from "#/api/index.server.ts";
import { Written } from "#/watashi/memo-input.ts";
import type { MemoRestoreValue } from "#/watashi/memo-input.ts";

import { RestoreMemo } from "./restore-memo.ts";

/**
 * @hime5 portal.restore-memo.server.restore-memo-live
 * @stability experimental
 */
export const RestoreMemoLive = RestoreMemo.toLayer(
  served((restore: MemoRestoreValue) =>
    rpcBody({ schema: Written, call: ({ WATASHI }) => WATASHI.memoryWrite(restore) }),
  ),
);
