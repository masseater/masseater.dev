import { describe, expect, it } from "@effect/vitest";
import { defaultTheme, themeVariables } from "@masseater.dev/plover/theme";
import { Effect, pipe, Array as Arr, Record as Rec, Option } from "effect";
import type { Scope } from "effect";
import { page } from "vite-plus/test/browser";

import type {
  Song,
  Samples,
  RenderSession,
  Rendered,
  Take,
  NoteEvent,
  Automation,
  LiveMix,
} from "./index.ts";
import { mountSong } from "./index.ts";

import kit from "@masseater.dev/plover/kit.css?inline";

/** @hime5 daw-view.mount.test.timing */
const TIMING = { tempo: 120, swing: 0.5, bars: 8, tail: 0.5 } as const;

/** @hime5 daw-view.mount.test.none */
const NONE = 0;

/** @hime5 daw-view.mount.test.drop */
const DROP = 4;

/** @hime5 daw-view.mount.test.count */
const COUNT = { beats: 32, steps: 128, bars: 8 } as const;

/** @hime5 daw-view.mount.test.sample-rate */
const SAMPLE_RATE = 44_100;

/** @hime5 daw-view.mount.test.song */
const SONG = {
  ...TIMING,
  title: "test tone",
  facts: ["fixture", "120 BPM", "C minor"],
  sections: [
    { name: "intro", from: NONE, to: DROP },
    { name: "drop", from: DROP, to: COUNT.bars },
  ],
  marks: [
    { bar: NONE, label: "start" },
    { bar: DROP, label: "drop" },
  ],
  tracks: [
    { name: "DRUMS", hue: 52, tone: "full" },
    { name: "BASS", hue: 262, tone: "full" },
    { name: "LEAD", hue: 188, tone: "full" },
    { name: "VOICE SEND", hue: 352, tone: "faint" },
  ],
  credits: [
    { what: "click", source: "made for this test", license: "CC0", href: "https://example.com/" },
  ],
  sampleRate: SAMPLE_RATE,
} as const satisfies Partial<Song>;

/** @hime5 daw-view.mount.test.fixture */
interface Fixture {
  readonly song: Song;
  readonly heard: () => Samples;
}

/** @hime5 daw-view.mount.test.half */
const HALF = 0.5;

/** @hime5 daw-view.mount.test.one */
const ONE = 1;

/** @hime5 daw-view.mount.test.placed */
const placed = { offset: NONE, reversed: false } as const;

/** @hime5 daw-view.mount.test.beat */
const BEAT = 0.5;

/** @hime5 daw-view.mount.test.kick */
const KICK = { duration: 0.2, gain: 1 } as const;

const kick = (beat: number): NoteEvent => ({
  ...placed,
  kind: "hit",
  track: "DRUMS",
  sample: "click",
  start: beat * BEAT,
  ...KICK,
});

/** @hime5 daw-view.mount.test.hat */
const HAT = { delay: 0.25, duration: 0.08, gain: 0.5 } as const;

const hat = (beat: number): NoteEvent => ({
  ...placed,
  kind: "hit",
  track: "DRUMS",
  sample: "hat",
  start: beat * BEAT + HAT.delay,
  duration: HAT.duration,
  gain: HAT.gain,
});

/** @hime5 daw-view.mount.test.drums */
const drums = pipe(
  Arr.range(NONE, COUNT.beats - ONE),
  Arr.flatMap((beat) => [kick(beat), hat(beat)]),
);

/** @hime5 daw-view.mount.test.bass */
const BASS = { pitch: 36, rise: 2, turn: 4, duration: 1.5, gain: 0.8, fall: -5, land: 1 } as const;

/** @hime5 daw-view.mount.test.roots */
const roots = Arr.makeBy(COUNT.bars, (bar) => BASS.pitch + (bar % BASS.turn) * BASS.rise);

/** @hime5 daw-view.mount.test.early */
const early: Take = { events: drums, automation: [], roots };

/** @hime5 daw-view.mount.test.bar */
const BAR = 2;

/** @hime5 daw-view.mount.test.tone */
const TONE = {
  tuning: 440,
  reference: 69,
  octave: 12,
  decay: 0.08,
  fixed: 180,
  level: 0.4,
} as const;

/** @hime5 daw-view.mount.test.two */
const TWO = 2;

const frequencyOf = (event: NoteEvent): number => {
  if (event.kind === "note") {
    return TONE.tuning * TWO ** ((event.pitch - TONE.reference) / TONE.octave);
  }
  return TONE.fixed;
};

/** @hime5 daw-view.mount.test.turn */
const TURN = Math.PI * TWO;

