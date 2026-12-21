# Rename to HasIt, new logo and icons

Nothing is built or published until you approve. Publishing stays off afterwards too, until you ask.

## 1. Rename "Borrow Buddy" to "HasIt"

Every user-facing occurrence becomes "HasIt" (one word, capital H and I). Sentences are reworded only where the name sits in them; meaning stays the same.

Where the tagline "Know who has it" goes:
- Marketing home: the main heading changes from "Know what you own, and who has it." to "Know who has it." The line above it and the paragraph below stay.
- Browser title: "HasIt — Know who has it" (site default and the home page).
- Meta description and social share text: start with "Know who has it." followed by the existing sentence.
- Footer line under the logo.

Web app and marketing (59 occurrences):
- Header, default page title, sign-in and register screens, Help, Install
- Marketing nav and footer, Home, How it works, Communities, Trust and safety (including FAQ answers), About, Contact
- Privacy and Terms drafts. The "not yet reviewed by a lawyer" note and all marked gaps stay.
- Page titles and descriptions for all eight public pages, Open Graph and Twitter tags, the home-screen title
- Install manifest: name "HasIt", short name "HasIt", description "Know who has it"

Phone app:
- App name in `expo/app.json` becomes "HasIt"
- Sign-in screen text
- Store listing text (title "HasIt: Tool Sharing", descriptions)

Left unchanged on purpose:
- iOS bundle identifier, Android package, Expo slug and scheme
- Project URL and domains (`borrow-buddy-tools.lovable.app`)
- Database, tables, storage buckets, edge functions, env vars
- The old Capacitor settings (`appName: 'borrow-buddy-tools'`), kept untouched as agreed earlier

Contact keeps its "Contact email to come" gap. One finding: the Help page inside the app still shows `support@toolshare.com`. I will replace it with the same "Contact email to come" gap.

### Remaining "Borrow Buddy" / "BorrowBuddy" strings after the change

All in documents, none shown to users. Tell me if you want any of these renamed too.

| File | What it says | Planned |
|---|---|---|
| `docs/PRD.md` (2) | "BorrowBuddy" title and overview | Rename to HasIt |
| `docs/DATABASE_SCHEMA.md` (2) | "BorrowBuddy" title and overview | Rename to HasIt |
| `docs/NATIVE_APP_PRD.md` (2 of 4) | Title and overview | Rename to HasIt |
| `docs/NATIVE_APP_PRD.md` (2 of 4) | `borrowbuddy://reset-password` link scheme | Keep (identifier) |
| `docs/NATIVE_APP_SETUP.md` (5) | Old Capacitor guide, "BorrowBuddy" app name in its settings | Keep (describes the old, untouched setup) |
| `.lovable/plan/…` (2 files, 3) | Earlier approved plans, kept as history | Keep |
| `capacitor.config.ts` | `borrow-buddy-tools` | Keep (identifier) |
| Project URL | `borrow-buddy-tools.lovable.app` | Keep |

After building I will run the search again and give you the final list.

## 2. Logo

- Store `hasit-mark.svg` and `hasit-mark-on-dark.svg` in the project as drawn, without changes.
- New `HasItLogo` component for the website: mark on the left, then "HasIt" in Plus Jakarta Sans 800, letter-spacing -0.025em.
  - The capital I is an inline SVG in the current text colour: stem 0.17em wide and 0.715em tall on the baseline, top and bottom bars 0.40em wide and 0.12em thick with about 0.03em corner rounding, margins 0.05em left and 0.035em right. All measurements in em, so it scales with the size.
  - `aria-label="HasIt"`, with the letters and SVG hidden from screen readers so it is read once.
  - Props: `size` and `tone` (`light` uses the green mark with ink text, `dark` uses the light green mark with white text).
- A matching `HasItLogo` for the phone app with the same proportions.
- Replaces the current logo in:
  - the signed-in app header (wrench icon plus text)
  - the marketing nav (dark square with a wrench) and footer (plain text)
  - web Sign in and Register (wrench icon plus text)
  - the phone Sign in screen (plain text)
- The old wrench logo mark is removed. The larger wrench drawings used as page decoration on marketing pages stay; they are illustrations, not the logo.
- The dark version has no placement yet, because the header, nav, footer and sign-in screens are all light. It is ready for dark surfaces.

## 3. Icons

Web:
- `favicon.svg` as the main icon, `favicon-32.png` as fallback. The old `favicon.ico` is removed.
- `apple-touch-icon.png` (180px) replaces the current home-screen icon.
- `icon-512.png` in the install manifest. The manifest also needs a 192px entry, which I will make by shrinking `icon-512.png`. The old `pwa-192x192.png` and `pwa-512x512.png` are removed.
- Theme colour `#1F2A24` in the page head and the manifest. On phones this makes the browser bar dark above the light page.
- `icon-512.png` has transparent corners, so the "maskable" entry is dropped. Android would otherwise crop it. If you have a full-bleed version, send it and I will add it.

