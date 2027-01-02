/** @hime5 monkey-test.guard-script.report-blocked */
export const REPORT_BLOCKED = "reportBlockedToMonkeyTest";

/** @hime5 monkey-test.guard-script.blocked-script */
export const blockedScript = `
document.addEventListener("securitypolicyviolation", ({ disposition, effectiveDirective, blockedURI }) => {
  if (disposition === "enforce") window.${REPORT_BLOCKED}(effectiveDirective + " " + blockedURI);
});
`;
