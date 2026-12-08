/** @hime5 kikite.kikite.host */
export const HOST = "kikite.masseater.dev";

/** @hime5 kikite.kikite.api-port */
export const API_PORT = 8080;

/** @hime5 kikite.kikite.dev-api-port */
export const DEV_API_PORT = 5181;

/** @hime5 kikite.kikite.interviewer-image */
export const INTERVIEWER_IMAGE = "InterviewerImage";

/** @hime5 kikite.kikite.interviewer-instance */
export const INTERVIEWER_INSTANCE = { vcpu: 0.5, memoryMib: 1280, diskMb: 2000 } as const;

/** @hime5 kikite.kikite.interviewer-idle */
export const INTERVIEWER_IDLE = { minutes: 10 } as const;

/** @hime5 kikite.kikite.interviewer-startup */
export const INTERVIEWER_STARTUP = { probes: 60, spacing: "500 millis" } as const;

/** @hime5 kikite.kikite.telemetry-service */
export const TELEMETRY_SERVICE = "kikite-web";

/** @hime5 kikite.kikite.traces-path */
export const TRACES_PATH = "/api/otlp/v1/traces";

/** @hime5 kikite.kikite.summary-model */
export const SUMMARY_MODEL = "opus";

/** @hime5 kikite.kikite.question-model */
export const QUESTION_MODEL = "opus";

/** @hime5 kikite.kikite.research-model */
export const RESEARCH_MODEL = "opus";

/** @hime5 kikite.kikite.correction-model */
export const CORRECTION_MODEL = "sonnet";

/** @hime5 kikite.kikite.research-tooling */
export const RESEARCH_TOOLING = { tools: ["WebSearch", "WebFetch"], maxTurns: 8 } as const;
