import { Option } from "effect";
import { describe, expect, it } from "vite-plus/test";

import { problemOf } from "./preview-images.ts";

describe("problemOf", () => {
  it("passes an image that loads", () => {
    expect(problemOf({ status: 200, contentType: "image/png" })).toStrictEqual(Option.none());
  });

  it("names an image that is missing", () => {
    expect(problemOf({ status: 404, contentType: "text/html" })).toStrictEqual(
      Option.some("answered 404 text/html"),
    );
  });

  it("names a page that answers in the place of the image", () => {
    expect(problemOf({ status: 200, contentType: "text/html" })).toStrictEqual(
      Option.some("answered 200 text/html"),
    );
  });
});