const toneOf = (event: NoteEvent): Float32Array => {
  const frequency = frequencyOf(event);
  return Float32Array.from(
    { length: Math.round(event.duration * SAMPLE_RATE) },
    (_unused, frame) => {
      const seconds = frame / SAMPLE_RATE;
      return Math.sin(TURN * frequency * seconds) * Math.exp(-seconds / TONE.decay) * TONE.level;
    },
  );
};

const soundOf =
  (samples: Samples) =>
  (event: NoteEvent): Float32Array =>
    pipe(
      Rec.get(samples, event.sample),
      Option.getOrElse(() => toneOf(event)),
    );

const mixedFixture =
  (samples: Samples) =>
  (events: readonly NoteEvent[]): Float32Array<ArrayBuffer> => {
    const seconds = TIMING.bars * BAR + TIMING.tail;
    const mix = new Float32Array(Math.round(seconds * SAMPLE_RATE));
    const sound = soundOf(samples);
    for (const event of events) {
      const first = Math.round(event.start * SAMPLE_RATE);
      for (const [frame, value] of sound(event).entries()) {
        mix[first + frame] = (mix[first + frame] ?? NONE) + value * event.gain;
      }
    }
    return mix;
  };

const slide = (bar: number): Extract<NoteEvent, { kind: "note" }>["glide"] => {
  if (bar % TWO === ONE) {
    return [
      { at: NONE, semitones: NONE },
      { at: BASS.land, semitones: BASS.fall },
    ];
  }
  return [];
};

const bass = (bar: number): NoteEvent => ({
  ...placed,
  kind: "note",
  track: "BASS",
  sample: "sub",
  start: bar * BAR,
  duration: BASS.duration,
  gain: BASS.gain,
  pitch: BASS.pitch + (bar % BASS.turn) * BASS.rise,
  glide: slide(bar),
});

/** @hime5 daw-view.mount.test.step */
const STEP = 0.125;

/** @hime5 daw-view.mount.test.lead */
const LEAD = { pitch: 60, rise: 3, turn: 4, duration: 0.1, gain: 0.6 } as const;

const lead = (step: number): NoteEvent => ({
  ...placed,
  kind: "note",
  track: "LEAD",
  sample: "pluck",
  start: DROP * BAR + step * STEP,
  duration: LEAD.duration,
  gain: LEAD.gain,
  pitch: LEAD.pitch + (step % LEAD.turn) * LEAD.rise,
  glide: [],
});

/** @hime5 daw-view.mount.test.voice */
const VOICE = { bar: 6, duration: 2, gain: 0.7, offset: 0.5 } as const;

/** @hime5 daw-view.mount.test.voice-note */
const voice: NoteEvent = {
  kind: "hit",
  track: "VOICE SEND",
  sample: "ah",
  start: VOICE.bar * BAR,
  duration: VOICE.duration,
  gain: VOICE.gain,
  offset: VOICE.offset,
  reversed: true,
};

/** @hime5 daw-view.mount.test.filter */
const FILTER = { low: 150, high: 20_000 } as const;

/** @hime5 daw-view.mount.test.filter-automation */
const filter: Automation = {
  name: "FILTER",
  values: Arr.makeBy(
    COUNT.steps + ONE,
    (index) => FILTER.low * (FILTER.high / FILTER.low) ** (index / COUNT.steps),
  ),
  low: FILTER.low,
  high: FILTER.high,
  scale: "log",
  unit: "Hz",
  shade: true,
};

/** @hime5 daw-view.mount.test.whole */
const whole: Take = {
  events: [
    ...drums,
    ...Arr.makeBy(COUNT.bars, bass),
    ...Arr.makeBy((COUNT.bars - DROP) * (BAR / STEP), lead),
    voice,
  ],
  automation: [filter],
  roots,
};

/** @hime5 daw-view.mount.test.mixed */
const MIXED = ["DRUMS", "BASS", "LEAD"] as const;

/** @hime5 daw-view.mount.test.worklets */
const worklets = import.meta.glob<string>("./fixture-worklet.test.worklet.ts", {
  query: "?worker&url",
  import: "default",
  eager: true,
});

/** @hime5 daw-view.mount.test.worklet */
const worklet = pipe(Rec.values(worklets), Arr.join(""));

const liveOf = (samples: Samples): LiveMix => {
  const stems = pipe(
    MIXED,
    Arr.map((track) =>
      mixedFixture(samples)(
        pipe(
          whole.events,
          Arr.filter((event) => event.track === track),
        ),
      ),
    ),
  );
  return {
    tracks: MIXED,
    worklet,
    init: { stems },
    transfer: pipe(
      stems,
      Arr.map((stem) => stem.buffer),
    ),
  };
};

