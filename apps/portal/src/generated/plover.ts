/// <reference path="../../node_modules/.plover/site-config.d.ts" />

import type {
  ReadCredentialsLive as server0,
  ReadAgentTokenLive as server1,
} from "#/credential/credentials.server.ts";
import type { ReadAgentToken as service0 } from "#/credential/read-agent-token.ts";
import type { ReadCredentials as service1 } from "#/credential/read-credentials.ts";
import type {
  ReadMoneyLive as server2,
  ReadTransactionsLive as server3,
} from "#/money/money.server.ts";
import type { ReadMoney as service2 } from "#/money/read-money.ts";
import type { ReadTransactions as service3 } from "#/money/read-transactions.ts";
import type { AppRoute as routes } from "#/routes/index.ts";
import type { ReadDecks as service4 } from "#/slide/read-decks.ts";
import type { SearchSlides as service5 } from "#/slide/search-slides.ts";
import type {
  ReadDecksLive as server4,
  SearchSlidesLive as server5,
} from "#/slide/slides.server.ts";
import type { ChangeMemoLive as server6 } from "#/watashi/memo/change-memo.server.ts";
import type { ChangeMemo as service6 } from "#/watashi/memo/change-memo.ts";
import type {
  ReadMemosLive as server7,
  ReadMemoProjectsLive as server8,
  ReadMemoLive as server9,
  ReadWeeksLive as server10,
} from "#/watashi/memo/memos.server.ts";
import type { ReadMemoProjects as service7 } from "#/watashi/memo/read-memo-projects.ts";
import type { ReadMemo as service8 } from "#/watashi/memo/read-memo.ts";
import type { ReadMemos as service9 } from "#/watashi/memo/read-memos.ts";
import type { ReadWeeks as service10 } from "#/watashi/memo/read-weeks.ts";
import type { RestoreMemoLive as server11 } from "#/watashi/memo/restore-memo.server.ts";
import type { RestoreMemo as service11 } from "#/watashi/memo/restore-memo.ts";
import type { RetractMemoLive as server12 } from "#/watashi/memo/retract-memo.server.ts";
import type { RetractMemo as service12 } from "#/watashi/memo/retract-memo.ts";
import type { ReadConversation as service13 } from "#/watashi/read-conversation.ts";
import type { ReadProfile as service14 } from "#/watashi/read-profile.ts";
import type { ReadRecords as service15 } from "#/watashi/read-records.ts";
import type { ReadSessions as service16 } from "#/watashi/read-sessions.ts";
import type { ReadTimeline as service17 } from "#/watashi/read-timeline.ts";
import type {
  ReadTimelineLive as server13,
  ReadRecordsLive as server14,
} from "#/watashi/records.server.ts";
import type {
  ReadProfileLive as server15,
  ReadSessionsLive as server16,
  ReadConversationLive as server17,
} from "#/watashi/sessions.server.ts";

import type { app } from "#/app.ts";

/** @stability experimental */
export type { Register } from "@r_masseater/plover/register";

declare module "@r_masseater/plover/register" {
  interface Register {
    readonly remote:
      | typeof service0
      | typeof service1
      | typeof service2
      | typeof service3
      | typeof service4
      | typeof service5
      | typeof service6
      | typeof service7
      | typeof service8
      | typeof service9
      | typeof service10
      | typeof service11
      | typeof service12
      | typeof service13
      | typeof service14
      | typeof service15
      | typeof service16
      | typeof service17;
    readonly server:
      | typeof server0
      | typeof server1
      | typeof server2
      | typeof server3
      | typeof server4
      | typeof server5
      | typeof server6
      | typeof server7
      | typeof server8
      | typeof server9
      | typeof server10
      | typeof server11
      | typeof server12
      | typeof server13
      | typeof server14
      | typeof server15
      | typeof server16
      | typeof server17;
    readonly routes: typeof routes;
  }
}

/** @stability experimental */
export type App = typeof app;
