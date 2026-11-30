import type { ReadCredentialsLive as server0 } from "#/entities/credential/api/credentials.server.ts";
import type { ReadCredentials as service0 } from "#/entities/credential/api/read-credentials.ts";
import type {
  ReadMoneyLive as server1,
  ReadTransactionsLive as server2,
} from "#/entities/money/api/money.server.ts";
import type { ReadMoney as service1 } from "#/entities/money/api/read-money.ts";
import type { ReadTransactions as service2 } from "#/entities/money/api/read-transactions.ts";
import type { ReadSchedule as service3 } from "#/entities/schedule/api/read-schedule.ts";
import type { ReadSchedules as service4 } from "#/entities/schedule/api/read-schedules.ts";
import type {
  ReadSchedulesLive as server3,
  ReadScheduleLive as server4,
} from "#/entities/schedule/api/schedules.server.ts";
import type { ReadDecks as service5 } from "#/entities/slide/api/read-decks.ts";
import type { SearchSlides as service6 } from "#/entities/slide/api/search-slides.ts";
import type {
  ReadDecksLive as server5,
  SearchSlidesLive as server6,
} from "#/entities/slide/api/slides.server.ts";
import type { ChangeMemoLive as server7 } from "#/entities/watashi/api/change-memo.server.ts";
import type { ChangeMemo as service7 } from "#/entities/watashi/api/change-memo.ts";
import type {
  ReadMemosLive as server8,
  ReadMemoProjectsLive as server9,
  ReadMemoLive as server10,
  ReadWeeksLive as server11,
} from "#/entities/watashi/api/memos.server.ts";
import type { ReadConversation as service8 } from "#/entities/watashi/api/read-conversation.ts";
import type { ReadMemoProjects as service9 } from "#/entities/watashi/api/read-memo-projects.ts";
import type { ReadMemo as service10 } from "#/entities/watashi/api/read-memo.ts";
import type { ReadMemos as service11 } from "#/entities/watashi/api/read-memos.ts";
import type { ReadProfile as service12 } from "#/entities/watashi/api/read-profile.ts";
import type { ReadRecords as service13 } from "#/entities/watashi/api/read-records.ts";
import type { ReadSessions as service14 } from "#/entities/watashi/api/read-sessions.ts";
import type { ReadTimeline as service15 } from "#/entities/watashi/api/read-timeline.ts";
import type { ReadWeeks as service16 } from "#/entities/watashi/api/read-weeks.ts";
import type {
  ReadTimelineLive as server12,
  ReadRecordsLive as server13,
} from "#/entities/watashi/api/records.server.ts";
import type {
  ReadProfileLive as server14,
  ReadSessionsLive as server15,
  ReadConversationLive as server16,
} from "#/entities/watashi/api/sessions.server.ts";

import type { app } from "#/app/app.ts";

/** @stability experimental */
export type { Register } from "@masseater.dev/plover/register";

declare module "@masseater.dev/plover/register" {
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
      | typeof service16;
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
      | typeof server16;
  }
}

/** @stability experimental */
export type App = typeof app;
