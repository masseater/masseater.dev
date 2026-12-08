/** @hime5 utsushimi.upstream.upstream */
export const UPSTREAM = {
  repository: "rotejin/Keshin2D",
  commit: "028bd9a61c1f65f2b73f2a41460ba01eb9221dee",
  rawOrigin: "https://raw.githubusercontent.com",
} as const;

/** @hime5 utsushimi.upstream.face-landmarker-url */
export const FACE_LANDMARKER_URL =
  "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task";

/** @hime5 bundled-model */
export const MODEL_NAMES = ["kurage02", "chiwa"] as const;

/** @hime5 utsushimi.upstream.script-files */
export const SCRIPT_FILES = [
  "index.html",
  "js/avatar.js",
  "js/keyshape.js",
  "js/lipsync.js",
  "models/index.json",
] as const;

/** @hime5 utsushimi.upstream.license-files */
export const LICENSE_FILES = [
  "LICENSE",
  "LICENSES/Apache-2.0.txt",
  "THIRD_PARTY_NOTICES.md",
] as const;

/** @hime5 utsushimi.upstream.fetch-concurrency */
export const FETCH_CONCURRENCY = 8;

export const rawUrl = (path: string): string =>
  `${UPSTREAM.rawOrigin}/${UPSTREAM.repository}/${UPSTREAM.commit}/${path}`;
