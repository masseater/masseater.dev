import type { Effect as SongEffect } from "@r_masseater/fumx";

export type EffectOf<Kind extends SongEffect["kind"]> = Extract<SongEffect, { kind: Kind }>;
