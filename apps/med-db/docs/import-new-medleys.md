# Importing new Niconico medleys

The scheduled task `med-db-daily-import` follows this procedure. The goal is that every target medley posted in the last 7 days is in `data/videos/` exactly once, no registered data is lost, and the thread says what was added or why the run did not finish.

## Find the targets

Search with the Niconico snapshot search API, `https://snapshot.search.nicovideo.jp/api/v2/snapshot/video/contents/search` with `_context=meddb`. A target is a video whose tags match exactly (`targets=tagsExact`) one of `ニコニコメドレーシリーズ`, `ニコメド`, `ニコニコメドレー` and `ニコニコ動画メドレー`, and that was posted on or after the run time minus 7 days (JST). Read every page up to `totalCount`. Skip videos without those tags, and skip YouTube.

Take the uploader from `user_nickname` of `https://ext.nicovideo.jp/api/getthumbinfo/<contentId>`. When it cannot be read, write an empty string instead of guessing.

## Write the data

Compare each target with `data/videos/*.json` and act by case. Do not write the parts table.

| Case                        | Condition                                                                      | Action                                                                                                                                                                                                                                                                         |
| --------------------------- | ------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Registered                  | A file's `videoId` or `url` contains the `contentId`                           | Do nothing. Never rewrite a registered file, because hand-written parts would be lost.                                                                                                                                                                                         |
| Existing row without a link | No `videoId`, and a file's `title` equals the video's title (from a quotation) | Add only `url` and `videoId` to that file; do not create a new one.                                                                                                                                                                                                            |
| Unregistered                | Neither of the above                                                           | Create `videos/<id>.json` with the next free number: `title`, `kind` (`collab` when a tag has `合作`, otherwise `medley`), `videoId` (the `contentId`), `url` (`https://www.nicovideo.jp/watch/<contentId>`), `uploader`, `publishedAt` (JST posting date) and `thumbnailUrl`. |

Put the changes in one commit, open a pull request and merge it to main. The pre-push hook checks that the build passes.

## Report

When done, list the count and each `contentId` and title that was added or linked in the final message and resolve the thread. When there is nothing to add, write one line, `新着なし（API の該当 N 件はすべて登録済み）`.

When the run cannot finish, such as an unreadable source or a pull request that does not reach main, begin the final message with the source or pull request that stopped, the error text and the one step the owner needs to take, say whether anything was written, and resolve the thread.
