export const navigationScript = `(() => {
  const side = document.querySelector(".side");
  if (!side) return [];
  const box = side.getBoundingClientRect();
  const problems = [];
  if (side.scrollWidth > side.clientWidth + 1) problems.push("the navigation scrolls sideways");
  if (box.bottom > window.innerHeight + 1) problems.push("the navigation is taller than the window, so its end cannot be reached");
  return problems;
})()`;

export const dialogScript = `(() => {
  const dialog = document.querySelector("dialog[open]");
  if (!dialog) return ["the search dialog did not open"];
  const box = dialog.getBoundingClientRect();
  const problems = [];
  if (box.left < -1 || box.right > window.innerWidth + 1) problems.push("the search dialog is wider than the window");
  if (box.bottom > window.innerHeight + 1) problems.push("the search dialog is taller than the window");
  return problems;
})()`;

export const SEARCH_QUERY_LENGTH = 3000;
export const NARROW_LIMIT = 820;
