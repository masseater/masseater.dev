import { useEffect } from "react";

/** @hime5 kikite.tab-title.title */
const TITLE = "kikite";

export const useTabTitle = (question: string): void => {
  useEffect(() => {
    const shown = (): void => {
      if (document.hidden && question !== "") {
        document.title = question;
        return;
      }
      document.title = TITLE;
    };
    shown();
    document.addEventListener("visibilitychange", shown);
    return (): void => {
      document.removeEventListener("visibilitychange", shown);
      document.title = TITLE;
    };
  }, [question]);
};
