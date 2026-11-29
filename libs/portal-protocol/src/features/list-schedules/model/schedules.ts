export type ScheduleRun = Readonly<{
  id: number;
  slot: number | null;
  createdAt: number;
  takenAt: number | null;
  repliedAt: number | null;
  threadUrl: string | null;
  reply: string | null;
}>;

export type ScheduleView = Readonly<{
  id: string;
  name: string;
  description: string;
  cron: string;
  timezone: string;
  times: readonly string[];
  weekdays: readonly number[];
  project: string | null;
  model: string | null;
  prompt: string;
  enabled: boolean;
  nextRun: number | null;
  lastRun: ScheduleRun | null;
}>;

export type ScheduleDetail = ScheduleView &
  Readonly<{ nextRuns: readonly number[]; runs: readonly ScheduleRun[] }>;

export interface SchedulesRpc extends Rpc.WorkerEntrypointBranded {
  list: () => Promise<readonly ScheduleView[]>;
  get: (id: string) => Promise<ScheduleDetail | null>;
}
