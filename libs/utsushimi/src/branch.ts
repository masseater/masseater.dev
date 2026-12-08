const pick = <Value>(condition: boolean, yes: Value, no: Value): Value => {
  if (condition) {
    return yes;
  }
  return no;
};

export const Branch = { pick };
