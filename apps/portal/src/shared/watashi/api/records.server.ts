import { rpcBody, served } from "#/shared/api/index.server.ts";
import { LifePage } from "#/shared/watashi/model/life-item.ts";

import { recordsInput } from "./inputs.ts";
import { ReadRecords } from "./read-records.ts";
import { ReadTimeline } from "./read-timeline.ts";
import { timeline } from "./watashi-reads.server.ts";

/** @hime5 portal.records.server.read-timeline-live @stability experimental */
export const ReadTimelineLive = ReadTimeline.toLayer(served(() => timeline));

/** @hime5 portal.records.server.read-records-live @stability experimental */
export const ReadRecordsLive = ReadRecords.toLayer(
  served((search: Readonly<{ keyword?: string | undefined }>) =>
    rpcBody({ schema: LifePage, call: ({ WATASHI }) => WATASHI.lifeRead(recordsInput(search)) }),
  ),
);
