import { routes } from "@/content/marketing";
import { PageMeta } from "@/components/marketing/PageMeta";
import { CheckList, H1, H2, Kicker, Lead, MarketingPage, Section, Split, TextLink, Wrap } from "@/components/marketing/ui";
import { HandoverArt, HousesArt } from "@/components/marketing/illustrations";

const About = () => (
  <MarketingPage
    hero={
      <Wrap className="grid items-center gap-10 pb-16 pt-8 min-[900px]:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] min-[900px]:pt-10">
        <div>
          <Kicker>About</Kicker>
          <H1>A simple record of what you own, and who has it.</H1>
          <p className="mt-4 max-w-[540px] text-lg text-ink-soft sm:text-[19px]">
            Borrow Buddy is tool sharing for neighbours and friends: people who already know each other, and would
            lend a ladder over the fence anyway.
          </p>
        </div>
        <HousesArt className="hidden max-w-[330px] justify-self-center min-[900px]:block" />
      </Wrap>
    }
  >
    <PageMeta
      title="About Borrow Buddy"
      description="Borrow Buddy is tool sharing for neighbours and friends: a simple record of what you own, who you lent it to, and when it is due back."
      path="/about"
    />

    <Section>
      <Split>
        <div>
          <Kicker>Why it exists</Kicker>
          <H2 className="mt-2.5">Most tools sit in a garage most of the year.</H2>
          <Lead className="mt-4">
            Most tools get used a few times a year. The rest of the time they sit on a shelf, while someone two
            doors down buys the same thing. And when you do lend one out, it's gone from memory by the following
            week.
          </Lead>
          <Lead className="mt-3.5">
            Borrow Buddy keeps a simple record: what you own, who you lent it to, and when it's due back.
          </Lead>
        </div>
        <HandoverArt className="mx-auto max-w-[320px]" />
      </Split>
    </Section>

    <Section white>
      <div className="max-w-[760px]">
        <Kicker>What it does</Kicker>
        <H2 className="mt-2.5">Four parts, nothing more.</H2>
        <CheckList
          items={[
            "Your shed: snap a tool and Borrow Buddy suggests its name, brand, power source and safety tips.",
            "Groups: share with your street, your building or your friends, and hide any tool from any group.",
            "Borrowing: request, pick up and return, with dates and messages kept on each loan.",
            "Projects: describe a job and see which tools you own and who in your groups can lend the rest.",
          ]}
        />
        <div className="mt-5 flex flex-wrap gap-x-6">
          <TextLink to={routes.howItWorks}>See how it works →</TextLink>
          <TextLink to={routes.trust}>Read about trust & safety →</TextLink>
        </div>
      </div>
    </Section>
  </MarketingPage>
);

export default About;
