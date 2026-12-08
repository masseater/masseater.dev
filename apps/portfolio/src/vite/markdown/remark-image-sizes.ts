import { mapTree } from "@masseater.dev/entry-markdown/remark-tree";
import type { Transform } from "@masseater.dev/entry-markdown/remark-tree";
import type { Image, Root, RootContent } from "mdast";
import type { Plugin } from "unified";

import { isRemote, remoteSizeOf } from "./image-sizes.ts";

const isImage = (node: RootContent): node is Image => node.type === "image";

const sized = (image: Image): Image => {
  if (!isRemote(image.url)) {
    return image;
  }
  const { width, height } = remoteSizeOf(image.url);
  return { ...image, data: { ...image.data, hProperties: { width, height } } };
};

const withSize: Transform<RootContent, RootContent> = (node) => {
  if (isImage(node)) {
    return sized(node);
  }
  return node;
};

/** @stability experimental */
export const remarkImageSizes: Plugin<[], Root> = () => mapTree(withSize);
