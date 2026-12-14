import { defineMessages } from "@masseater.dev/plover";

/**
 * @hime5 daw-view.messages.messages
 * @internal
 */
export const messages = defineMessages({
  locales: ["ja", "en"],
  defaultLocale: "ja",
  messages: {
    mute: { ja: "M", en: "M" },
    solo: { ja: "S", en: "S" },
    muteTrack: { ja: "{$track} をミュート", en: "Mute {$track}" },
    soloTrack: { ja: "{$track} をソロ", en: "Solo {$track}" },
    play: { ja: "再生", en: "Play" },
    pause: { ja: "一時停止", en: "Pause" },
    position: { ja: "小節.拍.16分", en: "Bar.beat.sixteenth" },
    loading: { ja: "読み込み", en: "Loading" },
    wave: { ja: "波形", en: "Waveform" },
    bar: { ja: "bar", en: "bar" },
    tracks: { ja: "tracks", en: "tracks" },
    pianoRoll: { ja: "piano roll", en: "piano roll" },
    follow: { ja: "follow", en: "follow" },
    followPlayhead: { ja: "再生位置を追う", en: "Follow the playhead" },
    zoomOut: { ja: "−", en: "−" },
    zoomIn: { ja: "+", en: "+" },
    narrowTracks: { ja: "トラックを横に縮める", en: "Narrow the tracks" },
    widenTracks: { ja: "トラックを横に広げる", en: "Widen the tracks" },
    trackTimeline: { ja: "トラックのタイムライン", en: "Track timeline" },
    trackList: { ja: "トラック", en: "Tracks" },
    rollTimeline: { ja: "ピアノロールのタイムライン", en: "Piano roll timeline" },
    narrowRoll: { ja: "ピアノロールを横に縮める", en: "Narrow the piano roll" },
    widenRoll: { ja: "ピアノロールを横に広げる", en: "Widen the piano roll" },
    roll: { ja: "ピアノロール", en: "Piano roll" },
    failed: { ja: "error: {$reason}", en: "error: {$reason}" },
  },
});
