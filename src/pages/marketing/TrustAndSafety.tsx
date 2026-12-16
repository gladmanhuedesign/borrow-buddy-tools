import { allFaqs, routes } from "@/content/marketing";
import { PageMeta } from "@/components/marketing/PageMeta";
import {
  Chip, FaqList, FloatCard, H1, H2, Kicker, MarketingPage, NumberDot, Section, Split, TextLink, Tile, Wrap,
} from "@/components/marketing/ui";
import { ChecklistArt, HiddenEyeArt, ShieldArt, SparkArt, WrenchArt } from "@/components/marketing/illustrations";
import circularSaw from "@/assets/example-circular-saw.webp.asset.json";

const pillars = [
  {
    art: <HiddenEyeArt className="max-w-[150px]" />,
    title: "Who sees your tools",
    text: "Only members of groups you are in. Hide any tool from any group. People outside your groups can never see or request it.",
  },
  {
    art: <ChecklistArt className="max-w-[140px]" />,
    title: "A record of every loan",
    text: "Dates, pick-up, return and messages are kept on each loan, so there is never an argument about when.",
  },
  {
    art: <SparkArt className="max-w-[120px]" />,
    title: "Safety tips with every tool",
    text: "Each tool comes with how to use it and safety tips, so borrowers know what they are picking up.",
  },
];

const habits = [
  "Add a photo so both of you know the condition before it leaves.",
  "Agree a return date, and put it on the loan so you both can see it.",
  "Show how to use anything with a blade or a motor.",
  "Hand back blades, bits and batteries with the tool.",
];

const TrustAndSafety = () => (
  <MarketingPage
    hero={
      <Wrap className="grid items-center gap-10 pb-16 pt-8 min-[900px]:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] min-[900px]:pt-10">
        <div>
          <Kicker>Trust & safety</Kicker>
          <H1>Lend to people you know, and keep a clear record.</H1>
          <p className="mt-4 max-w-[540px] text-lg text-ink-soft sm:text-[19px]">
            Borrow Buddy is for groups who already trust each other. Here's what we do to keep it that way.
          </p>
        </div>
        <ShieldArt className="hidden w-[200px] justify-self-center min-[900px]:block" />
      </Wrap>
    }
  >
    <PageMeta
      title="Trust, safety and FAQ — Borrow Buddy"
      description="Who can see your tools, what record each loan keeps, good lending habits, and answers to common questions about Borrow Buddy."
      path="/trust-and-safety"
    />

    <Section>
      <ul className="grid gap-6 min-[900px]:grid-cols-3">
        {pillars.map((pillar) => (
          <li key={pillar.title} className="rounded-[28px] bg-card p-7 shadow-card">
            <div className="flex h-[150px] w-[150px] items-center">{pillar.art}</div>
            <h2 className="mt-3.5 text-xl font-extrabold leading-tight">{pillar.title}</h2>
            <p className="mt-2 text-muted-foreground">{pillar.text}</p>
          </li>
        ))}
      </ul>
    </Section>

    <Section white>
      <Split>
        <Tile src={circularSaw.url} alt="A circular saw on a workbench" className="h-[320px] sm:h-[380px]">
          <Chip className="absolute left-3.5 top-3.5 bg-warning-soft text-warning">Safety tip</Chip>
          <FloatCard className="text-[15px]">
            Keep both hands on the saw and let the blade stop before lifting it.
          </FloatCard>
        </Tile>
        <div>
          <Kicker>Good lending habits</Kicker>
          <H2 className="mt-2.5">A few habits that keep friendships intact.</H2>
          <ol className="mt-5 grid gap-3.5">
            {habits.map((habit, i) => (
              <li key={habit} className="flex items-start gap-3.5">
                <NumberDot n={i + 1} className="h-8 w-8 text-sm" />
                <span className="text-[17px]">{habit}</span>
              </li>
            ))}
          </ol>
        </div>
      </Split>
    </Section>

    <Section id="faq">
      <div className="grid items-start gap-10 min-[900px]:grid-cols-[minmax(0,1fr)_minmax(0,1.8fr)] min-[900px]:gap-12">
        <div>
          <H2>FAQ</H2>
          <p className="mt-2 text-muted-foreground">
            Can't find it? <TextLink to={routes.contact} className="underline">Contact us</TextLink>.
          </p>
          <WrenchArt className="mt-7 hidden w-[160px] min-[900px]:block" />
        </div>
        <FaqList faqs={allFaqs} openFirst={2} />
      </div>
    </Section>
  </MarketingPage>
);

export default TrustAndSafety;
