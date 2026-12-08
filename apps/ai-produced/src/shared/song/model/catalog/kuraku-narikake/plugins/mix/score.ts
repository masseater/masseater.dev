import { scoreOf } from "@masseater.dev/fumx-studio/studio";

import automation from "#/shared/song/model/catalog/kuraku-narikake/plugins/mix/score/automation.json";
import cues from "#/shared/song/model/catalog/kuraku-narikake/plugins/mix/score/cues.json";
import sections from "#/shared/song/model/catalog/kuraku-narikake/plugins/mix/score/sections.json";
import tracks from "#/shared/song/model/catalog/kuraku-narikake/plugins/mix/score/tracks.json";

import { AutomationSchema, CuesSchema, MixSchema, SectionsSchema } from "./score-schema.ts";

export const CUES = scoreOf(CuesSchema)("cues", cues);

export const AUTOMATION = scoreOf(AutomationSchema)("automation", automation);

export const SECTIONS = scoreOf(SectionsSchema)("sections", sections);

export const MIX = scoreOf(MixSchema)("tracks", tracks);
