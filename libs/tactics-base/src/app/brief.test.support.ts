import { Function as Fn } from "effect";

import type { Brief } from "./brief.ts";

const KINDS = ["site", "package", "app", "mcp", "plugin", "skill", "template"] as const;
const UNITS = 23;

export const briefOf = (hour: number): Brief => ({
  lead: { name: "lead", description: "the owner of the base" },
  units: Array.from({ length: UNITS }, (_unused, index) => ({
    name: `unit ${index}`,
    kind: KINDS[index % KINDS.length] ?? "site",
    description: `the project number ${index}`,
    href: `/projects#${index}`,
  })),
  facilities: [
    { kind: "hangar", name: "Projects", description: "things made", href: "/projects" },
    { kind: "comms", name: "Slog", description: "writing", href: "/slog" },
    { kind: "radar", name: "Sloppedia", description: "an encyclopedia", href: "/sloppedia" },
    { kind: "paint", name: "Nikogori", description: "pictures", href: "/nikogori" },
    { kind: "stage", name: "AI Produced", description: "songs", href: "/ai-produced" },
    { kind: "site", name: "Blogs", description: "essays", href: "/blogs" },
  ],
  clock: { hour, now: () => hour },
  motion: "full",
  navigate: Fn.constVoid,
  report: Fn.constVoid,
});
