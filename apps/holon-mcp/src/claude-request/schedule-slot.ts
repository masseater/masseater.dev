/** @hime5 holon-mcp.schedule-slot.queued-slot */
export type QueuedSlot = Readonly<{
  text: string;
  sender: string;
  project: string | null;
  scheduleId: string;
  slot: number | null;
}>;

/** @hime5 holon-mcp.schedule-slot.queued-run */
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

/** @hime5 holon-mcp.schedule-slot.dispatched */
export type Dispatched = Readonly<{ queued: number; woken: readonly string[] }>;
