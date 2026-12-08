import { Array as Arr, DateTime, Effect } from "effect";

import { site } from "#/shared/config/index.ts";

/** @hime5 portfolio.security-txt.valid-for */
const VALID_FOR = { days: 270 } as const;

const securityTxtLines = (expires: DateTime.Utc): readonly string[] => [
  `Contact: ${site.securityContact}`,
  `Expires: ${DateTime.formatIso(expires)}`,
  "Preferred-Languages: ja, en",
  `Canonical: ${site.url}${site.securityTxtPath}`,
  "",
];

const securityTxtOn = (now: DateTime.Utc): Response => {
  const lines = now.pipe(DateTime.add(VALID_FOR), securityTxtLines);
  return new Response(Arr.join(lines, "\n"), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
};

/** @hime5 portfolio.security-txt.security-txt */
export const securityTxt: Effect.Effect<Response> = DateTime.now.pipe(Effect.map(securityTxtOn));
