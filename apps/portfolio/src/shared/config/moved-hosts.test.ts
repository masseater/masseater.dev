import { expect, test } from "vite-plus/test";

import { movedHostRules, movedHosts } from "./moved-hosts.ts";

const hosts = movedHosts("example.test");

test("every external section's old subdomain maps to its path on the zone", () => {
  expect(hosts).toContainEqual({
    id: "MovedHost-sloppedia",
    host: "sloppedia.example.test",
    target: "https://masseater.dev/sloppedia",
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
