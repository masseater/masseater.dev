import { Array as Arr, pipe } from "effect";
import { EMBEDDED_VIDEO_SOURCES, serverPageHeaders } from "security-headers";

import { DOMAIN } from "./zone.ts";

export const ON_MED_DB = `http.host eq "med-db.${DOMAIN}"`;

export const MED_DB_EDGE_TTL_SECONDS = 60;

export const MED_DB_PAGE_HEADERS = serverPageHeaders(EMBEDDED_VIDEO_SOURCES);

export const MED_DB_PUBLISHED_PATHS = pipe(
  ["/data/", "/videos", "/songs", "/people"],
  Arr.map((prefix) => `starts_with(http.request.uri.path, "${prefix}")`),
  Arr.prepend(`http.request.uri.path in {"/" "/index.html" "/robots.txt" "/search"}`),
  Arr.join(" or "),
);

export const MED_DB_STATIC_PATHS = `(${MED_DB_PUBLISHED_PATHS}) or starts_with(http.request.uri.path, "/app/")`;
