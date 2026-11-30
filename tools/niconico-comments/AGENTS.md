# niconico-comments

This workspace reads the comments of Niconico medley videos that have no part list in med-db and prints the comments that look like a tracklist.

The `comment-tracklists` task runs in the `task` workflow and only reads. It sends one request at a time with a pause between requests and never writes to med-db. Do not keep comment text in the repository.
