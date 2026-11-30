export type QueuedSlot = Readonly<{
  text: string;
  sender: string;
  project: string | null;
  scheduleId: string;
  slot: number | null;
}>;

export type QueuedRun = Readonly<{
  id: number;
  scheduleId: string;
  slot: number | null;
  createdAt: number;
  takenAt: number | null;
  repliedAt: number | null;
  threadUrl: string | null;
  reply: string | null;
}>;

export type Dispatched = Readonly<{ queued: number; woken: readonly string[] }>;

export interface ScheduleQueueRpc extends Rpc.WorkerEntrypointBranded {
  enqueue: (slots: readonly QueuedSlot[]) => Promise<Dispatched>;
  lastRuns: () => Promise<readonly QueuedRun[]>;
  runs: (scheduleId: string) => Promise<readonly QueuedRun[]>;
}
