import { Option } from "effect";
import { expect, test } from "vite-plus/test";

import { readWindows } from "./read-windows.ts";

/** @hime5 repositories.read-windows.test.event */
const EVENT =
  '{"type":"rate_limit_event","rate_limit_info":{"status":"allowed","unifiedWindows":{"five_hour":{"status":"allowed","utilization":0.25,"resetsAt":1767261600},"seven_day":{"status":"allowed","utilization":0.5,"resetsAt":1767600000}}}}';

/** @hime5 repositories.read-windows.test.later-event */
const LATER_EVENT =
  '{"type":"rate_limit_event","rate_limit_info":{"status":"allowed","unifiedWindows":{"five_hour":{"status":"allowed","utilization":0.75,"resetsAt":1767261600}}}}';

test("応答の途中の rate_limit_event から 5 時間枠と週の枠を読む", () => {
  expect(readWindows(`{"type":"system"}\n${EVENT}\n{"type":"result"}\n`)).toStrictEqual({
    fiveHour: Option.some({ used: 0.25, resetsAt: 1_767_261_600_000 }),
    sevenDay: Option.some({ used: 0.5, resetsAt: 1_767_600_000_000 }),
  });
});

test("何度も届いたら最後の値を使い、無い枠は読めないとする", () => {
  expect(readWindows(`${EVENT}\n${LATER_EVENT}`)).toStrictEqual({
    fiveHour: Option.some({ used: 0.75, resetsAt: 1_767_261_600_000 }),
    sevenDay: Option.none(),
  });
});

test("JSON でない行や別の知らせだけなら、読めないとする", () => {
  expect(readWindows('Invalid API key\n{"type":"result"}')).toStrictEqual({
    fiveHour: Option.none(),
    sevenDay: Option.none(),
  });
});
