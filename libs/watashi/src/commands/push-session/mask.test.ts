import { layer as nodeServices } from "@effect/platform-node/NodeServices";
import { layer } from "@effect/vitest";
import { Array as Arr, Effect, Exit, Option, Record as Rec, String as Str, pipe } from "effect";
import type { FileSystem, Path, PlatformError, Schema } from "effect";
import { Base64, Base64Url } from "effect/encoding";
import type { ChildProcessSpawner } from "effect/process";
import { expect } from "vite-plus/test";

import type { WatashiFailed } from "#/errors.ts";

import { secretDetector } from "./detector.ts";
import type { Detector } from "./detector.ts";
import { encodeJson, isJsonArray, isObject, parseLines } from "./json-lines.ts";
import { maskWith } from "./mask.ts";

/** @hime5 watashi.mask.test.alnum */
const ALNUM = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";

/** @hime5 watashi.mask.test.tool-use-id */
const TOOL_USE_ID = "toolu_01CJcqCebo0eaEkGVdkHlGiF";

/** @hime5 watashi.mask.test.session */
const SESSION = "d2ecb348-3cde-4a66-93b9-6229842073a9";

/** @hime5 watashi.mask.test.non-secrets */
const NON_SECRETS: readonly string[] = [
  "session_01vHd0ME4KuyZzvP1w9o0XmG",
  TOOL_USE_ID,
  "cmsg_01JV6n1Ceo5OrwXjQX1DZxpguMvPy1qPd0MPwJj4Za5R2k",
  "979820b5c0a7f3e2d1c4b6a8e9f0123456789abc",
  SESSION,
  "/home/user/masseater.dev/apps/watashi-mcp/src/features/mcp/api/endpoint.server.ts",
  "apps/watashi-mcp/src/features/mcp/api/conversation-writer.server.ts",
  "会話履歴を watashi-mcp に取り込む",
];

/** @hime5 watashi.mask.test.fake-secret */
type FakeSecret = Readonly<{ name: string; value: string; context: string }>;

/** @hime5 watashi.mask.test.placement */
type Placement = Readonly<{
  name: string;
  line: (secret: FakeSecret) => Effect.Effect<string>;
  needle: (secret: FakeSecret) => Effect.Effect<string>;
}>;

/** @hime5 watashi.mask.test.ids */
const IDS = {
  uuid: "00000000-0000-4000-8000-000000000002",
  parentUuid: "00000000-0000-4000-8000-000000000001",
  timestamp: "2026-11-09T14:35:33.548Z",
  sessionId: SESSION,
};

const plain = ({ value }: FakeSecret): Effect.Effect<string> => Effect.succeed(value);

/** @hime5 watashi.mask.test.user-message */
const userMessage: Placement = {
  name: "user message",
  line: ({ value, context }) =>
    encodeJson({
      type: "user",
      ...IDS,
      message: { role: "user", content: `${context} これ使って ${value} で叩いて` },
    }),
  needle: plain,
};

const toolUse = (command: string): Schema.Json => ({
  role: "assistant",
  content: [{ type: "tool_use", id: TOOL_USE_ID, name: "Bash", input: { command } }],
});

const toolResult = (content: string): Schema.Json => ({
  role: "user",
  content: [{ type: "tool_result", tool_use_id: TOOL_USE_ID, content }],
});

/** @hime5 watashi.mask.test.line-step */
const LINE_STEP = 1;

/** @hime5 watashi.mask.test.quote-length */
const QUOTE_LENGTH = 1;

/** @hime5 watashi.mask.test.trailing-lines */
const TRAILING_LINES = 1;

/** @hime5 watashi.mask.test.encoder */
const encoder = new TextEncoder();

const encoded = ({ value }: FakeSecret): Effect.Effect<string> =>
  Effect.succeed(Base64.encode(encoder.encode(`token=${value}`)));

/** @hime5 watashi.mask.test.placements */
const PLACEMENTS: readonly Placement[] = [
  userMessage,
  {
    name: "Bash tool input",
    line: ({ value }) =>
      encodeJson({
        type: "assistant",
        ...IDS,
        message: toolUse(`export API_TOKEN='${value}' && curl -s https://example.com`),
      }),
    needle: plain,
  },
  {
    name: "multi-line tool result",
    line: ({ value }) =>
      encodeJson({
        type: "user",
        ...IDS,
        message: toolResult(`line one\nSECRET_TOKEN=${value}\nline three`),
      }),
    needle: plain,
  },
  {
    name: "JSON inside a string",
    line: ({ value }) =>
      encodeJson({ credentials: { token: value } }).pipe(
        Effect.flatMap((stdout) => encodeJson({ type: "user", ...IDS, toolUseResult: { stdout } })),
      ),
    needle: ({ value }) =>
      encodeJson(value).pipe(Effect.map(Str.slice(QUOTE_LENGTH, -QUOTE_LENGTH))),
  },
  {
    name: "base64 encoded",
    line: (secret) =>
      encoded(secret).pipe(
        Effect.flatMap((text) =>
          encodeJson({
            type: "user",
            ...IDS,
            message: { role: "user", content: `encoded: ${text}` },
          }),
        ),
      ),
    needle: encoded,
  },
];

