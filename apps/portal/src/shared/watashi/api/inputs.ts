import { Option, Record as Rec, String as Str, pipe } from "effect";

const RECORD_LIMIT = 200;

const MEMO_LIMIT = 100;

const wanted = (keyword: string | undefined): Option.Option<string> =>
  Option.filter(Option.fromUndefinedOr(keyword), Str.isNonEmpty);

export const recordsInput = (
  search: Readonly<{ keyword?: string | undefined }>,
): Readonly<Record<string, unknown>> => ({
  ...Rec.getSomes({ query: wanted(search.keyword) }),
  limit: RECORD_LIMIT,
});

export const memosInput = (
  search: Readonly<{ project?: string | undefined; keyword?: string | undefined }>,
): Readonly<Record<string, unknown>> => ({
  ...pipe(
    { project: Option.fromUndefinedOr(search.project), query: wanted(search.keyword) },
    Rec.getSomes,
  ),
  limit: MEMO_LIMIT,
});
