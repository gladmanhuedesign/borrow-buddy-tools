# Restyle the web app to "Paper band"

Visual change only. No changes to data, behaviour, routes, the meaning of any text, or the database.

## What I found in the current app

- The app is forced into a dark theme at start-up, with glass/blur surfaces and a fixed gradient background. Paper band is light, so the forced dark mode goes and there is one light theme.
- The top bar is sticky and holds: logo, Dashboard / My Tools / Groups / Projects / Requests, search, notifications bell, avatar menu. The phone bottom bar has Home, Tools, Groups, Projects, Requests.
- Every page draws its own title (22 pages, mostly 24px bold). The dashboard title is "Welcome, {name}!".
- Tool tiles (My Tools, search, dashboard) are 320px photo tiles with a dark gradient and white text on the photo.
- About 90 hard-coded colours (greens, reds, ambers, white/black) sit in 14 files, mostly request and dashboard status labels.
- The uploaded photo is 1800×950 and 277 KB.
- The phone/browser bar colour is set to black in two places.

## Step 1 — Theme, font, header, navigation, dashboard

Files: `index.html`, `src/index.css`, `tailwind.config.ts`, `src/main.tsx`, `vite.config.ts` (bar colour only), `src/components/layout/Layout.tsx`, `TopHeader.tsx` (becomes the nav row), `MobileNavigation.tsx`, new `src/components/layout/PageHeader.tsx`, new `src/assets/workshop-header.jpg.asset.json`, `src/components/ui/button.tsx`, `card.tsx`, `badge.tsx`, `input.tsx`, `dialog.tsx`, `dropdown-menu.tsx`, `sonner.tsx`, `src/pages/Dashboard.tsx`, `src/components/dashboard/*`, `NotificationDropdown.tsx`, `NotificationItem.tsx`, `SearchInput.tsx`, `MobileSearchDialog.tsx`.

- Tokens: page #F6F7F3, ink #1F2A24, secondary text #5A6660, muted #E9EEE8, white cards, accent green #2F7D5B and link green #22573F, danger #A1251B on #FDE4E1, pending #7A4F00 on #FFF4D6, header background #FBFBF8 and border #E3E7E2, the two card shadows, card radius 26px, button radius 16px. All as theme variables.
- Font: Plus Jakarta Sans 400–800 replaces Inter.
- Shared header exactly as specified (photo texture, filter, opacity, multiply, left-to-right overlay, bottom border), about 300px on the dashboard and 230px elsewhere, content starting 28px below. Photo recompressed to roughly 150 KB and stored as a project asset, empty alt.
- Nav: white pill with Home, My Tools, Projects, Groups, Requests; active link is a dark pill. Right side: search, notifications bell, green "Snap a tool" pill to the existing Add Tool page, avatar menu.
- Phone: bottom bar kept with the same five items, restyled white with a dark active pill; header shows logo, search, bell, menu.
- Buttons 44–48px tall, dark primary; pill status chips in the new status colours; green focus ring on every control.
- Dashboard: kicker is the weekday and date, title stays "Welcome, {name}!", existing subtitle line moves into the header. Sections become white cards.

After step 1 the other pages already have the new colours, font, nav and header (with the section name as title), because those are shared. Their own layouts are tidied in steps 2 and 3, so between steps they will look half-finished and show their old title below the header.

## Step 2 — Tools

Files: `src/pages/tools/Tools.tsx`, `ToolDetail.tsx`, `AddTool.tsx`, `EditTool.tsx`, `src/components/tools/*` (ToolSection, ToolHistory, RequestToolDialog, ToolTypeSelect, FormattedDescription), new shared `src/components/tools/ToolTile.tsx`.

- One shared tool tile used by My Tools now and by search, group and dashboard lists in step 3: photo fills the card, small white chips for status and owner on the photo, name and summary on a white strip below instead of white text over a dark gradient.
- Tool page: tool name becomes the header title, brand/type the kicker; photo in a large elevated card; sections as white cards; Safety tips keeps a warning look in the pending colours.
- Add / Edit tool: form in white cards, scan area restyled; header title "Add a New Tool" / "Edit Tool".

