export type Flag = Readonly<{ raise: () => void; take: () => boolean }>;

export const createFlag = (): Flag => {
  let raised = true;
  return {
    raise: () => {
      raised = true;
    },
    take: () => {
      const was = raised;
      raised = false;
      return was;
    },
  };
};
