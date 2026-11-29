# @masseater.dev/exposure-protocol

This workspace holds the types that the Workers use to exchange records of found exposures, notices to Claude and scheduled requests. The package.json files that depend on it name them.

It also holds the Worker tag through which a stack declares one of its R2 buckets public. exposure-check reports every R2 custom domain that Access does not cover, except on a bucket that a Worker binding it carries `publicBucketTag` for. Put the tag on a Worker in the same stack as the bucket.