const fixtureWith =
  (live: boolean) =>
  (samples: Readonly<Record<string, string>>): Fixture => {
    let heard: Samples = {};
    const render = (session: RenderSession): Promise<Rendered> => {
      heard = session.samples;
      session.report({ share: HALF, label: "drums", take: early });
      const mix = mixedFixture(session.samples)(whole.events);
      const rendered: Rendered = { left: mix, right: mix, take: whole };
      if (live) {
        return Promise.resolve({ ...rendered, live: liveOf(session.samples) });
      }
      return Promise.resolve(rendered);
    };
    return { song: { ...SONG, samples, render }, heard: () => heard };
  };

const fixtureOf = fixtureWith(false);

const mixedFixtureOf = fixtureWith(true);

/** @hime5 daw-view.mount.test.mounted */
interface Mounted {
  readonly style: HTMLStyleElement;
  readonly root: HTMLElement;
  readonly dispose: () => void;
}

const attach = (song: Song): Effect.Effect<Mounted> =>
  Effect.sync(() => {
    const style = document.createElement("style");
    style.textContent = `${themeVariables(defaultTheme)}\n${kit}`;
    document.head.append(style);
    const root = document.createElement("main");
    document.body.append(root);
    const dispose = mountSong(root)(song);
    return { style, root, dispose };
  });

const mount = (song: Song): Effect.Effect<Mounted, never, Scope.Scope> =>
  Effect.acquireRelease(attach(song), ({ style, root, dispose }) =>
    Effect.sync(() => {
      dispose();
      root.remove();
      style.remove();
    }),
  );

/** @hime5 daw-view.mount.test.pending-fixture */
interface PendingFixture {
  readonly song: Song;
  readonly rendering: () => boolean;
  readonly aborted: () => boolean;
}

const pendingFixtureOf = (): PendingFixture => {
  const asked = { signal: Option.none<AbortSignal>() };
  const render = (session: RenderSession): Promise<Rendered> => {
    asked.signal = Option.some(session.signal);
    return Effect.runPromise(Effect.never);
  };
  return {
    song: { ...SONG, samples: {}, render },
    rendering: () => Option.isSome(asked.signal),
    aborted: () => Option.exists(asked.signal, (signal) => signal.aborted),
  };
};

/** @hime5 daw-view.mount.test.click */
const CLICK = new URL("./click.wav", import.meta.url).href;

/** @hime5 daw-view.mount.test.click-frames */
const CLICK_FRAMES = 2205;

/** @hime5 daw-view.mount.test.main */
const main = page.getByRole("main");

/** @hime5 daw-view.mount.test.play */
const play = page.getByRole("button", { name: "再生", exact: true });

/** @hime5 daw-view.mount.test.pause */
const pause = page.getByRole("button", { name: "一時停止" });

/** @hime5 daw-view.mount.test.total */
const total = page.getByText("0:16", { exact: true });

/** @hime5 daw-view.mount.test.ready */
const ready = Effect.promise(() => expect.element(total).toBeVisible());

describe("a mounted song", () => {
  it.live("draws the session once the song is rendered", () =>
    Effect.gen(function* test() {
      const fixture = fixtureOf({ click: CLICK });
      yield* mount(fixture.song);
      yield* ready;

      expect(fixture.heard()["click"]).toHaveLength(CLICK_FRAMES);

      yield* Effect.promise(() => expect.element(page.getByText("start")).toBeVisible());
      yield* Effect.promise(() => expect(main).toMatchScreenshot("ready"));
    }),
  );

  it.live("shows one track in the piano roll when its chip is chosen", () =>
    Effect.gen(function* test() {
      yield* mount(fixtureOf({}).song);
      yield* ready;
      const chip = page.getByRole("button", { name: "BASS" }).last();
      yield* Effect.promise(() => chip.click());
      yield* Effect.promise(() => expect.element(chip).toHaveAttribute("aria-pressed", "true"));
      yield* Effect.promise(() => expect.element(page.getByText("sub ×8")).toBeVisible());
      yield* Effect.promise(() => expect(main).toMatchScreenshot("one-track"));
    }),
  );
});

