import { Array as Arr, Number as Num, Schema, String as Str, pipe } from "effect";

/** @hime5 portal.watashi.session.file-summary */
const FileSummary = Schema.Struct({
  file: Schema.String,
  bytes: Schema.Finite,
  chunks: Schema.Int,
  redactions: Schema.Finite,
});

/** @hime5 portal.watashi.session.session */
const Session = Schema.Struct({
  kind: Schema.String,
  sessionId: Schema.String,
  cwd: Schema.String,
  source: Schema.String,
  remoteSession: Schema.String,
  firstAt: Schema.String,
  lastAt: Schema.String,
  files: Schema.Array(FileSummary),
});

/** @hime5 portal.watashi.session.sessions */
export const Sessions = Schema.Struct({ sessions: Schema.Array(Session) });

export type SessionValue = typeof Session.Type;

/** @hime5 portal.session.kib */
const KIB = 1024;

/** @hime5 portal.session.min-kb */
const MIN_KB = 1;

export const sizeOf = (session: SessionValue): string => {
  const bytes = pipe(
    session.files,
    Arr.map((file) => file.bytes),
    Num.sumAll,
  );
  return `${String(Math.max(MIN_KB, Math.round(bytes / KIB)))} KB`;
};

/** @hime5 portal.session.recent-session-limit */
export const RECENT_SESSION_LIMIT = 100;

export const placeOf = (session: SessionValue): string =>
  pipe(session.cwd, Str.split("/"), Arr.lastNonEmpty);
