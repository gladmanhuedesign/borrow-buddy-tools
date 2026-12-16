import { routes } from "@/content/marketing";
import { PageMeta } from "@/components/marketing/PageMeta";
import {
  CheckList, CtaButton, ExampleNote, FloatCard, H1, H2, Kicker, MarketingPage, Section, Split, Tile, Wrap,
} from "@/components/marketing/ui";
import { HousesArt, SawArt, ShieldArt, WrenchArt } from "@/components/marketing/illustrations";
import sharedPhoto from "@/assets/workshop-shared.jpg.asset.json";
import wallPhoto from "@/assets/workshop-wall.jpg.asset.json";

const kinds = [
  {
    art: <HousesArt className="max-w-[230px]" />,
    title: "Streets and cul-de-sacs",
    text: "One group for the houses that already wave at each other.",
  },
  {
    art: <ShieldArt className="max-w-[100px]" />,
    title: "Apartment buildings",
    text: "No garage? Share the few tools the building owns between you.",
  },
  {
    art: <SawArt className="max-w-[190px]" />,
    title: "DIY clubs and makerspaces",
    text: "Know who has the specialist kit before a build day.",
  },
  {
    art: <WrenchArt className="max-w-[100px]" />,
    title: "Allotments and gardens",
    text: "Mowers, strimmers and wheelbarrows, booked by date.",
  },
];

const Communities = () => (
  <MarketingPage
    hero={
      <Wrap className="grid items-center gap-10 pb-16 pt-8 min-[900px]:grid-cols-2 min-[900px]:gap-14 min-[900px]:pt-10">
        <div>
          <Kicker>For communities</Kicker>
          <H1>A tool library for your street, without the library.</H1>
          <p className="mt-4 max-w-[520px] text-lg text-ink-soft sm:text-[19px]">
            Buildings, cul-de-sacs, allotments and DIY clubs use one shared group so everyone can see what's
            around.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <CtaButton to={routes.register}>Start a community group</CtaButton>
          </div>
        </div>
        <div>
          <Tile src={sharedPhoto.url} alt="A shared workshop with tools on the bench" className="h-[300px] sm:h-[380px]">
            <FloatCard className="flex items-center gap-3">
              <HousesArt className="w-[46px] shrink-0" />
              <div className="min-w-0">
                <p className="font-bold">Elm Street</p>
                <p className="text-[13px] text-muted-foreground">One group, every garage on the street</p>
              </div>
            </FloatCard>
          </Tile>
          <ExampleNote>Example group.</ExampleNote>
        </div>
      </Wrap>
    }
  >
    <PageMeta
      title="Borrow Buddy for streets, buildings and DIY clubs"
      description="One shared group for your street, building, allotment or club, so everyone can see which tools are around and who has them."
      path="/communities"
    />

    <Section>
      <H2>Built for groups that already know each other.</H2>
      <ul className="mt-9 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {kinds.map((kind) => (
          <li key={kind.title} className="rounded-[28px] bg-card p-6 shadow-card">
            <div className="flex h-[110px] items-center">{kind.art}</div>
            <h3 className="mt-3 text-lg font-extrabold leading-tight">{kind.title}</h3>
            <p className="mt-2 text-[15px] text-muted-foreground">{kind.text}</p>
          </li>
        ))}
      </ul>
    </Section>

    <Section white>
      <Split>
        <Tile
          src={wallPhoto.url}
          alt="A workshop wall hung with hand tools"
          className="h-[320px] sm:h-[420px]"
          imgClassName="[filter:grayscale(0.3)]"
        >
          <FloatCard>
            <p className="font-bold">Group tools</p>
            <p className="text-[13px] text-muted-foreground">
              Every tool members have shared with this group, in one place
            </p>
          </FloatCard>
        </Tile>
        <div>
          <Kicker>Running a group</Kicker>
          <H2 className="mt-2.5">Simple for whoever sets it up.</H2>
          <CheckList
            items={[
              "Invite people with a link, and remove them if they move away.",
              "Members choose what to share; nothing is shared automatically.",
              "A group page shows every tool on offer, with photos.",
              "People can be in several groups, with different tools in each.",
            ]}
          />
        </div>
      </Split>
    </Section>
  </MarketingPage>
);

export default Communities;
