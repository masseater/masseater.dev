/**
 * @hime5 ai-produced.image-priority.image-priority
 * @stability experimental
 */
export type ImagePriority = Readonly<Record<string, string>>;

/** @hime5 ai-produced.image-priority.lead-index */
const LEAD_INDEX = 0;

/** @hime5 ai-produced.image-priority.lead */
const LEAD: ImagePriority = { fetchpriority: "high", loading: "eager" };

/** @hime5 ai-produced.image-priority.below-fold */
const BELOW_FOLD: ImagePriority = { loading: "lazy" };

/** @stability experimental */
export const imagePriority = (index: number): ImagePriority => {
  if (index === LEAD_INDEX) {
    return LEAD;
  }
  return BELOW_FOLD;
};
