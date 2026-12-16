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