Phone app:
- `icon-1024.png` becomes the app icon, used as supplied.
- `splash-mark.png` centred on `#1F2A24` as the splash screen. This needs the Expo splash screen package added.
- The gradient appears only inside the icon file. Nothing in the UI uses it.

## 4. Greens

Both stay: `#2F7D5B` on light, `#5FBF92` on dark. Greens that do not match today:

| Where | Green now | Proposed |
|---|---|---|
| Web links, "success" badges, small labels (`brand-strong`) | `#22573F`, a darker green you approved earlier for links | Keep, unless you want links in `#2F7D5B` |
| Hover on green buttons | `#22573F` | Keep (hover shade) |
| Soft green chip backgrounds | `#CFE3D8` and a paler tint | Keep (backgrounds, not accents) |
| Phone app dark palette | `#6FC49C` | Change to `#5FBF92`. Not visible today, the phone app is fixed light |
| Requests list and Request details: approved and picked-up text | Tailwind `green-600` | Change to brand green |
| Group page: one green button | Tailwind `green-600/700` | Change to brand green |
| Search results and two older dashboard lists: status chips | Tailwind `green-100/800` | Change to the soft brand chip |
| Avatar colour set | Tailwind `green-500` among other colours | Keep (identity colours, not brand) |

The web has no dark theme, so `#5FBF92` enters the web theme as a new token used by the logo's dark version.

## What I can't do, or that needs you

- **The phone icon, splash and name need a new native build.** They do not arrive with a normal app refresh. Quick view picks them up on its next build; an installed or TestFlight app only after a new **Upload to TestFlight**.
- A home-screen web app already installed on a phone keeps its old name and icon until it is removed and added again.
- The name shown in App Store Connect is set there by you; the store listing text here only fills the draft.
- The splash can only be checked in Quick view by me, not on a real phone.
- Not publishing. The live website keeps the old name until you publish.

## Technical details

Files changed:
- New: `src/components/brand/HasItLogo.tsx`, `expo/components/paper/HasItLogo.tsx`, `src/assets/hasit-mark.svg`, `src/assets/hasit-mark-on-dark.svg`, `public/favicon.svg`, `public/favicon-32.png`, `public/apple-touch-icon.png`, `public/icon-512.png`, `public/icon-192.png`, `expo/assets/splash-mark.png`, phone copies of the two marks
- Replaced: `expo/assets/icon.png`
- Removed: `public/favicon.ico`, `public/pwa-192x192.png`, `public/pwa-512x512.png`, `LogoMark` in `src/components/marketing/illustrations/index.tsx`
- Head and manifest: `src/routes/__root.tsx` (title, descriptions, icon links, theme-color), `public/manifest.webmanifest`
- Copy: `src/content/marketing.ts`, `src/pages/marketing/{Home,HowItWorks,TrustAndSafety,About,Contact,Privacy,Terms}.tsx`, `src/components/marketing/{MarketingNav,MarketingFooter,Legal}.tsx`, `src/components/layout/{TopHeader,Layout}.tsx`, `src/pages/auth/{Login,Register}.tsx`, `src/pages/{Help,Install}.tsx`
- Phone: `expo/app.json` (name, icon, splash plugin with `backgroundColor: "#1F2A24"`), `expo/package.json` (`expo-splash-screen` via `bunx expo install`), `expo/app/sign-in.tsx`, `expo/store.config.json`, `expo/lib/theme.ts` and `expo/global.css` (dark brand value, one comment)
- Greens: `src/styles.css` (new on-dark token), `src/pages/requests/{Requests,RequestDetail}.tsx`, `src/pages/groups/GroupDetail.tsx`, `src/pages/SearchResults.tsx`, `src/components/dashboard/{ActiveLendingList,ActiveBorrowingList}.tsx`
- Docs: `docs/PRD.md`, `docs/DATABASE_SCHEMA.md`, `docs/NATIVE_APP_PRD.md`

Checks after building: search for the old name, the web header, marketing nav, footer and sign-in at desktop and phone width, the I glyph at small and large sizes, the favicon and manifest responses, and the phone sign-in screen in Quick view.

## Credit estimate

About 5 to 8 credits. This is an estimate based on earlier requests of similar size in this chat (adding the phone tabs cost 4.8); the real cost depends on how many fixes the checks turn up. Planning this has used about 1 credit so far.