const base64UrlJson = (value: Schema.Json): Effect.Effect<string> =>
  encodeJson(value).pipe(Effect.map((text) => Base64Url.encode(encoder.encode(text))));

const charOf =
  (alphabet: string) =>
  (value: number): string =>
    Option.getOrElse(Str.charAt(value % alphabet.length)(alphabet), () => "");

const pick =
  (alphabet: string) =>
  (length: number): string =>
    pipe(
      [...crypto.getRandomValues(new Uint32Array(length))],
      Arr.map(charOf(alphabet)),
      Arr.join(""),
    );

/** @hime5 watashi.mask.test.jwt-subject */
const JWT_SUBJECT = 24;

/** @hime5 watashi.mask.test.issued-at */
const ISSUED_AT = 1_800_000_000;

/** @hime5 watashi.mask.test.jwt-signature-bytes */
const JWT_SIGNATURE_BYTES = 32;

/** @hime5 watashi.mask.test.jwt */
const jwt: Effect.Effect<string> = Effect.all(
  [
    base64UrlJson({ alg: "HS256", typ: "JWT" }),
    base64UrlJson({ sub: pick(ALNUM)(JWT_SUBJECT), iat: ISSUED_AT }),
  ],
  { concurrency: 1 },
).pipe(
  Effect.map(([header, payload]) => {
    const signature = Base64Url.encode(crypto.getRandomValues(new Uint8Array(JWT_SIGNATURE_BYTES)));
    return `${header}.${payload}.${signature}`;
  }),
);

/** @hime5 watashi.mask.test.start */
const START = 0;

/** @hime5 watashi.mask.test.pem-line */
const PEM_LINE = 64;

const pemOf = (der: ArrayBuffer): string => {
  const body = Base64.encode(new Uint8Array(der));
  const lines = pipe(
    Arr.range(START, Math.ceil(body.length / PEM_LINE) - LINE_STEP),
    Arr.map((index) => Str.slice(index * PEM_LINE, (index + LINE_STEP) * PEM_LINE)(body)),
  );
  return `-----BEGIN PRIVATE KEY-----\n${Arr.join(lines, "\n")}\n-----END PRIVATE KEY-----\n`;
};

/** @hime5 watashi.mask.test.private-key */
const privateKey: Effect.Effect<string> = Effect.promise(() =>
  crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]),
).pipe(
  Effect.flatMap((pair) => Effect.promise(() => crypto.subtle.exportKey("pkcs8", pair.privateKey))),
  Effect.map(pemOf),
);

/** @hime5 watashi.mask.test.mixed-tail */
const MIXED_TAIL = "Aa0";

const mixed =
  (alphabet: string) =>
  (length: number): string =>
    `${pick(alphabet)(length - MIXED_TAIL.length)}${MIXED_TAIL}`;

/** @hime5 watashi.mask.test.github-pat */
const GITHUB_PAT = 36;

/** @hime5 watashi.mask.test.fine-grained-head */
const FINE_GRAINED_HEAD = 22;

/** @hime5 watashi.mask.test.fine-grained-tail */
const FINE_GRAINED_TAIL = 59;

/** @hime5 watashi.mask.test.url-safe */
const URL_SAFE = `${ALNUM}_-`;

/** @hime5 watashi.mask.test.anthropic-key */
const ANTHROPIC_KEY = 93;

/** @hime5 watashi.mask.test.openai-half */
const OPENAI_HALF = 74;

/** @hime5 watashi.mask.test.hex-digits */
const HEX_DIGITS = "0123456789abcdef";

/** @hime5 watashi.mask.test.openrouter-key */
const OPENROUTER_KEY = 64;

/** @hime5 watashi.mask.test.lower-alnum */
const LOWER_ALNUM = "abcdefghijklmnopqrstuvwxyz0123456789";

/** @hime5 watashi.mask.test.npm-token */
const NPM_TOKEN = 35;

/** @hime5 watashi.mask.test.digits */
const DIGITS = "0123456789";

