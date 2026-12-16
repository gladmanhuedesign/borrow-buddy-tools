# Public marketing site in Paper band

## What you get
Four public pages built from your designs (Home, How it works, For communities, Trust & FAQ), plus About, Contact, Privacy and Terms, all sharing one nav and footer. The signed-in app screens are not touched.

## What I found (checked today)
- "/" today does not send signed-in visitors to the dashboard; it shows the old landing page with a "Dashboard" button. I'll make "/" redirect signed-in visitors to the dashboard, as you asked. That is a small change from today.
- There is no sitemap in the project, only a robots file that allows everything. None will be added (your decision).
- All six example tool photos exist as stand-ins: claw hammer, hammer drill, circular saw, miter saw, table saw, paint sprayer.
- The site's default title and share text are still placeholders ("borrow-buddy-tools", "Lovable Generated Project").
- The Help page inside the app shows `support@toolshare.com`. I can't confirm that address is yours.
- Visitor analytics and click tracking are on for the published site (needed for the Privacy draft).

## Routes

| Route | Page | Source |
|---|---|---|
| `/` | Home (signed-in visitors go to `/dashboard`) | marketing-home.html |
| `/how-it-works` | How it works | marketing-how-it-works.html |
| `/communities` | For communities | marketing-for-communities.html |
| `/trust-and-safety` | Trust & safety + FAQ | marketing-trust-faq.html |
| `/about` | About | new, same style |
| `/contact` | Contact | new, same style |
| `/privacy` | Privacy (draft) | new, same style |
| `/terms` | Terms (draft) | new, same style |

Footer links: How it works, Projects (the Projects section on How it works), For communities, Get the app → `/install`, Trust & safety and FAQ → the two halves of the trust page, Contact, About, Privacy, Terms. "Log in" → `/login`; every "Start a group" → `/register`.

The trust page lives at `/trust-and-safety` (your decision), not `/trust`; the nav label stays "Trust & FAQ".

## Files

New
- `src/components/marketing/MarketingLayout.tsx`: faded workshop header band, nav, footer, page outlet.
- `src/components/marketing/MarketingNav.tsx`: white pill nav with dark active pill, Log in, "Start a group"; below 900px it collapses into a menu button that opens a full-width panel.
- `src/components/marketing/MarketingFooter.tsx`
- `src/components/marketing/` shared pieces: page hero, section, check list, numbered step, FAQ accordion, closing call-to-action band, example tile (photo with floating white card), "Example" caption.
- `src/components/marketing/illustrations/`: one small component per line drawing from the designs (about 15 distinct ones across the four files), drawn with the theme colours.
- `src/components/marketing/PageMeta.tsx`: sets each page's title, description and canonical link.
- `src/pages/marketing/`: `Home.tsx`, `HowItWorks.tsx`, `Communities.tsx`, `TrustAndSafety.tsx`, `About.tsx`, `Contact.tsx`, `Privacy.tsx`, `Terms.tsx`.
- `src/content/marketing.ts`: FAQ entries and repeated copy in one place, so Home and the trust page show the same answers.
- `src/assets/`: pointers for `workshop-wall.jpg`, `workshop-shared.jpg` and six example tool photos.

Changed
- `src/App.tsx`: the eight routes under the marketing layout; `/` redirect for signed-in visitors.
- `src/pages/Index.tsx`: removed (replaced by `Home.tsx`).
- `index.html`: real default title, description and share text instead of the placeholders.
- `src/main.tsx` and `package.json`: per-page title support (`react-helmet-async`).
- `src/index.css` / `tailwind.config.ts`: only if a design colour has no token yet (`#3E4A44` body text and `#CFE3D8` soft green); added as tokens, never hard-coded.
- `AGENTS.md`: one rule on where marketing pages and their copy live.

Not changed: every signed-in screen, Login, Register, Install, the database, the backend.

