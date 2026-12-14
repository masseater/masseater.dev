import { queryObservabilityTelemetry } from "@distilled.cloud/cloudflare/workers";
import { runMainWith } from "@r_masseater/node-repo/node-main";
import {
  Array as Arr,
  Clock,
  Config,
  Console,
  Duration,
  Effect,
  Redacted,
  Schema,
  pipe,
} from "effect";
import { HttpBody, HttpClient, HttpClientRequest, HttpClientResponse } from "effect/http";

import { cloudflare } from "#/cloudflare-layer.ts";

/** @hime5 repositories.verify-issues-detection-command.script-name */
const SCRIPT_NAME = "issues-detection-probe";

/** @hime5 repositories.verify-issues-detection-command.compatibility-date */
const COMPATIBILITY_DATE = "2026-11-01";

/** @hime5 repositories.verify-issues-detection-command.calls */
const CALLS = 3;

/** @hime5 repositories.verify-issues-detection-command.propagation-seconds */
const PROPAGATION_SECONDS = 30;

/** @hime5 repositories.verify-issues-detection-command.propagation */
const PROPAGATION = Duration.seconds(PROPAGATION_SECONDS);

/** @hime5 repositories.verify-issues-detection-command.detection-minutes */
const DETECTION_MINUTES = 5;

/** @hime5 repositories.verify-issues-detection-command.detection */
const DETECTION = Duration.minutes(DETECTION_MINUTES);

/** @hime5 repositories.verify-issues-detection-command.event-limit */
const EVENT_LIMIT = 100;

/** @hime5 repositories.verify-issues-detection-command.api */
const API = "https://api.cloudflare.com/client/v4";

/** @hime5 repositories.verify-issues-detection-command.browser-stack */
const BROWSER_STACK = Arr.join(
  [
    "TypeError: Cannot read properties of undefined (reading 'name')",
    "    at tagOf (https://masseater.dev/assets/index-AbC.js:1:100)",
    "    at https://masseater.dev/assets/index-AbC.js:1:200",
  ],
  "\n",
);

/** @hime5 repositories.verify-issues-detection-command.worker-stack */
const WORKER_STACK = Arr.join(
  [
    "Error: probe defect",
    "    at handler (file:///bundle/dist/ssr/index.js:12:34)",
    "    at run (file:///bundle/dist/ssr/assets/x.js:5:6)",
  ],
  "\n",
);

/** @hime5 repositories.verify-issues-detection-command.received-log */
const RECEIVED_LOG = {
  message: "otlp.log",
  level: "INFO",
  annotations: {
    service: "probe",
    severityNumber: 17,
    severityText: "ERROR",
    body: "TypeError",
    attributes: {
      "exception.type": "TypeError",
      "exception.message": "Cannot read properties of undefined (reading 'name')",
      "exception.stacktrace": BROWSER_STACK,
    },
  },
  spans: {},
  fiberId: "#1",
};

/** @hime5 repositories.verify-issues-detection-command.wide-event */
const WIDE_EVENT = {
  message: "wide_event",
  level: "INFO",
  annotations: {
    event: "wide_event",
    service: "probe",
    route: "/wide",
    statusCode: 200,
    durationMs: 3,
    hasError: true,
    logs: [
      {
        level: "ERROR",
        message: "plover server implementation died",
        "exception.type": "Error",
        "exception.message": "probe defect",
        "exception.stacktrace": WORKER_STACK,
      },
    ],
    spans: [],
  },
  spans: {},
  fiberId: "#2",
};

/** @hime5 repositories.verify-issues-detection-command.encode-json */
const encodeJson = Schema.encodeEffect(Schema.fromJsonString(Schema.Unknown));

/** @hime5 repositories.verify-issues-detection-command.worker-source */
const workerSource = Effect.all([encodeJson(RECEIVED_LOG), encodeJson(WIDE_EVENT)], {
  concurrency: 1,
}).pipe(
  Effect.map(
    ([received, wide]) => `export default {
  async fetch(request) {
    const path = new URL(request.url).pathname;
    if (path === "/receiver") {
      console.info(${received});
      return new Response("receiver");
    }
    if (path === "/wide") {
      console.info(${wide});
      return new Response("wide");
    }
    if (path === "/throw") {
      throw new Error("issues probe uncaught");
    }
    return new Response("ok");
  },
};
`,
  ),
);

/** @hime5 repositories.verify-issues-detection-command.subdomain */
const Subdomain = Schema.Struct({ result: Schema.Struct({ subdomain: Schema.String }) });

const authorized = Effect.fn("authorized")(function* authorized(
  request: HttpClientRequest.HttpClientRequest,
) {
  const token = yield* Config.Redacted("CLOUDFLARE_API_TOKEN");
  const response = yield* request.pipe(
    HttpClientRequest.setHeaders({ authorization: `Bearer ${Redacted.value(token)}` }),
    HttpClient.execute,
  );
  const text = yield* response.text;
  yield* Console.log(`${request.method} ${request.url} ${String(response.status)}`);
  return { response, text };
});

