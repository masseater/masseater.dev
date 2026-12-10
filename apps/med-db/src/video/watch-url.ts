import { Option, pipe, String as Str } from "effect";

/** @hime5 med-db.watch-url.unknown-url */
const UNKNOWN_URL = "urn:med-db:unknown";

/** @hime5 med-db.watch-url.niconico-id */
const NICONICO_ID = /^(?:sm|nm|so)\d+$/u;

/** @hime5 med-db.watch-url.youtube-id */
const YOUTUBE_ID = /^[\w-]{11}$/u;

/** @hime5 med-db.watch-url.seconds-per-minute */
const SECONDS_PER_MINUTE = 60;

/** @hime5 med-db.watch-url.time-digits */
const TIME_DIGITS = 2;

/** @hime5 med-db.watch-url.watchable */
export type Watchable = Readonly<{ videoId: string | null; url: string }>;

/** @hime5 med-db.watch-url.watch-target */
export type WatchTarget = Readonly<{ target: Watchable; start: Option.Option<number> }>;

/** @hime5 med-db.watch-url.part-start-link */
export type PartStartLink = Readonly<{ label: string; href: Option.Option<string> }>;

/** @hime5 med-db.watch-url.video-source */
type VideoSource = Readonly<{ site: "niconico" | "youtube"; id: string }>;

const startSuffix = (separator: string, start: Option.Option<number>): string =>
  Option.match(start, {
    onNone: () => "",
    onSome: (seconds) => `${separator}${Math.floor(seconds).toString()}`,
  });

const niconicoUrl = ({ target, start }: WatchTarget): Option.Option<string> =>
  Option.fromNullOr(target.videoId).pipe(
    Option.filter((id) => NICONICO_ID.test(id)),
    Option.map((id) => `https://www.nicovideo.jp/watch/${id}${startSuffix("?from=", start)}`),
  );

const youtubeUrl = ({ target, start }: WatchTarget): Option.Option<string> =>
  Option.fromNullOr(target.videoId).pipe(
    Option.filter((id) => YOUTUBE_ID.test(id) && pipe(target.url, Str.includes("youtu"))),
    Option.map((id) => `https://www.youtube.com/watch?v=${id}${startSuffix("&t=", start)}`),
  );

const registeredUrl = ({ target }: WatchTarget): Option.Option<string> =>
  Option.some(target.url).pipe(Option.filter((url) => url !== UNKNOWN_URL));

export const watchUrl = (watch: WatchTarget): Option.Option<string> =>
  niconicoUrl(watch).pipe(
    Option.orElse(() => youtubeUrl(watch)),
    Option.orElse(() => registeredUrl(watch)),
  );

const videoSource = (target: Watchable): Option.Option<VideoSource> =>
  Option.fromNullOr(target.videoId).pipe(
    Option.filter((id) => NICONICO_ID.test(id)),
    Option.map((id): VideoSource => ({ site: "niconico", id })),
    Option.orElse(() =>
      Option.fromNullOr(target.videoId).pipe(
        Option.filter((id) => YOUTUBE_ID.test(id) && pipe(target.url, Str.includes("youtu"))),
        Option.map((id): VideoSource => ({ site: "youtube", id })),
      ),
    ),
  );

/** @hime5 med-db.watch-url.embed-base */
const EMBED_BASE: Readonly<Record<VideoSource["site"], string>> = {
  niconico: "https://embed.nicovideo.jp/watch/",
  youtube: "https://www.youtube-nocookie.com/embed/",
};

export const embedUrl = (target: Watchable): Option.Option<string> =>
  videoSource(target).pipe(Option.map((source) => `${EMBED_BASE[source.site]}${source.id}`));

export const formatTime = (seconds: number): string => {
  const minutes = Math.floor(seconds / SECONDS_PER_MINUTE);
  const rest = Math.floor(seconds % SECONDS_PER_MINUTE);
  return `${minutes.toString()}:${pipe(rest.toString(), Str.padStart(TIME_DIGITS, "0"))}`;
};

export const partStart = ({
  source,
  startSec,
}: Readonly<{ source: Watchable; startSec: number | null }>): Option.Option<PartStartLink> =>
  Option.fromNullOr(startSec).pipe(
    Option.map((start) => ({
      label: formatTime(start),
      href: watchUrl({ target: source, start: Option.some(start) }),
    })),
  );
