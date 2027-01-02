/** @hime5 monkey-test.layout-script.layout-script */
export const layoutScript = `(() => {
  const root = document.documentElement;
  const width = root.clientWidth;
  if (root.scrollWidth <= width + 1) return [];
  const label = (element) => {
    const classes = typeof element.className === "string"
      ? element.className.trim().split(/\\s+/).filter(Boolean).slice(0, 2).map((name) => "." + name).join("")
      : "";
    return element.tagName.toLowerCase() + classes;
  };
  const clipped = (element) => {
    for (let parent = element.parentElement; parent; parent = parent.parentElement) {
      const overflow = getComputedStyle(parent).overflowX;
      if (overflow === "auto" || overflow === "scroll" || overflow === "hidden" || overflow === "clip") return true;
    }
    return false;
  };
  const culprits = new Set();
  for (const element of document.body.querySelectorAll("*")) {
    const box = element.getBoundingClientRect();
    if (box.width > 0 && box.right > width + 1 && !clipped(element)) culprits.add(label(element));
  }
  return ["the page scrolls sideways (" + root.scrollWidth + "px in " + width + "px) because of " + [...culprits].slice(0, 4).join(", ")];
})()`;
