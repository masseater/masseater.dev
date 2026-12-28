/** @hime5 holon-mcp.schedule-definition.schedule-definition */
export type ScheduleDefinition = Readonly<{
  id: string;
  name: string;
  description: string;
  cron: string;
  timezone: string;
  project?: string;
  model?: string;
  prompt: string;
}>;
