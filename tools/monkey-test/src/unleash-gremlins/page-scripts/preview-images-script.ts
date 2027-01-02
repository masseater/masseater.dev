/** @hime5 monkey-test.guard-script.preview-images-script */
export const previewImagesScript = `
Array.from(new Set([
  ...Array.from(document.querySelectorAll('meta[property="og:image"]'), (meta) => meta.content),
  ...Array.from(document.querySelectorAll('script[type="application/ld+json"]'), (script) => JSON.parse(script.textContent).image),
].flat().filter((image) => typeof image === "string")))
`;
