import { rpcBody, served } from "#/shared/api/index.server.ts";
import { Written } from "#/shared/watashi/model/memo-input.ts";
import type { MemoChangeValue } from "#/shared/watashi/model/memo-input.ts";

import { ChangeMemo } from "./change-memo.ts";

/** @stability experimental */
export const ChangeMemoLive = ChangeMemo.toLayer(
  served(({ change }: Readonly<{ change: MemoChangeValue }>) =>
    rpcBody({ schema: Written, call: ({ WATASHI }) => WATASHI.memoryWrite(change) }),
  ),
);
