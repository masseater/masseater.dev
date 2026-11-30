import { Option } from "effect";
import { expect, test } from "vite-plus/test";

import { pageHtml } from "./page-html.ts";

const META = { path: "/", title: "メドDB", description: "説明", image: Option.none<string>() };

test("the published page loads the Web Analytics beacon with its integrity hash, so an altered script is refused", () => {
  const html = pageHtml({ beaconToken: "token", indexable: true })(META);
  expect(html).toMatch(
    /<script defer src="https:\/\/static\.cloudflareinsights\.com\/beacon\.min\.js\/[^"]+" integrity="sha512-[^"]+" crossorigin="anonymous" data-cf-beacon="\{&quot;token&quot;:&quot;token&quot;\}"><\/script>/u,
  );
});