/** @hime5 watashi.mask.test.slack-team */
const SLACK_TEAM = 12;

/** @hime5 watashi.mask.test.slack-bot */
const SLACK_BOT = 13;

/** @hime5 watashi.mask.test.slack-secret */
const SLACK_SECRET = 24;

/** @hime5 watashi.mask.test.stripe-key */
const STRIPE_KEY = 32;

/** @hime5 watashi.mask.test.upper-base32 */
const UPPER_BASE32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

/** @hime5 watashi.mask.test.aws-key */
const AWS_KEY = 16;

/** @hime5 watashi.mask.test.gcp-key */
const GCP_KEY = 35;

const prefixedSecrets = (): readonly FakeSecret[] => [
  { name: "github-pat", value: `ghp_${mixed(ALNUM)(GITHUB_PAT)}`, context: "GitHub のトークン" },
  {
    name: "github-fine-grained-pat",
    value: `github_pat_${mixed(ALNUM)(FINE_GRAINED_HEAD)}_${mixed(ALNUM)(FINE_GRAINED_TAIL)}`,
    context: "fine-grained token",
  },
  {
    name: "anthropic-api-key",
    value: `sk-ant-api03-${mixed(URL_SAFE)(ANTHROPIC_KEY)}AA`,
    context: "ANTHROPIC_API_KEY",
  },
  {
    name: "openai-api-key",
    value: `sk-proj-${mixed(URL_SAFE)(OPENAI_HALF)}T3BlbkFJ${mixed(URL_SAFE)(OPENAI_HALF)}`,
    context: "OpenAI",
  },
  {
    name: "openrouter-api-key",
    value: `sk-or-v1-${pick(HEX_DIGITS)(OPENROUTER_KEY)}`,
    context: "OpenRouter",
  },
  { name: "npm-access-token", value: `npm_${pick(LOWER_ALNUM)(NPM_TOKEN)}7`, context: "npm" },
  {
    name: "slack-bot-token",
    value: `xoxb-${pick(DIGITS)(SLACK_TEAM)}-${pick(DIGITS)(SLACK_BOT)}-${mixed(ALNUM)(SLACK_SECRET)}`,
    context: "Slack",
  },
  { name: "stripe-access-token", value: `sk_live_${mixed(ALNUM)(STRIPE_KEY)}`, context: "Stripe" },
  { name: "aws-access-token", value: `AKIA${pick(UPPER_BASE32)(AWS_KEY)}`, context: "AWS" },
  { name: "gcp-api-key", value: `AIza${mixed(URL_SAFE)(GCP_KEY)}`, context: "Google" },
];

/** @hime5 watashi.mask.test.cloudflare-token */
const CLOUDFLARE_TOKEN = 40;

/** @hime5 watashi.mask.test.pasted-token */
const PASTED_TOKEN = 48;

const bareSecrets = (): readonly FakeSecret[] => [
  {
    name: "cloudflare-api-token",
    value: mixed(URL_SAFE)(CLOUDFLARE_TOKEN),
    context: "cloudflare token",
  },
  { name: "bare-pasted-token", value: mixed(ALNUM)(PASTED_TOKEN), context: "これ使って" },
];

/** @hime5 watashi.mask.test.fake-secrets */
const fakeSecrets: Effect.Effect<readonly FakeSecret[]> = Effect.all([jwt, privateKey], {
  concurrency: 1,
}).pipe(
  Effect.map(([token, pem]) => [
    ...prefixedSecrets(),
    ...bareSecrets(),
    { name: "jwt", value: token, context: "Authorization: Bearer" },
    { name: "private-key", value: pem, context: "秘密鍵" },
  ]),
);

const imageLine = (data: string): Effect.Effect<string> =>
  encodeJson({
    type: "user",
    ...IDS,
    message: {
      role: "user",
      content: [{ type: "image", source: { type: "base64", media_type: "image/png", data } }],
    },
  });

/** @hime5 watashi.mask.test.non-secret-line */
const nonSecretLine: Effect.Effect<string> = encodeJson({
  type: "assistant",
  ...IDS,
  message: { role: "assistant", content: Arr.join(NON_SECRETS, "\n") },
});

/** @hime5 watashi.mask.test.finding */
type Finding = Effect.Success<ReturnType<Detector>>[number];

/** @hime5 watashi.mask.test.image-length */
const IMAGE_LENGTH = 4000;

/** @hime5 watashi.mask.test.signature-length */
const SIGNATURE_LENGTH = 400;

/** @hime5 watashi.mask.test.crossing-start */
const CROSSING_START = 4;

/** @hime5 watashi.mask.test.crossing-end */
const CROSSING_END = 5;

