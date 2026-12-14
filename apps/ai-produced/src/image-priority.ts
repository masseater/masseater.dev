/**
 * @hime5 ai-produced.image-priority.image-priority
 * @stability experimental
 */
export type ImagePriority = "high" | "lazy";

/** @hime5 ai-produced.image-priority.lead-index */
const LEAD_INDEX = 0;

/** @stability experimental */
export const imagePriority = (index: number): ImagePriority => {
  if (index === LEAD_INDEX) {
    return "high";
  }
  return "lazy";
};
