import { rpcBody, served } from "#/api/index.server.ts";
import { Written } from "#/watashi/memo-input.ts";
import type { MemoChangeValue } from "#/watashi/memo-input.ts";

import { ChangeMemo } from "./change-memo.ts";

/**
 * @hime5 portal.change-memo.server.change-memo-live
 * @stability experimental
 */
export const ChangeMemoLive = ChangeMemo.toLayer(
  served(({ change }: Readonly<{ change: MemoChangeValue }>) =>
    rpcBody({ schema: Written, call: ({ WATASHI }) => WATASHI.memoryWrite(change) }),
  ),
);