## Tool photos
- I export the six finished stand-ins once from private storage, save them as static site images and reference them from `src/assets`. Public pages never ask private storage for anything, so they work signed out.
- Mapping: hammer → claw hammer, skil-drill → hammer drill, circular-saw, miter-saw, table-saw, paint-sprayer → the same-named stand-ins.
- The two workshop JPGs are resized to 1600px wide and compressed (target under 200 KB each) before storing; the header texture reuses the existing app header photo.
- The images are stored as hosted site assets with a small pointer file in `src/assets`, the same way the header photo is today, rather than as raw JPGs in the code.

## Changes to the designs (approved)
Each of these describes something the app does not do today, so it is reworded or dropped as below.

| Design says | Today | The page will say |
|---|---|---|
| "a gentle nudge when something is overdue", "Due dates and reminders", "let the reminder do the chasing" | No reminders are sent, and nothing runs on a schedule to mark loans overdue | "Due dates on every loan"; overdue loans are flagged in the app |
| "One tap, or suggest other dates" | Owner can approve or deny only | "One tap to approve or decline" |
| "Both confirm the hand-off" | The borrower marks pick-up | "The borrower marks it picked up" |
| "Request everything in one go" | Requests are made one tool at a time | "Request a tool straight from the list" |
| "Leave a group any time", FAQ "How do I leave a group?" | I found no leave button; admins can remove members | Drop both lines, keep "remove them if they move away" |
| "Get the starter note" with a QR code | Does not exist | Leave the block out |
| "Web, iPhone and Android", "Is there an app? Yes, for iPhone and Android" | I can't confirm store listings | "Works in any browser and installs on your phone", linking to Install |
| "Free for groups of friends", "it's free" | No pricing exists in the app | Kept as written, since nothing is charged |
| Example brand "Skil" in the scan mock-up | A real brand name | A made-up brand, "Fernhook", after I check it is not a real tool brand (otherwise another invented name) |

Also:
- Example markers: every mock-up with invented names gets a small "Example" caption: Maya's loan tile, the Elm Street cards, the scan card, the groups card and the project checklist.
- The header band uses the soft fade we chose for the app instead of the designs' hard bottom line.
- "Projects" in the footer has no page of its own in the designs; it jumps to the Projects section of How it works.
- Type sizes: the designs use 56px page titles on desktop and 40px below 900px. I'd step down to 34px at 360px so headlines don't break badly.

## Contact
The Contact page is built without a live email link. Where the address would be, it shows a clearly marked gap: "Contact email to come". `support@toolshare.com` is not used anywhere on the public pages. The trust page's "Can't find it? Contact us" links to this page. When you have an address, it becomes a mailto link in one place; a form would need a new backend piece, so it stays out.

## About, Privacy and Terms
- About: short, built only from what is already in your copy (what Borrow Buddy is and who it is for). No team, history, numbers or testimonials.
- Privacy and Terms: each opens with a clear banner, "Draft, not yet reviewed by a lawyer". Privacy describes only what the app actually does: account details, tools, photos, groups and loans you enter; photos analysed by AI to fill in tool details; the hosting's one necessary cookie; and the cookie-free visit statistics that are switched on for the site. Terms keeps to plain statements already in your copy (lending is between members, no insurance). No compliance claims, guarantees or retention promises. Gaps a lawyer must fill (company name, address, governing law) are shown as marked gaps.

## Page titles and descriptions
Each page gets its own title (under 60 characters) and description (under 160), taken from its headline and intro. Limit to know: search engines that run the page see them; link previews in some chat apps read only the site-wide default, which I'll also fix.

## Checks
- A search of the built pages confirming none of the dropped promises, "Skil" or `support@toolshare.com` appear.
- Browser check of all eight pages at 1280px, 390px and 360px: no sideways scroll, nav menu opens and closes by tap and keyboard, every link lands on the right page.
- Measured contrast of at least 4.5:1 for all text, including text over the photo band, and tap targets of at least 44px.
- Signed-in visit to "/" lands on the dashboard; signed-out visit shows Home; the tool photos load signed out.
- A small test for the "/" redirect rule.

## Not included
- Building reminders, leaving a group, date suggestions, request-all or the starter note.
- A sitemap.
- A working contact address or form.
- Changes to Login, Register or Install pages (they keep their current look until restyle step 3).
- Publishing: the live site keeps showing the old pages until you publish.
