/** @hime5 monkey-test.guard-script.guard-script */
export const guardScript = `
window.alert = () => undefined;
window.confirm = () => false;
window.prompt = () => null;
window.open = () => null;
document.addEventListener("click", (event) => {
  const anchor = event.target instanceof Element ? event.target.closest("a") : null;
  if (anchor) anchor.target = "_self";
}, true);
`;

/** @hime5 monkey-test.guard-script.report-blocked */
export const REPORT_BLOCKED = "reportBlockedToMonkeyTest";

/** @hime5 monkey-test.guard-script.blocked-script */
export const blockedScript = `
document.addEventListener("securitypolicyviolation", ({ disposition, effectiveDirective, blockedURI }) => {
  if (disposition === "enforce") window.${REPORT_BLOCKED}(effectiveDirective + " " + blockedURI);
});
`;

/** @hime5 monkey-test.guard-script.links-script */
export const linksScript =
  "Array.from(document.querySelectorAll('a[href]'), (anchor) => anchor.href)";

/** @hime5 monkey-test.guard-script.preview-images-script */
export const previewImagesScript = `
Array.from(new Set([
  ...Array.from(document.querySelectorAll('meta[property="og:image"]'), (meta) => meta.content),
  ...Array.from(document.querySelectorAll('script[type="application/ld+json"]'), (script) => JSON.parse(script.textContent).image),
].flat().filter((image) => typeof image === "string")))
`;