/** @hime5 watashi.mask.test.repeated */
const REPEATED = 3;

/** @hime5 watashi.mask.test.no-redactions */
const NO_REDACTIONS = 0;

/** @hime5 watashi.mask.test.unset-column */
const UNSET_COLUMN = 0;

/** @hime5 watashi.mask.test.real-detector */
const realDetector = secretDetector;

const stringsOf = (value: Schema.Json): readonly string[] => {
  if (typeof value === "string") {
    return [value];
  }
  if (isJsonArray(value)) {
    return pipe(value, Arr.flatMap(stringsOf));
  }
  if (isObject(value)) {
    return pipe(Rec.values(value), Arr.flatMap(stringsOf));
  }
  return [];
};

const decoded = (text: string): string =>
  pipe(
    parseLines(text),
    Arr.flatMap((line) => pipe(Option.toArray(line.json), Arr.flatMap(stringsOf))),
    Arr.join("\n"),
  );

const finding = (secret: string): Finding => ({
  ruleId: "fake",
  secret,
  encoded: false,
  startLine: 1,
  endLine: 1,
  startColumn: 1,
  endColumn: UNSET_COLUMN,
});

const detectWord =
  (word: string): Detector =>
  (text) =>
    Effect.succeed(
      pipe(
        [finding(word)],
        Arr.filter(() => Str.includes(word)(text)),
      ),
    );

/** @hime5 watashi.mask.test.recorder */
type Recorder = Readonly<{ seen: () => string; detect: Detector }>;

const recorder = (): Recorder => {
  const seen: string[] = [];
  return {
    seen: () => Arr.join(seen, ""),
    detect: (text): ReturnType<Detector> => {
      seen.push(text);
      return detectWord("TOKEN123")(text);
    },
  };
};

const crossingDetector: Detector = (text) =>
  Effect.succeed(
    pipe(
      [{ ...finding(""), encoded: true, startLine: CROSSING_START, endLine: CROSSING_END }],
      Arr.filter(() => Str.includes("hello\nworld")(text)),
    ),
  );

const ghostDetector: Detector = () => Effect.succeed([finding("ghost")]);

const masksSecret = (
  detect: Detector,
  placement: Placement,
): ((secret: FakeSecret) => Effect.Effect<void, WatashiFailed>) =>
  Effect.fn(function* masksOne(secret: FakeSecret): Effect.fn.Return<void, WatashiFailed> {
    const input = `${yield* placement.line(secret)}\n`;
    const needle = yield* placement.needle(secret);

    expect(decoded(input), secret.name).toContain(needle);

    const masked = yield* maskWith(detect)(input);

    expect(masked.redactions, secret.name).toBeGreaterThan(NO_REDACTIONS);
    expect(masked.text, secret.name).not.toContain(needle);
    expect(decoded(masked.text), secret.name).not.toContain(needle);
    expect(decoded(masked.text), secret.name).not.toContain(secret.value);
  });

const masksEverySecret: (
  placement: Placement,
) => Effect.Effect<
  void,
  WatashiFailed | PlatformError.PlatformError,
  FileSystem.FileSystem | Path.Path | ChildProcessSpawner.ChildProcessSpawner
> = Effect.fn(function* masksEverySecret(placement: Placement) {
  const detect = yield* realDetector;
  const secrets = yield* fakeSecrets;
  yield* Effect.forEach(secrets, masksSecret(detect, placement), { concurrency: 1 });
}, Effect.scoped);

/** @hime5 watashi.mask.test.keeps-lines */
const keepsLines = Effect.gen(function* keepsLineOrder() {
  const detect = yield* realDetector;
  const secrets = yield* fakeSecrets;
  const header = yield* nonSecretLine;
  const lines = [header, ...(yield* Effect.forEach(secrets, userMessage.line, { concurrency: 1 }))];
  const masked = yield* maskWith(detect)(`${Arr.join(lines, "\n")}\n`);
  const out = parseLines(masked.text);

  expect(out).toHaveLength(lines.length + TRAILING_LINES);
  expect(
    pipe(
      out,
      Arr.map((line) => Option.isSome(line.json)),
    ),
  ).toStrictEqual([
    ...pipe(
      lines,
      Arr.map(() => true),
    ),
    false,
  ]);
  expect(Arr.head(out).pipe(Option.map((line) => line.raw))).toStrictEqual(Option.some(header));
}).pipe(Effect.scoped);

