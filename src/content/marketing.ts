/**
 * Copy shared by the public marketing pages. Every line here must describe
 * something the app really does today; reword rather than promise.
 */

export const routes = {
  home: "/",
  howItWorks: "/how-it-works",
  communities: "/communities",
  trust: "/trust-and-safety",
  faq: "/trust-and-safety#faq",
  projects: "/how-it-works#projects",
  about: "/about",
  contact: "/contact",
  privacy: "/privacy",
  terms: "/terms",
  install: "/install",
  login: "/login",
  register: "/register",
} as const;

export const navLinks = [
  { label: "Home", to: routes.home },
  { label: "How it works", to: routes.howItWorks },
  { label: "For communities", to: routes.communities },
  { label: "Trust & FAQ", to: routes.trust },
] as const;

export const tagline = "Know what you own, and who has it. Share tools with the people you trust.";

export interface Faq {
  question: string;
  answer: string;
}

/** The short list on Home. */
export const homeFaqs: Faq[] = [
  { question: "Is it free?", answer: "Yes, for groups of friends and neighbours." },
  {
    question: "Do I need to photograph everything?",
    answer:
      "No. Add tools as you go. Tools without a photo still show up, and you can add your own photo any time.",
  },
  {
    question: "Can I keep some tools private?",
    answer: "Yes. Hide a tool from any group, or keep it in your shed without sharing it at all.",
  },
  {
    question: "What if something breaks?",
    answer:
      "Agree it between you, the way you would without the app. Each loan keeps the dates and your messages, so there is a clear record.",
  },
];

/** The full list on the Trust & FAQ page. */
export const allFaqs: Faq[] = [
  { question: "Is Borrow Buddy free?", answer: "Yes, for groups of friends and neighbours." },
  {
    question: "Who can see my tools?",
    answer:
      "Only people in groups you belong to, and only in the groups you haven't hidden that tool from.",
  },
  {
    question: "What if something gets damaged?",
    answer:
      "Agree it between you, as you would without the app. Each loan keeps its dates and messages, so the record is clear. Borrow Buddy does not provide insurance.",
  },
  {
    question: "Can someone request a tool they can't see?",
    answer: "No. Requests are only possible for tools shared with a group you both belong to.",
  },
  {
    question: "Do I need to photograph every tool?",
    answer:
      "No. Tools without a photo show a stand-in picture of that kind of tool until you add your own.",
  },
  {
    question: "Is there an app?",
    answer: "Borrow Buddy works in any browser and installs on your phone.",
  },
];

/** Where a visitor to "/" should be sent, if anywhere: signed-in people go to their dashboard. */
export function homeRedirect(auth: { loading: boolean; isAuthenticated: boolean }): string | null {
  return !auth.loading && auth.isAuthenticated ? "/dashboard" : null;
}

const SITE = "https://borrow-buddy-tools.lovable.app";

/** Each public page's own title (under 60 characters), description (under 160) and path. */
export const pageMeta = {
  home: {
    title: "Borrow Buddy — know what you own, and who has it",
    description:
      "Snap your tools, share them with the people next door, and keep a simple record of who has what and when it is due back.",
    path: "/",
  },
  howItWorks: {
    title: "How Borrow Buddy works — shed, groups, loans, projects",
    description:
      "Snap a tool to add it, share it with the groups you choose, lend and get it back with a clear record, and plan projects around the tools nearby.",
    path: "/how-it-works",
  },
  communities: {
    title: "Borrow Buddy for streets, buildings and DIY clubs",
    description:
      "One shared group for your street, building, allotment or club, so everyone can see which tools are around and who has them.",
    path: "/communities",
  },
  trust: {
    title: "Trust, safety and FAQ — Borrow Buddy",
    description:
      "Who can see your tools, what record each loan keeps, good lending habits, and answers to common questions about Borrow Buddy.",
    path: "/trust-and-safety",
  },
  about: {
    title: "About Borrow Buddy",
    description:
      "Borrow Buddy is tool sharing for neighbours and friends: a simple record of what you own, who you lent it to, and when it is due back.",
    path: "/about",
  },
  contact: {
    title: "Contact Borrow Buddy",
    description:
      "How to reach Borrow Buddy with questions or problems, and where to find answers to common questions.",
    path: "/contact",
  },
  privacy: {
    title: "Privacy notice (draft) — Borrow Buddy",
    description:
      "Draft privacy notice: what Borrow Buddy stores about your account, tools and loans, who can see it, and what is recorded when you visit.",
    path: "/privacy",
  },
  terms: {
    title: "Terms of use (draft) — Borrow Buddy",
    description:
      "Draft terms of use for Borrow Buddy: what the service is, that lending is between members, and the points still to be completed.",
    path: "/terms",
  },
} as const;

/** Head tags for a public page's route: its own title, description, canonical link and share tags. */
export function pageHead(page: keyof typeof pageMeta) {
  const { title, description, path } = pageMeta[page];
  const url = `${SITE}${path}`;
  return {
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:url", content: url },
      { name: "twitter:title", content: title },
      { name: "twitter:description", content: description },
    ],
    links: [{ rel: "canonical", href: url }],
  };
}
