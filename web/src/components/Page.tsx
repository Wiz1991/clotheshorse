import type { ReactNode } from 'react';

/** The frame of a screen: how wide it gets and what stays free around it. */
export const Page = ({ children }: { children: ReactNode }) => (
  <div className="mx-auto max-w-[1440px] px-4 pt-4 pb-16 lg:px-8 lg:pt-5">{children}</div>
);
