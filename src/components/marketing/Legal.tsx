import type { ReactNode } from "react";
import { PageMeta } from "./PageMeta";
import { H1, Kicker, MarketingPage, Section, Wrap } from "./ui";

/** A point only a lawyer or the owner can fill in; shown clearly so it is never mistaken for final text. */
export const Gap = ({ children }: { children: ReactNode }) => (
  <span className="rounded-md border border-dashed border-warning bg-warning-soft px-1.5 py-0.5 font-semibold text-warning">
    To be completed: {children}
  </span>
);

export const LegalSection = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="mt-10 first:mt-0">
    <h2 className="text-2xl font-extrabold leading-tight">{title}</h2>
    <div className="mt-3 grid gap-3 text-[17px] text-ink-soft [&_a]:font-semibold [&_a]:text-brand-strong [&_a]:underline [&_li]:ml-5 [&_li]:list-disc [&_ul]:grid [&_ul]:gap-2">
      {children}
    </div>
  </section>
);

/** Shared frame for Privacy and Terms: both are drafts until a lawyer has reviewed them. */
export const LegalPage = ({
  kicker,
  title,
  intro,
  metaTitle,
  metaDescription,
  path,
  children,
}: {
  kicker: string;
  title: string;
  intro: string;
  metaTitle: string;
  metaDescription: string;
  path: string;
  children: ReactNode;
}) => (
  <MarketingPage
    hero={
      <Wrap className="pb-16 pt-8 min-[900px]:pt-10">
        <Kicker>{kicker}</Kicker>
        <H1 className="max-w-[760px]">{title}</H1>
        <p className="mt-4 max-w-[600px] text-lg text-ink-soft sm:text-[19px]">{intro}</p>
      </Wrap>
    }
  >
    <PageMeta title={metaTitle} description={metaDescription} path={path} />
    <Section>
      <div className="max-w-[760px]">
        <p
          role="note"
          className="rounded-[20px] border-2 border-dashed border-warning bg-warning-soft px-5 py-4 text-[17px] font-bold text-warning"
        >
          Draft, not yet reviewed by a lawyer. This page describes how Borrow Buddy works today. It is not final
          legal text, and the marked gaps still need to be completed.
        </p>
        <div className="mt-10">{children}</div>
      </div>
    </Section>
  </MarketingPage>
);
