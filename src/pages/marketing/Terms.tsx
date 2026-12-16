import { Link } from "react-router-dom";
import { routes } from "@/content/marketing";
import { Gap, LegalPage, LegalSection } from "@/components/marketing/Legal";

const Terms = () => (
  <LegalPage
    kicker="Terms"
    title="Terms of use (draft)"
    intro="The plain-language basis on which Borrow Buddy is offered today."
    metaTitle="Terms of use (draft) — Borrow Buddy"
    metaDescription="Draft terms of use for Borrow Buddy: what the service is, that lending is between members, and the points still to be completed."
    path="/terms"
  >
    <LegalSection title="What Borrow Buddy is">
      <p>
        Borrow Buddy is a tool for keeping a record of the tools you own and sharing them with groups of people
        you choose. It is free for groups of friends and neighbours.
      </p>
      <p>
        <Gap>the legal name and address of the person or company that provides Borrow Buddy</Gap>
      </p>
    </LegalSection>

    <LegalSection title="Lending is between members">
      <ul>
        <li>Loans are arranged directly between the owner and the borrower. Borrow Buddy keeps the record: dates, pick-up, return and messages.</li>
        <li>If something is damaged or lost, agree it between you, as you would without the app.</li>
        <li>Borrow Buddy does not provide insurance.</li>
      </ul>
    </LegalSection>

    <LegalSection title="Tool information and safety tips">
      <p>
        Tool details, how-to notes and safety tips are suggested by AI and can be edited by the tool's owner.
        They are general guidance. Check the tool and its maker's instructions before you use it.
      </p>
    </LegalSection>

    <LegalSection title="Your information">
      <p>
        The <Link to={routes.privacy}>privacy notice (draft)</Link> describes what is stored and who can see it.
      </p>
    </LegalSection>

    <LegalSection title="Still to be completed">
      <ul>
        <li><Gap>who may use Borrow Buddy, including any minimum age</Gap></li>
        <li><Gap>rules for acceptable use, and when an account can be suspended or closed</Gap></li>
        <li><Gap>liability, warranties and the governing law</Gap></li>
        <li><Gap>how changes to these terms will be announced, and the date they take effect</Gap></li>
      </ul>
    </LegalSection>
  </LegalPage>
);

export default Terms;