## Step 3 — Everything else

Files: `src/pages/projects/*`, `src/components/projects/ProjectForm.tsx`, `src/pages/groups/*`, `src/components/groups/*`, `src/pages/SearchResults.tsx`, `src/pages/requests/*`, `Profile.tsx`, `Settings.tsx`, `Help.tsx`, `NotFound.tsx`, `Install.tsx`, `Index.tsx`, `src/pages/auth/Login.tsx`, `Register.tsx`, `JoinGroup.tsx`.

- Titles move into the header on every page; kicker is the section name (e.g. "Projects" above a project's name).
- Request and project status labels switch from hard-coded colours to the status tokens.
- Login, Register and Join Group use the header without the nav, with the form in a white card below.
- The public landing page and Install page get the new colours, font, cards and buttons; the landing page keeps its own top section, without the app nav.
- Final sweep: no hard-coded colours, glass or blur classes left.

## What will look different beyond colours

- Light theme instead of dark; no blur or glass anywhere.
- The top bar no longer sticks while scrolling; it is part of the header band and scrolls away. The phone bottom bar stays fixed.
- Page titles and their one-line subtitles move up into the header. Buttons that sat beside a title ("Add Tool", "Create Group", "New project") move to the top right of the content, just under the header.
- Tool tiles: text moves off the photo onto a white strip, so the photo area is a little shorter at the same 320px height.
- Larger corner radius on cards and taller buttons, so dense lists (requests, checklist rows) get slightly taller.
- On phones, titles are 30–32px and the header about 200px (dashboard) / 170px (inner pages); 38–48px does not fit long tool or project names on a small screen. Long titles wrap to two lines at most, then truncate.
- Toast messages follow the light theme.
- The phone/browser bar colour changes from black to the header colour. The installed phone app shares this code, so it changes too.

## Choices I made where the brief and "no behaviour change" pull apart

- **Requests stays in the nav** as a fifth link. Your list had four; dropping it would leave Requests reachable only from the phone bar and dashboard.
- **Search and the notifications bell stay**, on the right next to "Snap a tool".
- **"My Tools" keeps its name** rather than "Shed", since copy stays the same. One word to change if you prefer Shed.
- **"Snap a tool" opens the existing Add Tool page** as it is today; it does not auto-open the camera.

## Accessibility

- Checked pairs: ink on page 13.6:1, secondary text on page 5.5:1 and on muted 5.1:1, white on accent green 5.0:1, danger pair 6.2:1, pending pair above 6:1.
- Kicker and title sit over the 92%-opaque end of the overlay; I will measure contrast on the rendered header, not just the flat colour.
- Focus: 2px green ring with offset on every interactive element, including nav pills and tiles.
- Touch targets: nav links, chips that act as buttons, icon buttons and the phone bar items at least 44px.

## Technical details

- `--primary` becomes ink, `--secondary`/`--muted`/`--accent` the muted surface, new `--brand`, `--brand-strong`, `--danger`/`--danger-soft`, `--warning`/`--warning-soft`, `--header`, `--header-border`, `--shadow-card`, `--shadow-elevated`, `--radius-card`. The `.dark` block, `.glass*` utilities, gradient body backgrounds and `surface-1..3` are removed once nothing uses them (step 3); until then `surface-*` map to muted.
- `document.documentElement.classList.add('dark')` is removed from `main.tsx`; `sonner.tsx` is pinned to the light theme.
- Header content is set per page with a small `usePageHeader({ kicker, title, subtitle })` hook backed by a context in `Layout`; the default comes from the route, so every page has a header from step 1. Auth pages render `PageHeader` directly with `showNav={false}`.
- Photo: resized to 1600px wide, JPEG quality ~70, uploaded with the assets tool; rendered as an `<img alt="">` with `aria-hidden`.
- Each step ends with a browser check at desktop and phone widths; signed-in screens can only be checked if a session is available, otherwise I will say which screens I could not see.
- Project memory already updated: Paper band replaces the dark glass rules.
