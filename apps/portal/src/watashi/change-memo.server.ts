import { rpcBody, served } from "#/api/index.server.ts";
import { Written } from "#/watashi/memo-input.ts";
import type { MemoEditValue } from "#/watashi/memo-input.ts";

import { ChangeMemo } from "./change-memo.ts";

/**
 * @hime5 portal.change-memo.server.change-memo-live
 * @stability experimental
 */
export const ChangeMemoLive = ChangeMemo.toLayer(
  served((change: MemoEditValue) =>
    rpcBody({ schema: Written, call: ({ WATASHI }) => WATASHI.memoryWrite(change) }),
  ),
);