describe("the transport of a mounted song", () => {
  it.live("zooms the tracks and moves to the clicked time", () =>
    Effect.gen(function* test() {
      yield* mount(fixtureOf({}).song);
      yield* ready;
      const widen = page.getByRole("button", { name: "トラックを横に広げる" });
      yield* Effect.promise(() => widen.click());
      yield* Effect.promise(() => expect.element(widen).toBeDisabled());
      yield* Effect.promise(() => main.getByRole("img", { name: "波形" }).click());
      yield* Effect.promise(() => expect.element(page.getByText("0:08")).toBeVisible());
      yield* Effect.promise(() => expect.element(page.getByText("drop")).toBeVisible());
      yield* Effect.promise(() => expect(main).toMatchScreenshot("zoomed-and-moved"));
    }),
  );

  it.live("plays and pauses", () =>
    Effect.gen(function* test() {
      yield* mount(fixtureOf({}).song);
      yield* ready;
      yield* Effect.promise(() => play.click());
      yield* Effect.promise(() => expect.element(pause).toBeVisible());
      yield* Effect.promise(() => expect.element(page.getByText("0:01")).toBeVisible());
      yield* Effect.promise(() => pause.click());
      yield* Effect.promise(() => expect.element(play).toBeVisible());
    }),
  );

  it.live("says why a song could not be rendered", () =>
    Effect.gen(function* test() {
      yield* mount(fixtureOf({ click: `${CLICK}.missing` }).song);
      yield* Effect.promise(() =>
        expect.element(page.getByText("error: ", { exact: false })).toBeVisible(),
      );
    }),
  );
});

/** @hime5 daw-view.mount.test.narrow */
const NARROW = { width: 520, height: 1400 } as const;

/** @hime5 daw-view.mount.test.wide */
const WIDE = { width: 1180, height: 1400 } as const;

/** @hime5 daw-view.mount.test.frames */
const FRAMES = "200 millis";

/** @hime5 daw-view.mount.test.widened-timeline */
const widenedTimeline = Effect.gen(function* widenedTimeline() {
  yield* Effect.promise(() => page.viewport(NARROW.width, NARROW.height));
  yield* mount(fixtureOf({}).song);
  yield* ready;
  const widen = page.getByRole("button", { name: "トラックを横に広げる" });
  yield* Effect.promise(() => widen.click());
  yield* Effect.promise(() => widen.click());
  return page.getByRole("group", { name: "トラックのタイムライン" }).element();
});

describe("the tracks of a mounted song", () => {
  it.live("stay where the reader scrolled them while paused, with their names in view", () =>
    Effect.gen(function* test() {
      const timeline = yield* widenedTimeline;
      const end = timeline.scrollWidth - timeline.clientWidth;
      timeline.scrollLeft = end;
      yield* Effect.sleep(FRAMES);
      const name = page.getByRole("button", { name: "DRUMS" }).first().element();

      expect(end + name.getBoundingClientRect().width).toBeGreaterThan(timeline.clientWidth);
      expect(timeline.scrollLeft).toBe(end);
      expect(Math.round(name.getBoundingClientRect().left)).toBe(
        Math.round(timeline.getBoundingClientRect().left),
      );

      yield* Effect.promise(() => page.viewport(WIDE.width, WIDE.height));
    }),
  );
});

/** @hime5 daw-view.mount.test.solo */
const solo = page.getByRole("button", { name: "BASS をソロ" });

/** @hime5 daw-view.mount.test.mute */
const mute = page.getByRole("button", { name: "DRUMS をミュート" });

/** @hime5 daw-view.mount.test.mixed-song */
const mixed = Effect.gen(function* mixed() {
  yield* mount(mixedFixtureOf({}).song);
  yield* ready;
  yield* Effect.promise(() => solo.click());
  yield* Effect.promise(() => mute.click());
});

describe("the mixer of a mounted song", () => {
  it.live("mutes and solos the tracks its mixer carries", () =>
    Effect.gen(function* test() {
      yield* mixed;
      yield* Effect.promise(() => expect.element(solo).toHaveAttribute("aria-pressed", "true"));
      yield* Effect.promise(() => expect.element(mute).toHaveAttribute("aria-pressed", "true"));
      const unmixed = page.getByRole("button", { name: "VOICE SEND をソロ" });
      yield* Effect.promise(() => expect.element(unmixed).not.toBeInTheDocument());
      yield* Effect.promise(() => expect(main).toMatchScreenshot("mixed"));
    }),
  );

  it.live("plays and pauses through the song's own mixer", () =>
    Effect.gen(function* test() {
      yield* mixed;
      yield* Effect.promise(() => play.click());
      yield* Effect.promise(() => expect.element(page.getByText("0:01")).toBeVisible());
      yield* Effect.promise(() => pause.click());
      yield* Effect.promise(() => expect.element(play).toBeVisible());
    }),
  );
});

describe("an unmounted song", () => {
  it.live("stops rendering and empties its root", () =>
    Effect.gen(function* test() {
      const fixture = pendingFixtureOf();
      const { root, dispose } = yield* mount(fixture.song);
      yield* Effect.promise(() => expect.poll(fixture.rendering).toBe(true));
      dispose();

      expect(root.firstChild).toBeNull();

      yield* Effect.promise(() => expect.poll(fixture.aborted).toBe(true));
    }),
  );
});
