import { Array as Arr, Option, pipe } from "effect";
import type { Image, Root, RootContent } from "mdast";
import type { MdxJsxFlowElement } from "mdast-util-mdx-jsx";
import type { Plugin } from "unified";

/** @hime5 portfolio.remark-lead-image.pictured-components */
const PICTURED_COMPONENTS: ReadonlySet<string> = new Set(["Speech", "YouTube"]);

/** @hime5 portfolio.remark-lead-image.priority */
const PRIORITY = { name: "priority", value: "high" } as const;

const isImage = (node: RootContent): node is Image => node.type === "image";

const isPicturedComponent = (node: RootContent): node is MdxJsxFlowElement =>
  node.type === "mdxJsxFlowElement" && PICTURED_COMPONENTS.has(node.name ?? "");

const leadOf = (node: RootContent): Option.Option<Image | MdxJsxFlowElement> => {
  if (isImage(node) || isPicturedComponent(node)) {
    return Option.some(node);
  }
  if ("children" in node) {
    const children: readonly RootContent[] = node.children;
    return pipe(children, Arr.findFirst(leadOf));
  }
  return Option.none();
};

const prioritize = (node: Image | MdxJsxFlowElement): void => {
  if (node.type === "image") {
    const data = node.data ?? {};
    node.data = { ...data, hProperties: { ...data.hProperties, [PRIORITY.name]: PRIORITY.value } };
    return;
  }
  node.attributes.push({ type: "mdxJsxAttribute", ...PRIORITY });
};

/** @stability experimental */
export const remarkLeadImage: Plugin<[], Root> = () => (tree) => {
  Option.map(pipe(tree.children, Arr.findFirst(leadOf)), prioritize);
};
