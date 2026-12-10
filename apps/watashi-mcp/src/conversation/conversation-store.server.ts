import type { SQL } from "drizzle-orm";
import { and, asc, count, desc, eq, gte, inArray, lte, max, sum } from "drizzle-orm";
import { Array as Arr, Effect, Option, pipe } from "effect";

import type { Database, Build } from "#/db/index.server.ts";
import { query } from "#/db/index.server.ts";
import { conversationChunk, conversationSession } from "#/db/index.ts";
import type {
  ConversationChunk,
  ConversationKind,
  ConversationSession,
  StorageFailed,
} from "#/db/index.ts";

/** @hime5 watashi-mcp.conversation.conversation-store.session-key */
export type SessionKey = Readonly<{ kind: ConversationKind; sessionId: string }>;

/** @hime5 watashi-mcp.conversation.conversation-store.file-key */
export type FileKey = SessionKey & Readonly<{ file: string }>;

/** @hime5 watashi-mcp.conversation.conversation-store.chunk-key */
export type ChunkKey = FileKey & Readonly<{ start: number }>;

/** @hime5 watashi-mcp.conversation.conversation-store.chunk-page */
export type ChunkPage = FileKey & Readonly<{ cursor: number; limit: number }>;

/** @hime5 watashi-mcp.conversation.conversation-store.session-page */
export type SessionPage = Readonly<{ kind: ConversationKind; limit: number }>;

/** @hime5 watashi-mcp.conversation.conversation-store.file-summary */
export type FileSummary = Readonly<{
  file: string;
  bytes: number;
  chunks: number;
  redactions: number;
}>;

/** @hime5 watashi-mcp.conversation.conversation-store.session-summary */
export type SessionSummary = ConversationSession & Readonly<{ files: readonly FileSummary[] }>;

/** @hime5 watashi-mcp.conversation.conversation-store.file-totals */
type FileTotals = Readonly<{
  file: string;
  bytes: number | null;
  chunks: number;
  redactions: string | null;
}>;

/** @hime5 watashi-mcp.conversation-store.server.nothing */
const NOTHING = 0;

const sameFile = ({ kind, sessionId, file }: FileKey): ReturnType<typeof and> =>
  and(
    eq(conversationChunk.kind, kind),
    eq(conversationChunk.sessionId, sessionId),
    eq(conversationChunk.file, file),
  );

const orNothing = (value: number | null): number =>
  pipe(
    Option.fromNullishOr(value),
    Option.getOrElse(() => NOTHING),
  );

export const committedEnd = (key: FileKey): Effect.Effect<number, StorageFailed, Database> =>
  query((db) =>
    db
      .select({ end: max(conversationChunk.end) })
      .from(conversationChunk)
      .where(sameFile(key)),
  ).pipe(
    Effect.map((rows) =>
      pipe(
        Arr.head(rows),
        Option.match({ onNone: () => NOTHING, onSome: (row) => orNothing(row.end) }),
      ),
    ),
  );

export const chunkAt = ({
  start,
  ...key
}: ChunkKey): Effect.Effect<Option.Option<ConversationChunk>, StorageFailed, Database> =>
  query((db) =>
    db
      .select()
      .from(conversationChunk)
      .where(and(sameFile(key), eq(conversationChunk.start, start))),
  ).pipe(Effect.map(Arr.head));

const toFileSummary = ({ file, bytes, chunks, redactions }: FileTotals): FileSummary => ({
  file,
  bytes: orNothing(bytes),
  chunks,
  redactions: pipe(
    Option.fromNullishOr(redactions),
    Option.match({ onNone: () => NOTHING, onSome: Number }),
  ),
});

export const filesOf = ({
  kind,
  sessionId,
}: SessionKey): Effect.Effect<readonly FileSummary[], StorageFailed, Database> =>
  query((db) =>
    db
      .select({
        file: conversationChunk.file,
        bytes: max(conversationChunk.end),
        chunks: count(),
        redactions: sum(conversationChunk.redactions),
      })
      .from(conversationChunk)
      .where(and(eq(conversationChunk.kind, kind), eq(conversationChunk.sessionId, sessionId)))
      .groupBy(conversationChunk.file)
      .orderBy(asc(conversationChunk.file)),
  ).pipe(Effect.map(Arr.map(toFileSummary)));

