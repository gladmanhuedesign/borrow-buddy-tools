import { routes } from "@/content/marketing";
import { PageMeta } from "@/components/marketing/PageMeta";
import { H1, H2, Kicker, Lead, MarketingPage, Section, TextLink, Wrap } from "@/components/marketing/ui";

const Contact = () => (
  <MarketingPage
    hero={
      <Wrap className="pb-16 pt-8 min-[900px]:pt-10">
        <Kicker>Contact</Kicker>
        <H1 className="max-w-[720px]">Get in touch.</H1>
        <p className="mt-4 max-w-[540px] text-lg text-ink-soft sm:text-[19px]">
          Questions about Borrow Buddy, or something not working as it should?
        </p>
      </Wrap>
    }
  >
    <PageMeta
      title="Contact Borrow Buddy"
      description="How to reach Borrow Buddy with questions or problems, and where to find answers to common questions."
      path="/contact"
    />

    <Section>
      <div className="grid gap-6 min-[900px]:grid-cols-2">
        <div className="rounded-[28px] bg-card p-7 shadow-card">
          <H2 className="text-2xl sm:text-2xl lg:text-[28px]">Email</H2>
          <p
            data-testid="contact-email-gap"
            className="mt-4 rounded-2xl border-2 border-dashed border-warning bg-warning-soft px-4 py-3 font-bold text-warning"
          >
            Contact email to come
          </p>
          <p className="mt-3 text-muted-foreground">
            We don't have a contact address yet. It will be listed here as soon as it is set up.
          </p>
        </div>
        <div className="rounded-[28px] bg-card p-7 shadow-card">
          <H2 className="text-2xl sm:text-2xl lg:text-[28px]">In the meantime</H2>
          <Lead className="mt-4">Most questions are answered on these pages.</Lead>
          <div className="mt-2 flex flex-col items-start">
            <TextLink to={routes.faq}>Frequently asked questions →</TextLink>
            <TextLink to={routes.trust}>Trust & safety →</TextLink>
            <TextLink to={routes.howItWorks}>How it works →</TextLink>
          </div>
        </div>
      </div>
    </Section>
  </MarketingPage>
);

export default Contact;
