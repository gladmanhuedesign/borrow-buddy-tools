import { createContext, useContext, useEffect } from "react";

export type PageHeaderContent = {
  /** Small line above the title, e.g. weekday or section name */
  kicker?: string | undefined;
  title: string;
  /** Optional one-line subtitle */
  subtitle?: string | undefined;
};

type SetHeader = (update: (current: PageHeaderContent | null) => PageHeaderContent | null) => void;

export const PageHeaderContext = createContext<SetHeader | null>(null);

/**
 * Sets the shared page header (kicker, title, subtitle) for the current page.
 * Pages that don't call it get the default for their route from Layout.
 */
export function usePageHeader({ kicker, title, subtitle }: PageHeaderContent) {
  const setHeader = useContext(PageHeaderContext);

  useEffect(() => {
    if (!setHeader) return;
    const content: PageHeaderContent = { kicker, title, subtitle };
    setHeader(() => content);
    return () => setHeader((current) => (current === content ? null : current));
  }, [setHeader, kicker, title, subtitle]);
}

export function todayKicker() {
  return new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" });
}
