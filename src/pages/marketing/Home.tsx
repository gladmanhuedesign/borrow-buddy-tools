import { Link, Navigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { homeFaqs, homeRedirect, routes } from "@/content/marketing";
import { PageMeta } from "@/components/marketing/PageMeta";
import {
  CheckList, Chip, CtaButton, ExampleNote, FaqList, FloatCard, H1, H2, Kicker, Lead, MarketingPage,
  NumberDot, Section, Split, TextLink, Tile, Wrap,
} from "@/components/marketing/ui";
import {
  CameraArt, HandoverArt, HiddenEyeArt, HousesArt, ShieldArt, SparkArt, WrenchArt,
} from "@/components/marketing/illustrations";
import hammer from "@/assets/example-claw-hammer.webp.asset.json";
import drill from "@/assets/example-hammer-drill.webp.asset.json";
import circularSaw from "@/assets/example-circular-saw.webp.asset.json";
import miterSaw from "@/assets/example-miter-saw.webp.asset.json";
import tableSaw from "@/assets/example-table-saw.webp.asset.json";
import paintSprayer from "@/assets/example-paint-sprayer.webp.asset.json";

const steps = [
  {
    art: <CameraArt className="max-w-[200px]" />,
    title: "Snap your tools",
    text: "Take a photo. Borrow Buddy recognises the tool and fills in its name, brand, power source and safety tips.",
  },
  {
    art: <HousesArt className="max-w-[330px]" />,
    title: "Invite your people",
    text: "Make a group for your street, building or friends. Choose which tools each group can see.",
  },
  {
    art: <HandoverArt className="max-w-[320px]" />,
    title: "Lend and get it back",
    text: "Requests, pick-up and return in a few taps, with a due date on every loan.",
  },
];

const projectRows = [
  { photo: drill.url, name: "Drill", note: "You own it", chip: "Ready", tone: "bg-brand-tint text-brand-strong" },
  { photo: circularSaw.url, name: "Circular saw", note: "You own it", chip: "Ready", tone: "bg-brand-tint text-brand-strong" },
  { photo: miterSaw.url, name: "Miter saw", note: "Maya · Elm Street group", chip: "Ask Maya", tone: "bg-warning-soft text-warning" },
  { photo: null, name: "Staple gun", note: "Nobody in your groups", chip: "Find one", tone: "bg-danger-soft text-danger" },
];

const Home = () => {
  const redirect = homeRedirect(useAuth());
  if (redirect) return <Navigate to={redirect} replace />;

  return (
    <MarketingPage
      hero={
        <Wrap className="grid items-center gap-10 pb-16 pt-8 min-[900px]:grid-cols-2 min-[900px]:gap-14 min-[900px]:pb-20 min-[900px]:pt-12">
          <div>
            <Kicker>Tool sharing for neighbours and friends</Kicker>
            <H1 className="lg:text-[56px] lg:leading-[1.03]">Know what you own, and who has it.</H1>
            <p className="mt-4 max-w-[500px] text-lg text-ink-soft sm:text-[19px]">
              Snap your tools, share them with the people next door, and never wonder where the hammer went again.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <CtaButton to={routes.register}>Start a group</CtaButton>
              <CtaButton to={routes.howItWorks} variant="outline">See how it works</CtaButton>
            </div>
            <p className="mt-4 text-sm text-ink-soft">
              Free for groups of friends.{" "}
              <Link
                to={routes.install}
                className="rounded font-semibold text-brand-strong underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                Works in any browser and installs on your phone
              </Link>
              .
            </p>
          </div>

          <div>
            <div className="relative h-[400px] sm:h-[460px]">
              <Tile src={hammer.url} alt="A claw hammer on a workbench" className="absolute left-0 top-0 h-[290px] w-[72%] sm:h-[340px]">
                <Chip className="absolute left-3.5 top-3.5">Lent out</Chip>
                <FloatCard className="right-[24%] flex items-center gap-3">
                  <span aria-hidden="true" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-tint font-extrabold text-brand-strong">
                    MO
                  </span>
                  <div className="min-w-0">
                    <p><b>Maya</b> has your hammer</p>
                    <p className="text-[13px] text-muted-foreground">Back Saturday</p>
                  </div>
                </FloatCard>
              </Tile>
              <Tile src={drill.url} alt="A hammer drill" className="absolute right-0 top-[100px] h-[190px] w-[42%] sm:top-[120px] sm:h-[220px]">
                <Chip className="absolute left-3 top-3 bg-warning-soft text-warning">Requested</Chip>
              </Tile>
              <div className="absolute bottom-0 left-[6%] flex w-[86%] items-center gap-3.5 rounded-[28px] bg-card px-4 py-4 shadow-elevated sm:left-[18%] sm:w-[60%]">
                <CameraArt className="h-11 w-11 shrink-0" />
                <div className="min-w-0">
                  <p className="font-bold">Snap a tool</p>
                  <p className="text-sm text-muted-foreground">AI fills in the name, brand and how to use it.</p>
                </div>
              </div>
              <SparkArt className="absolute -top-5 right-0 w-[70px] opacity-70 sm:w-[90px]" />
            </div>
            <ExampleNote>Example loan and names.</ExampleNote>
          </div>
        </Wrap>
      }
    >
      <PageMeta
        title="Borrow Buddy — know what you own, and who has it"
        description="Snap your tools, share them with the people next door, and keep a simple record of who has what and when it is due back."
        path="/"
      />

      <Section>
        <Split>
          <div className="grid grid-cols-2 gap-4 pb-6 pt-2">
            <Tile src={circularSaw.url} alt="A circular saw" className="h-[180px] sm:h-[240px]" />
            <Tile src={miterSaw.url} alt="A miter saw" className="mt-10 h-[180px] sm:h-[240px]" />
            <Tile src={tableSaw.url} alt="A table saw" className="-mt-6 h-[160px] sm:h-[200px]" />
            <Tile src={paintSprayer.url} alt="A paint sprayer" className="mt-4 h-[160px] sm:h-[200px]" />
          </div>
          <div>
            <Kicker>The problem</Kicker>
            <H2 className="mt-2.5">Every street owns three table saws and can't find a ladder.</H2>
            <Lead className="mt-4">
              Most tools get used a few times a year. The rest of the time they sit in a garage, while someone two
              doors down buys the same thing. When you do lend one out, it's gone from memory by the following week.
            </Lead>
            <Lead className="mt-3.5">
              Borrow Buddy keeps a simple record: what you own, who you lent it to, and when it's due back.
            </Lead>
          </div>
        </Split>
      </Section>

      <Section white>
        <Kicker>How it works</Kicker>
        <H2 className="mt-2.5 max-w-[640px]">Three steps, then it runs itself.</H2>
        <ol className="mt-11 grid gap-6 min-[900px]:grid-cols-3">
          {steps.map((step, i) => (
            <li key={step.title} className="rounded-[28px] bg-background p-7">
              <div className="flex h-[150px] items-center">{step.art}</div>
              <div className="mt-4 flex items-center gap-3">
                <NumberDot n={i + 1} />
                <h3 className="text-xl font-extrabold leading-tight">{step.title}</h3>
              </div>
              <p className="mt-2.5 text-muted-foreground">{step.text}</p>
            </li>
          ))}
        </ol>
      </Section>

      <Section>
        <Split>
          <div>
            <Kicker>Projects</Kicker>
            <H2 className="mt-2.5">Tell it the job. It tells you who has the tools.</H2>
            <Lead className="mt-4">
              Describe a project, like "build a raised garden bed", and Borrow Buddy lists the tools you'll need,
              which ones you already own, and who in your groups can lend you the rest.
            </Lead>
            <CtaButton to={routes.register} variant="outline" className="mt-6">Try a project</CtaButton>
          </div>
          <div className="rounded-[28px] bg-card p-5 shadow-elevated sm:p-[26px]">
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <h3 className="text-2xl font-extrabold">Raised garden bed</h3>
              <b className="text-brand-strong">2 of 4 ready</b>
            </div>
            <div aria-hidden="true" className="mb-4 mt-3 h-2.5 rounded-full bg-secondary">
              <div className="h-full w-1/2 rounded-full bg-brand" />
            </div>
            <ul className="grid gap-2.5">
              {projectRows.map((row) => (
                <li key={row.name} className="flex items-center gap-3 rounded-[18px] bg-background p-3">
                  {row.photo ? (
                    <img src={row.photo} alt="" loading="lazy" className="h-14 w-14 shrink-0 rounded-[14px] object-cover" />
                  ) : (
                    <span aria-hidden="true" className="h-14 w-14 shrink-0 rounded-[14px] bg-secondary" />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="font-bold">{row.name}</p>
                    <p className="text-sm text-muted-foreground">{row.note}</p>
                  </div>
                  <Chip className={row.tone}>{row.chip}</Chip>
                </li>
              ))}
            </ul>
            <ExampleNote>Example project and names.</ExampleNote>
          </div>
        </Split>
      </Section>

      <Section white>
        <Split>
          <div className="flex justify-center gap-7">
            <ShieldArt className="w-[42%] max-w-[180px]" />
            <HiddenEyeArt className="mt-10 w-[42%] max-w-[180px]" />
          </div>
          <div>
            <Kicker>Private by default</Kicker>
            <H2 className="mt-2.5">Only the people you invite see your tools.</H2>
            <CheckList
              items={[
                "Your tools are visible only inside groups you belong to.",
                "Hide any tool from any group, even if the others can still see it.",
                "Every loan keeps its dates and messages, so nobody has to remember.",
              ]}
            />
            <TextLink to={routes.trust} className="mt-4">Read about trust & safety →</TextLink>
          </div>
        </Split>
      </Section>

      <Section>
        <Split className="items-start">
          <div>
            <Kicker>Questions</Kicker>
            <H2 className="mt-2.5">The short answers.</H2>
            <WrenchArt className="mt-7 hidden w-[180px] min-[900px]:block" />
          </div>
          <div>
            <FaqList faqs={homeFaqs} />
            <TextLink to={routes.faq} className="mt-3">All questions →</TextLink>
          </div>
        </Split>
      </Section>
    </MarketingPage>
  );
};

export default Home;
