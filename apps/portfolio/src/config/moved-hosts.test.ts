import { expect, test } from "vite-plus/test";

import { movedHostRules, movedHosts } from "./moved-hosts.ts";

/** @hime5 portfolio.moved-hosts.test.hosts */
const hosts = movedHosts("example.test");

test("every external section's old subdomain maps to its path on the zone", () => {
  expect(hosts).toContainEqual({
    id: "MovedHost-sloppedia",
    host: "sloppedia.example.test",
    target: "https://masseater.dev/sloppedia",
  });
});

test("a site that is not a section but moved under a path maps to its path on the zone", () => {
  expect(hosts).toContainEqual({
    id: "MovedHost-holons",
    host: "holons.example.test",
    target: "https://masseater.dev/holons",
  });
  expect(hosts).toContainEqual({
    id: "MovedHost-sashi",
    host: "sashi.example.test",
    target: "https://masseater.dev/sashi",
  });
});

test("the redirect keeps the path and the query string and is permanent", () => {
  expect(movedHostRules(hosts)).toContainEqual({
    description: "Redirect sloppedia.example.test to https://masseater.dev/sloppedia",
    expression: 'http.host eq "sloppedia.example.test"',
    action: "redirect",
    actionParameters: {
      fromValue: {
        statusCode: 301,
        preserveQueryString: true,
        targetUrl: {
          expression: 'concat("https://masseater.dev/sloppedia", http.request.uri.path)',
        },
      },
    },
  });
});
