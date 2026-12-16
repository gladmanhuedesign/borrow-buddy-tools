import { Link } from "react-router-dom";
import { routes } from "@/content/marketing";
import { Gap, LegalPage, LegalSection } from "@/components/marketing/Legal";

const Privacy = () => (
  <LegalPage
    kicker="Privacy"
    title="Privacy notice (draft)"
    intro="What Borrow Buddy stores, who can see it, and what is recorded when you visit."
    metaTitle="Privacy notice (draft) — Borrow Buddy"
    metaDescription="Draft privacy notice: what Borrow Buddy stores about your account, tools and loans, who can see it, and what is recorded when you visit."
    path="/privacy"
  >
    <LegalSection title="Who is responsible">
      <p>
        <Gap>the legal name and address of the person or company that runs Borrow Buddy</Gap>
      </p>
      <p>
        <Gap>a contact address for privacy questions</Gap> Until then, see the <Link to={routes.contact}>Contact page</Link>.
      </p>
    </LegalSection>

    <LegalSection title="What you give us">
      <ul>
        <li>Your account: your email address, the name you choose to show, and a profile photo if you add one.</li>
        <li>Your tools: names, details and photos of the tools you add.</li>
        <li>Your groups: the groups you create or join, and the invitations you send by email address.</li>
        <li>Your loans: requests, dates, pick-up and return, and the messages you write on each loan.</li>
        <li>Your projects: the project names, descriptions and tool checklists you save.</li>
      </ul>
    </LegalSection>

    <LegalSection title="Who can see it">
      <ul>
        <li>Your tools are visible only to members of groups you belong to, and not in any group you have hidden a tool from.</li>
        <li>A loan, with its dates and messages, is visible to the two people involved.</li>
        <li>Your projects are visible only to you.</li>
        <li>Other members of your groups see the name and profile photo you chose.</li>
      </ul>
    </LegalSection>

    <LegalSection title="How AI is used">
      <ul>
        <li>When you scan a tool, the photo is sent to an AI service, which suggests the tool's name, brand, type and safety tips. You check and edit these before saving.</li>
        <li>When you plan a project, its name and description are sent to an AI service, which suggests a tool list. Your tool list and other people's tools are not sent.</li>
        <li>Stand-in pictures for tools without a photo are made by AI from the kind of tool only.</li>
      </ul>
    </LegalSection>

    <LegalSection title="Where it is kept">
      <p>
        Your account, tools, groups, loans and photos are stored in a database and file storage hosted by
        Supabase.
      </p>
      <p>
        <Gap>the country or region where data is stored, how long it is kept, and how to ask for a copy or for deletion</Gap>
      </p>
    </LegalSection>

    <LegalSection title="What is stored in your browser">
      <ul>
        <li>When you sign in, your browser keeps a sign-in token so you stay signed in.</li>
        <li>Your browser keeps a copy of the app's files so it opens faster and can be installed on your phone.</li>
        <li>
          Our hosting provider sets one strictly necessary cookie. It makes sure every page you load comes from the
          same version of the site. It holds no information about you and expires within 7 days.
        </li>
        <li>Our pages load their typeface from Google Fonts, so your browser contacts Google to fetch it.</li>
      </ul>
    </LegalSection>

    <LegalSection title="Visit statistics">
      <p>
        We use Lovable's built-in analytics. It uses no cookies, stores nothing on your device, doesn't keep IP
        addresses and doesn't identify visitors. Lovable collects this data for us.{" "}
        <a href="https://lovable.dev/privacy" target="_blank" rel="noreferrer">Lovable's privacy policy</a> explains
        how it handles it.
      </p>
      <p>
        It records the pages visited, where visitors came from, their country, browser, operating system and
        device type, how long they stay, how fast pages load, errors, and which buttons and links are clicked.
        Detailed data is kept for 90 days and daily summaries for a year.
      </p>
      <p>
        We record clicks and other actions for every visitor, unless your browser sends a Global Privacy Control
        signal. We count basic visit statistics for every visitor: pages visited, time on page, page speed and
        errors. This uses no cookies and doesn't identify you.
      </p>
    </LegalSection>

    <LegalSection title="Still to be completed">
      <ul>
        <li><Gap>the legal grounds for using your information, and your rights where you live</Gap></li>
        <li><Gap>how changes to this notice will be announced, and the date it takes effect</Gap></li>
      </ul>
    </LegalSection>
  </LegalPage>
);

export default Privacy;
