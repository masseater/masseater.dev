import { Option, String as Str, pipe } from "effect";

/** @hime5 portal.inputs.record-limit */
const RECORD_LIMIT = 200;

/** @hime5 portal.inputs.memo-limit */
const MEMO_LIMIT = 100;

/** @hime5 portal.inputs.records-query */
type RecordsQuery = Readonly<{ query?: string; limit: number }>;

/** @hime5 portal.inputs.memos-query */
type MemosQuery = RecordsQuery & Readonly<{ project?: string }>;

const queryOf = (keyword: string | undefined): Pick<RecordsQuery, "query"> =>
  pipe(
    Option.fromUndefinedOr(keyword),
    Option.filter(Str.isNonEmpty),
    Option.match({ onNone: () => ({}), onSome: (query) => ({ query }) }),
  );

const projectOf = (project: string | undefined): Pick<MemosQuery, "project"> =>
  Option.match(Option.fromUndefinedOr(project), {
    onNone: () => ({}),
    onSome: (named) => ({ project: named }),
  });

export const recordsInput = (search: Readonly<{ keyword?: string | undefined }>): RecordsQuery => ({
  ...queryOf(search.keyword),
  limit: RECORD_LIMIT,
});

export const memosInput = (
  search: Readonly<{ project?: string | undefined; keyword?: string | undefined }>,
): MemosQuery => ({
  ...projectOf(search.project),
  ...queryOf(search.keyword),
  limit: MEMO_LIMIT,
});
