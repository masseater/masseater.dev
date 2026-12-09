/** @hime5 tactics-base.flag.flag */
export type Flag = Readonly<{ raise: () => void; take: () => boolean }>;

export const createFlag = (): Flag => {
  let raised = true;
  return {
    raise: (): void => {
      raised = true;
    },
    take: (): boolean => {
      const was = raised;
      raised = false;
      return was;
    },
  };
};