/** @hime5 watashi-mcp.conversation.conversation-store.session-file-totals */
type SessionFileTotals = FileTotals & Readonly<{ sessionId: string }>;

const recentSessions = ({
  kind,
  limit,
}: SessionPage): Effect.Effect<readonly ConversationSession[], StorageFailed, Database> =>
  query((db) =>
    db
      .select()
      .from(conversationSession)
      .where(eq(conversationSession.kind, kind))
      .orderBy(desc(conversationSession.lastAt))
      .limit(limit),
  );

const recentFiles = ({
  kind,
  limit,
}: SessionPage): Effect.Effect<readonly SessionFileTotals[], StorageFailed, Database> => {
  const recentIn: Build<SQL | undefined> = (db) => {
    const recent = db
      .select({ sessionId: conversationSession.sessionId })
      .from(conversationSession)
      .where(eq(conversationSession.kind, kind))
      .orderBy(desc(conversationSession.lastAt))
      .limit(limit);
    return and(eq(conversationChunk.kind, kind), inArray(conversationChunk.sessionId, recent));
  };
  return query((db) =>
    db
      .select({
        sessionId: conversationChunk.sessionId,
        file: conversationChunk.file,
        bytes: max(conversationChunk.end),
        chunks: count(),
        redactions: sum(conversationChunk.redactions),
      })
      .from(conversationChunk)
      .where(recentIn(db))
      .groupBy(conversationChunk.sessionId, conversationChunk.file)
      .orderBy(asc(conversationChunk.file)),
  );
};

/** @hime5 watashi-mcp.conversation-store.server.no-files */
const NO_FILES: readonly FileSummary[] = [];

const summaryWith =
  (bySession: Readonly<Record<string, readonly SessionFileTotals[]>>) =>
  (session: ConversationSession): SessionSummary => ({
    ...session,
    files: pipe(
      Option.fromUndefinedOr(bySession[session.sessionId]),
      Option.match({ onNone: () => NO_FILES, onSome: Arr.map(toFileSummary) }),
    ),
  });

const attachFiles = ([sessions, files]: readonly [
  readonly ConversationSession[],
  readonly SessionFileTotals[],
]): readonly SessionSummary[] => {
  const bySession = pipe(
    files,
    Arr.groupBy((row) => row.sessionId),
  );
  return pipe(sessions, Arr.map(summaryWith(bySession)));
};

export const listSessions = (
  page: SessionPage,
): Effect.Effect<readonly SessionSummary[], StorageFailed, Database> =>
  Effect.all([recentSessions(page), recentFiles(page)], { concurrency: "unbounded" }).pipe(
    Effect.map(attachFiles),
  );

/** @hime5 watashi-mcp.conversation.conversation-store.session-range */
export type SessionRange = SessionPage &
  Readonly<{ from: Option.Option<string>; to: Option.Option<string> }>;

const rangeConditions = ({
  from,
  to,
}: Pick<SessionRange, "from" | "to">): readonly (SQL | undefined)[] => [
  ...pipe(
    from,
    Option.map((day) => gte(conversationSession.lastAt, day)),
    Option.toArray,
  ),
  ...pipe(
    to,
    Option.map((day) => lte(conversationSession.firstAt, `${day}\uFFFF`)),
    Option.toArray,
  ),
];

export const sessionsIn = ({
  kind,
  limit,
  from,
  to,
}: SessionRange): Effect.Effect<readonly ConversationSession[], StorageFailed, Database> =>
  query((db) =>
    db
      .select()
      .from(conversationSession)
      .where(and(eq(conversationSession.kind, kind), ...rangeConditions({ from, to })))
      .orderBy(desc(conversationSession.lastAt))
      .limit(limit),
  );

export const chunksFrom = ({
  cursor,
  limit,
  ...key
}: ChunkPage): Effect.Effect<readonly ConversationChunk[], StorageFailed, Database> =>
  query((db) =>
    db
      .select()
      .from(conversationChunk)
      .where(and(sameFile(key), gte(conversationChunk.start, cursor)))
      .orderBy(asc(conversationChunk.start))
      .limit(limit),
  );
