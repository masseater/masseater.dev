import { Option } from "effect";
import { MathUtils, Vector3 } from "three";

/** @hime5 tactics-base.moods.mood-name */
export type MoodName = "day" | "dusk" | "night";

/** @hime5 tactics-base.moods.mood */
export type Mood = Readonly<{
  ambient: Readonly<{ shade: string; level: number }>;
  sun: Readonly<{ shade: string; level: number; height: number }>;
  sky: readonly string[];
  cloud: Readonly<{ red: number; green: number; blue: number }>;
  stars: number;
  lamps: number;
  windows: string;
  disc: Option.Option<Readonly<{ height: number; shade: string }>>;
}>;

/** @hime5 tactics-base.moods.moods */
export const MOODS: Readonly<Record<MoodName, Mood>> = {
  day: {
    ambient: { shade: "#aebccc", level: 0.62 },
    sun: { shade: "#fff1d6", level: 0.52, height: 52 },
    sky: ["#cfd8dc", "#b7cbd6", "#9cbcd0", "#82abc8", "#6c99be"],
    cloud: { red: 0.78, green: 0.82, blue: 0.9 },
    stars: 0,
    lamps: 0,
    windows: "#586474",
    disc: Option.none(),
  },
  dusk: {
    ambient: { shade: "#6c8296", level: 0.62 },
    sun: { shade: "#ffbe7a", level: 0.7, height: 25 },
    sky: ["#dba066", "#b97f66", "#7f6e84", "#4a5578", "#28345a"],
    cloud: { red: 0.7, green: 0.74, blue: 0.86 },
    stars: 0,
    lamps: 0.5,
    windows: "#ffd9a0",
    disc: Option.some({ height: 5, shade: "#ffeec2" }),
  },
  night: {
    ambient: { shade: "#42557f", level: 0.52 },
    sun: { shade: "#9fb6e6", level: 0.3, height: 46 },
    sky: ["#22304a", "#18243a", "#111a2c", "#0c1322", "#080d18"],
    cloud: { red: 0.72, green: 0.76, blue: 0.9 },
    stars: 1,
    lamps: 1,
    windows: "#fff0c8",
    disc: Option.some({ height: 24, shade: "#e8eeff" }),
  },
};

/** @hime5 tactics-base.moods.hours */
const HOURS = { dawn: 5, morning: 7, evening: 16, nightfall: 19 } as const;

/** @hime5 tactics-base.moods.azimuth */
const AZIMUTH = -39;

export const moodAt = (hour: number): MoodName => {
  if (hour >= HOURS.morning && hour < HOURS.evening) {
    return "day";
  }
  if (hour >= HOURS.dawn && hour < HOURS.nightfall) {
    return "dusk";
  }
  return "night";
};

export const sunwardAt = (height: number): Vector3 => {
  const azimuth = MathUtils.degToRad(AZIMUTH);
  const rise = MathUtils.degToRad(height);
  return new Vector3(
    Math.sin(azimuth) * Math.cos(rise),
    Math.sin(rise),
    Math.cos(azimuth) * Math.cos(rise),
  );
};
