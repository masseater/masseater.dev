import { Option, String as Str, pipe } from "effect";

const PUBLIC_BUCKET = "public-r2:";

export const publicBucketTag = (bucketName: string): string => `${PUBLIC_BUCKET}${bucketName}`;

export const publicBucketOf = (tag: string): Option.Option<string> =>
  pipe(
    Option.liftPredicate(tag, Str.startsWith(PUBLIC_BUCKET)),
    Option.map(Str.slice(PUBLIC_BUCKET.length)),
  );
