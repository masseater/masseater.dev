import { rpcBody, served } from "#/api/index.server.ts";
import { Written } from "#/watashi/memo-input.ts";
import type { MemoRetractValue } from "#/watashi/memo-input.ts";

import { RetractMemo } from "./retract-memo.ts";

/**
 * @hime5 portal.retract-memo.server.retract-memo-live
 * @stability experimental
 */
export const RetractMemoLive = RetractMemo.toLayer(
  served(({ project, name, reason }: MemoRetractValue) =>
    rpcBody({
      schema: Written,
      call: ({ WATASHI }) => WATASHI.memoryWrite({ project, name, retract: true, reason }),
    }),
  ),
);
