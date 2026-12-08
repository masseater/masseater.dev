const pick = <Value>(condition: boolean, yes: Value, no: Value): Value => {
  if (condition) {
    return yes;
  }
  return no;
};

/** @hime5 utsushimi.branch.branch */
export const Branch = { pick };
