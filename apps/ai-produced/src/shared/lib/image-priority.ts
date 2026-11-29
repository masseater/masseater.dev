/** @stability experimental */
export type ImagePriority = Readonly<Record<string, string>>;

const LEAD_INDEX = 0;

const LEAD: ImagePriority = { fetchpriority: "high", loading: "eager" };

const BELOW_FOLD: ImagePriority = { loading: "lazy" };

/** @stability experimental */
export const imagePriority = (index: number): ImagePriority => {
  if (index === LEAD_INDEX) {
    return LEAD;
  }
  return BELOW_FOLD;
};
