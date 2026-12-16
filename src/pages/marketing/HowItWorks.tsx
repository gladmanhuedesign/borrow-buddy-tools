import { Link } from "react-router-dom";
import { PageMeta } from "@/components/marketing/PageMeta";
import {
  CheckList, Chip, ExampleNote, FloatCard, H1, H2, Kicker, Lead, MarketingPage, NumberDot, Section, Split, Tile, Wrap,
} from "@/components/marketing/ui";
import { ChecklistArt, DrillArt, HammerArt, HousesArt } from "@/components/marketing/illustrations";
import drill from "@/assets/example-hammer-drill.webp.asset.json";
import miterSaw from "@/assets/example-miter-saw.webp.asset.json";

const parts = [
  { label: "Your shed", to: "#shed" },
  { label: "Groups", to: "#groups" },
  { label: "Borrowing", to: "#borrowing" },
  { label: "Projects", to: "#projects" },
];

const scanRows = [
  ["Name", "Hammer drill"],
  ["Brand", "Example Tools Co."],
  ["Power", "Corded"],
  ["Type", "Drill"],
];

const groups = [
  { name: "Elm Street", who: "9 neighbours", visible: true },
  { name: "Saturday DIY", who: "5 friends", visible: true },
  { name: "Work friends", who: "12 people", visible: false },
];

const loanSteps = [
  { title: "Request", text: "Pick the dates and add a note." },
  { title: "Owner approves", text: "One tap to approve or decline." },
  { title: "Pick up", text: "The borrower marks it picked up." },
  { title: "Return", text: "The borrower marks it returned, the owner confirms. Overdue loans are flagged." },
];

const HowItWorks = () => (
  <MarketingPage
    hero={
      <Wrap className="grid items-center gap-10 pb-16 pt-8 min-[900px]:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] min-[900px]:pt-10">
        <div>
          <Kicker>How it works</Kicker>
          <H1>From garage shelf to your neighbour's porch.</H1>
          <p className="mt-4 max-w-[540px] text-lg text-ink-soft sm:text-[19px]">
            Four parts: your shed, your groups, borrowing, and projects. Here's each one.
          </p>
          <ul className="mt-6 flex flex-wrap gap-2">
            {parts.map((part) => (
              <li key={part.to}>
                <Link
                  to={part.to}
                  className="flex h-11 items-center rounded-full bg-card px-4 text-[13px] font-bold text-foreground shadow-card hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {part.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div className="hidden items-end justify-center gap-4 min-[900px]:flex">
          <DrillArt className="w-[180px]" />
          <HammerArt className="w-[120px]" />
        </div>
      </Wrap>
    }
  >
    <PageMeta
      title="How Borrow Buddy works — shed, groups, loans, projects"
      description="Snap a tool to add it, share it with the groups you choose, lend and get it back with a clear record, and plan projects around the tools nearby."
      path="/how-it-works"
    />

    <Section id="shed">
      <Split>
        <div>
          <Kicker>1 · Your shed</Kicker>
          <H2 className="mt-2.5">Snap it once. It knows what it is.</H2>
          <Lead className="mt-3.5">
            Point your camera at a tool. Borrow Buddy suggests the name, brand, power source and type, and adds
            common uses, how to use it and safety tips.
          </Lead>
          <CheckList
            items={[
              "Works from one photo",
              "You check and edit before saving",
              "Tools without a photo still get a stand-in picture",
            ]}
          />
        </div>
        <div>
          <div className="relative h-[400px] sm:h-[440px]">
            <Tile src={drill.url} alt="A hammer drill being photographed" className="absolute bottom-[60px] left-0 right-[14%] top-0 sm:right-[22%]">
              <Chip className="absolute left-3.5 top-3.5 bg-primary text-primary-foreground">Scanning…</Chip>
            </Tile>
            <div className="absolute bottom-0 right-0 w-[78%] rounded-[28px] bg-card p-[18px] shadow-elevated sm:w-[58%]">
              <p className="text-[13px] font-bold text-brand-strong">AI found · check it</p>
              <dl>
                {scanRows.map(([label, value]) => (
                  <div key={label} className="flex justify-between gap-2.5 border-b border-secondary py-2 text-sm">
                    <dt className="text-muted-foreground">{label}</dt>
                    <dd className="text-right font-bold">{value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
          <ExampleNote>Example scan with a made-up brand.</ExampleNote>
        </div>
      </Split>
    </Section>

    <Section id="groups" white>
      <Split>
        <div className="rounded-[28px] bg-card p-5 shadow-elevated sm:p-[26px]">
          <HousesArt className="mx-auto mb-2.5 max-w-[260px]" />
          <p className="font-bold">Who can see your miter saw?</p>
          <ul className="mt-2.5 grid gap-2.5">
            {groups.map((group) => (
              <li key={group.name} className="flex items-center justify-between gap-3 rounded-2xl bg-background px-3.5 py-3">
                <span>
                  <b>{group.name}</b>
                  <span className="text-sm text-muted-foreground"> · {group.who}</span>
                </span>
                <Chip className={group.visible ? "bg-brand-tint text-brand-strong" : "bg-secondary text-muted-foreground"}>
                  {group.visible ? "Visible" : "Hidden"}
                </Chip>
              </li>
            ))}
          </ul>
          <ExampleNote>Example groups.</ExampleNote>
        </div>
        <div>
          <Kicker>2 · Groups</Kicker>
          <H2 className="mt-2.5">Share with the right people.</H2>
          <Lead className="mt-3.5">
            Make a group for your street, your building or your friends. Each tool can be visible in some groups
            and hidden in others.
          </Lead>
          <CheckList items={["Invite by link", "Hide any tool from any group"]} />
        </div>
      </Split>
    </Section>

    <Section id="borrowing">
      <Split>
        <div>
          <Kicker>3 · Borrowing</Kicker>
          <H2 className="mt-2.5">Ask, pick up, give it back.</H2>
          <Lead className="mt-3.5">
            Every loan follows the same few steps, and both people always know where things stand.
          </Lead>
          <CheckList items={["Due dates on every loan", "Messages on each loan", "A history of every loan"]} />
        </div>
        <ol className="rounded-[28px] bg-card p-6 shadow-elevated sm:p-7">
          {loanSteps.map((step, i) => (
            <li key={step.title} className="flex items-start gap-4 py-2.5">
              <NumberDot n={i + 1} className={i < 3 ? "bg-brand text-brand-foreground" : undefined} />
              <div>
                <p className="font-bold">{step.title}</p>
                <p className="text-sm text-muted-foreground">{step.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </Split>
    </Section>

    <Section id="projects" white>
      <Split>
        <div>
          <div className="flex items-center justify-center gap-6">
            <ChecklistArt className="hidden w-[170px] sm:block" />
            <Tile src={miterSaw.url} alt="A miter saw" className="h-[320px] w-full max-w-[260px]">
              <FloatCard>
                <p className="font-bold">Miter saw</p>
                <p className="text-[13px] text-muted-foreground">Maya can lend it</p>
              </FloatCard>
            </Tile>
          </div>
          <ExampleNote className="text-center">Example name.</ExampleNote>
        </div>
        <div>
          <Kicker>4 · Projects</Kicker>
          <H2 className="mt-2.5">Plan the job before the trip to the store.</H2>
          <Lead className="mt-3.5">
            Describe what you are making. Get a checklist of tools, see which you own, and who can lend you the
            rest.
          </Lead>
          <CheckList
            items={["AI-suggested tool list", "Matches against your groups", "Request a tool straight from the list"]}
          />
        </div>
      </Split>
    </Section>
  </MarketingPage>
);

export default HowItWorks;