/** @hime5 watashi.mask.test.keeps-non-secrets */
const keepsNonSecrets = Effect.gen(function* keepsIdentifiers() {
  const detect = yield* realDetector;
  const input = `${yield* nonSecretLine}\n`;
  const masked = yield* maskWith(detect)(input);

  expect(masked).toStrictEqual({ text: input, redactions: NO_REDACTIONS });
  expect(
    pipe(
      NON_SECRETS,
      Arr.every((value) => Str.includes(value)(decoded(masked.text))),
    ),
  ).toBe(true);
}).pipe(Effect.scoped);

/** @hime5 watashi.mask.test.masks-repeats */
const masksRepeats = Effect.gen(function* repeated() {
  const input = `${yield* encodeJson({ first: "x SECRET y SECRET", second: ["SECRET"] })}\n`;
  const masked = yield* maskWith(detectWord("SECRET"))(input);

  expect(masked.redactions).toBe(REPEATED);
  expect(masked.text).not.toContain("SECRET");
  expect(masked.text).toContain("[REDACTED:fake]");
});

/** @hime5 watashi.mask.test.redacts-crossing-line */
const redactsCrossingLine = Effect.gen(function* crossing() {
  const line = yield* encodeJson({
    type: "user",
    uuid: "u1",
    parentUuid: "u0",
    greeting: "hello",
    place: "world",
  });
  const other = yield* encodeJson({ type: "assistant", uuid: "u2", message: "fine" });
  const masked = yield* maskWith(crossingDetector)(`${line}\n${other}\n`);
  const [first, second] = parseLines(masked.text);

  expect(Option.flatMap(Option.fromNullishOr(first), (parsed) => parsed.json)).toStrictEqual(
    Option.some({
      type: "watashi-redacted-line",
      originalType: "user",
      uuid: "u1",
      parentUuid: "u0",
    }),
  );
  expect(Option.map(Option.fromNullishOr(second), (parsed) => parsed.raw)).toStrictEqual(
    Option.some(other),
  );
});

/** @hime5 watashi.mask.test.refuses-ghost */
const refusesGhost = Effect.gen(function* ghost() {
  const input = `${yield* encodeJson({ key: "value" })}\n`;
  const exit = yield* Effect.exit(maskWith(ghostDetector)(input));

  expect(Exit.isFailure(exit)).toBe(true);
});

/** @hime5 watashi.mask.test.skips-images */
const skipsImages = Effect.gen(function* image() {
  const data = pick(ALNUM)(IMAGE_LENGTH);
  const recorded = recorder();
  const input = `${yield* imageLine(data)}\n`;
  const masked = yield* maskWith(recorded.detect)(input);

  expect(masked.text).toBe(input);
  expect(recorded.seen()).not.toContain(data);
});

const thinkingLine =
  (signature: string) =>
  (text: string): Effect.Effect<string> =>
    encodeJson({
      type: "assistant",
      message: {
        role: "assistant",
        content: [
          { type: "thinking", thinking: text, signature },
          { type: "redacted_thinking", data: signature },
        ],
      },
    });

/** @hime5 watashi.mask.test.skips-signatures */
const skipsSignatures = Effect.gen(function* thinking() {
  const signature = pick(ALNUM)(SIGNATURE_LENGTH);
  const line = thinkingLine(signature);
  const recorded = recorder();
  const masked = yield* maskWith(recorded.detect)(`${yield* line("uses TOKEN123")}\n`);

  expect(masked.text).toBe(`${yield* line("uses [REDACTED:fake]")}\n`);
  expect(recorded.seen()).not.toContain(signature);
});

/** @hime5 watashi.mask.test.masks-plain-lines */
const masksPlainLines = Effect.gen(function* plainText() {
  const masked = yield* maskWith(detectWord("TOKEN123"))("plain TOKEN123 line\n");

  expect(masked.text).toBe("plain [REDACTED:fake] line\n");
});

layer(nodeServices)("mask with h56m", (it) => {
  for (const placement of PLACEMENTS) {
    it.effect(`removes every secret from a ${placement.name}`, () => masksEverySecret(placement));
  }

  it.effect("keeps every line as JSON in the same order", () => keepsLines);

  it.effect("leaves IDs, commits, UUIDs, paths and Japanese alone", () => keepsNonSecrets);
});

layer(nodeServices)("mask fails safe", (it) => {
  it.effect("masks a secret every time it appears", () => masksRepeats);

  it.effect("redacts the whole line when a finding crosses strings", () => redactsCrossingLine);

  it.effect("refuses to send when a finding never goes away", () => refusesGhost);

  it.effect("never scans or rewrites image base64", () => skipsImages);

  it.effect("scans thinking but never its signature", () => skipsSignatures);

  it.effect("masks lines that are not JSON", () => masksPlainLines);
});