const scriptForm = Effect.fn("scriptForm")(function* scriptForm(issues: boolean) {
  const metadata = yield* encodeJson({
    main_module: "worker.js",
    compatibility_date: COMPATIBILITY_DATE,
    observability: {
      enabled: true,
      logs: { enabled: true, invocation_logs: false, persist: true },
      issues: { enabled: issues },
    },
  });
  const source = yield* workerSource;
  const form = new FormData();
  form.append("metadata", new Blob([metadata], { type: "application/json" }));
  form.append(
    "worker.js",
    new Blob([source], { type: "application/javascript+module" }),
    "worker.js",
  );
  return HttpBody.formData(form);
});

const upload = Effect.fn("upload")(function* upload(accountId: string, issues: boolean) {
  const script = `${API}/accounts/${accountId}/workers/scripts/${SCRIPT_NAME}`;
  const body = yield* scriptForm(issues);
  const { text } = yield* authorized(
    HttpClientRequest.put(script).pipe(HttpClientRequest.setBody(body)),
  );
  yield* Console.log(text);
  const enabled = HttpBody.jsonUnsafe({ enabled: true });
  yield* authorized(
    HttpClientRequest.post(`${script}/subdomain`).pipe(HttpClientRequest.setBody(enabled)),
  );
});

const host = Effect.fn("host")(function* host(accountId: string) {
  const { response } = yield* authorized(
    HttpClientRequest.get(`${API}/accounts/${accountId}/workers/subdomain`),
  );
  const { result } = yield* HttpClientResponse.schemaBodyJson(Subdomain)(response);
  return `https://${SCRIPT_NAME}.${result.subdomain}.workers.dev`;
});

const call = Effect.fn("call")(function* call(origin: string, path: string) {
  yield* Effect.forEach(
    Arr.replicate(path, CALLS),
    (each) =>
      HttpClient.get(`${origin}${each}`).pipe(
        Effect.flatMap((response) => Console.log(`${each} ${String(response.status)}`)),
        Effect.catch((error) => Console.log(`${each} failed: ${String(error)}`)),
      ),
    { concurrency: 1, discard: true },
  );
});

const printIssues = Effect.fn("printIssues")(function* printIssues(accountId: string) {
  const { text } = yield* authorized(
    pipe(
      HttpClientRequest.get(`${API}/accounts/${accountId}/workers/observability/issues`),
      HttpClientRequest.setUrlParams({ service: SCRIPT_NAME, perPage: "100" }),
    ),
  );
  yield* Console.log(`issues: ${text}`);
});

const printExceptions = Effect.fn("printExceptions")(function* printExceptions(
  accountId: string,
  from: number,
) {
  const result = yield* queryObservabilityTelemetry({
    accountId,
    queryId: SCRIPT_NAME,
    view: "events",
    limit: EVENT_LIMIT,
    timeframe: { from, to: yield* Clock.currentTimeMillis },
    parameters: {
      filters: [
        { key: "$metadata.service", operation: "eq", type: "string", value: SCRIPT_NAME },
        { key: "$metadata.type", operation: "eq", type: "string", value: "exception" },
      ],
    },
  });
  const events = yield* encodeJson(result.events);
  yield* Console.log(`exception events: ${events}`);
});

const probeLogs = Effect.fn("probeLogs")(function* probeLogs(accountId: string, origin: string) {
  yield* Effect.sleep(PROPAGATION);
  yield* call(origin, "/receiver");
  yield* call(origin, "/wide");
  yield* Effect.sleep(DETECTION);
  yield* printIssues(accountId);
});

const probeWithoutIssues = Effect.fn("probeWithoutIssues")(function* probeWithoutIssues(
  accountId: string,
  origin: string,
) {
  yield* upload(accountId, false);
  yield* Effect.sleep(PROPAGATION);
  const from = yield* Clock.currentTimeMillis;
  yield* call(origin, "/throw");
  yield* Effect.sleep(DETECTION);
  yield* printIssues(accountId);
  yield* printExceptions(accountId, from);
});

const probe = Effect.fn("probe")(function* probe(accountId: string) {
  const origin = yield* host(accountId);
  yield* probeLogs(accountId, origin);
  yield* probeWithoutIssues(accountId, origin);
});

/** @hime5 repositories.verify-issues-detection-command.verify-issues-detection */
const verifyIssuesDetection = Effect.gen(function* verifyIssuesDetection() {
  const accountId = yield* Config.String("CLOUDFLARE_ACCOUNT_ID");
  yield* Effect.acquireUseRelease(
    upload(accountId, true),
    () => probe(accountId),
    () =>
      authorized(
        HttpClientRequest.delete(`${API}/accounts/${accountId}/workers/scripts/${SCRIPT_NAME}`),
      ).pipe(Effect.ignore),
  );
});

export const runVerifyIssuesDetection = (): void => {
  runMainWith({ serviceName: "verify-issues-detection", services: cloudflare })(
    verifyIssuesDetection,
  );
};
