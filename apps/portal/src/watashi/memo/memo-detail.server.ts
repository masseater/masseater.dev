import { Effect } from "effect";

import type { PortalFailed, Upstreams } from "#/api/index.server.ts";
import { rpcBody } from "#/api/index.server.ts";

import { Revisions } from "./memo-revisions.ts";
import type { MemoKeyValue, RevisionValue } from "./memo-revisions.ts";
import { MemoList } from "./memo.ts";
import type { MemoValue } from "./memo.ts";

export const memoDetail = (
  key: MemoKeyValue,
): Effect.Effect<
  Readonly<{ memo: readonly MemoValue[]; revisions: readonly RevisionValue[] }>,
  PortalFailed,
  Upstreams
> =>
  Effect.all(
    {
      found: rpcBody({ schema: MemoList, call: ({ WATASHI }) => WATASHI.memoryRead(key) }),
      history: rpcBody({
        schema: Revisions,
        call: ({ WATASHI }) => WATASHI.memoryRead({ ...key, revisions: true }),
      }),
    },
    { concurrency: "unbounded" },
  ).pipe(Effect.map(({ found, history }) => ({ memo: found.items, revisions: history.revisions })));
