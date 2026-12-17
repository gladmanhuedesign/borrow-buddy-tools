# Moving Borrow Buddy to TanStack Start, explained

Nothing has been changed. This plan explains the move and proposes an order. Approving it means "go ahead with the move"; you would still get one separate confirmation card before it starts.

Sources: Lovable's documentation, Lovable's own migration guide, and this project's code as read today. Where I could not confirm something, it says "Not confirmed".

## In one paragraph

Borrow Buddy keeps its look, pages, data, accounts and photos. What changes is the engine underneath that decides which page to show for which address. Lovable's phone apps are only offered on the newer engine (TanStack Start). The move happens in this project, shows up in the preview only, and your live site stays as it is until you press Publish.

## 1. What changes in this project

- Pages and addresses: every address stays the same. The single file that lists all pages today (App.tsx) is replaced by one small file per page, 31 pages in total. The roughly 41 files that use the old page-switching library keep their code and are pointed at a compatibility layer, so links and navigation are not rewritten by hand.
- Sign-in guard (RequireAuth): kept as it is and placed around each of the 19 signed-in pages. The migration runs two automatic checks that no protected page lost its guard, and stops if one did.
- "/" for signed-in visitors: the rule stays (signed in goes to the dashboard). Likely side effect: the public home page may flash for a moment before the jump, because pages are now prepared on the server, which does not know who is signed in. Not confirmed until seen.
- Page titles and descriptions: the site-wide defaults move into the new setup. The per-page titles on the marketing pages keep working in the browser. Not confirmed: whether the library they use works unchanged with the newer React version; if not, I would move those titles to the new built-in way, which also lets search engines see them without running the page.
- Invite links: in the code the address is /invite/CODE (there is no /join/... address). It stays, and stays public.
- Search parameters: used in one file (the search results page). It keeps working through the compatibility layer.
- Marketing pages: same pages, same shared nav and footer, same bundled photos. They gain from being prepared on the server (faster first view, readable by crawlers).
- Supabase connection: stays the same database, accounts and storage. The connection file gets at most a small safety adjustment. No database changes.
- Edge functions (5): the guide's default is to move functions that only the web app calls into the app itself, and to leave the rest on Supabase. The stand-in photo function has an outside caller (the backfill key), so by that rule it stays. Which of the other four move is decided by reading each one during the migration; I cannot state it in advance. The copies already running on Supabase are not deleted, so the live site keeps working.
- Stand-in photos: the 14 images, their storage and the rules in the database are untouched.
- Also changed, because the new engine requires it: newer React (18 to 19), newer styling engine (Tailwind 3 to 4) and stricter code checking. The Paper band colours, shadows and radii have to be carried over by hand into the new style file.
- "Install to home screen": the offline cache is removed (the guide drops it; the app becomes online-only) and returning visitors are updated automatically after you publish. Not confirmed: whether the Install page still offers "install" afterwards.

## 2. How it is done

- Not one click, and not purely by hand: Lovable's scripts do most of the mechanical work, and I do the rest file by file, then run four checks (it builds, the code check passes, every public page answers, no errors in the preview).
- A large move can pause partway; you then send "continue the migration".
- Draft: no. The documentation says the migration cannot be started from a draft and must run in the main project. Your protection is that the published site does not change until you publish.
- Undo: restore the version from before the migration in version history, or use the revert button under the migration message in chat. That returns the project to today's setup.

## 3. Cost

- Migration: the documentation says most upgrades cost 10 to 35 credits depending on size. This project has 224 files, 31 pages and 5 edge functions. I cannot give a tighter number.
- Fixes you ask for afterwards cost credits as usual.
- Phone app: adding it is normal build usage. The documentation mentions up to 20 free credits once per account for that message until 31 December 2026, not for imported, template or remixed projects. Not confirmed: whether your account and this project qualify.
- Store accounts are paid to Apple (US$99 a year) and Google (US$25 once), per the documentation.

## 4. Why phone apps need it, and how it compares to Capacitor

- Why: the documentation only states the rule (a phone app can be added to a website project only on TanStack Start). From Lovable's phone-app guide: the phone app gets its data through addresses served by the web app's own server, which the current setup does not have.
- What you get: a real iPhone and Android app with its own phone screens, sharing the same data and accounts; a phone preview in the editor, cloud simulators, installs on your own phone; Lovable builds the app and uploads the iPhone build to Apple; camera, photo library, location, haptics, scheduled notifications. Not supported: widgets, Live Activities, watch apps, share extensions.
- What you have today: capacitor.config.ts opens the website inside an app shell (it points at this project's preview address). There are no ios or android folders in the project, and building it needs your own computer with Xcode and Android Studio.
- The difference: the Capacitor shell shows the website; the Lovable phone app is a separate set of screens that has to be built, in Paper band, rather than reused from the web pages.
- Fate of the Capacitor files: the migration guide does not mention Capacitor, so the files and the two documents stay untouched. Not confirmed: whether the shell still works afterwards, and the documentation says nothing about the two living side by side. I would not remove anything without asking. docs/NATIVE_APP_PRD.md would need a revision later, because it describes the phone app talking to the database directly, and Lovable's phone apps go through the web app instead.

## 5. Risks and checks

What could break:
- Look: spacing, borders, shadows, focus rings or button colours shifting with the new styling engine.
- A signed-in page opening without sign-in (guarded by the two automatic checks).
- Returning to the page you wanted after signing in.
- Pages that error when prepared on the server.
- Features behind any edge function that moves: photo scanning when adding a tool, thumbnails, project planning.
- Offline use and "install to home screen".
- Existing tests: the shared test setup is replaced by the new one; the tests next to the code stay and I would run them.

What I check: the four gates above; all 12 public pages at desktop, 390 and 360 width (titles, one heading, images, menu, links); that each signed-in address sends a signed-out visitor to sign-in; the tests.

What you would need to test while signed in, in the preview:
1. Sign in, sign out, register.
2. Open "/" while signed in: you land on the dashboard.
3. Signed out, open a tools page link: after sign-in you land on that page.
4. An invite link, signed out and signed in.
5. Dashboard, My Tools, a tool page, add a tool with a photo (the scan), edit, remove photo.
6. A tool without a photo shows its stand-in; "Add your own photo" appears only for the owner.
7. Search (type, open a result, back), groups, a group page.
8. A request from start to return.
9. Projects: plan, save, request.
10. Profile, settings, help.
11. On your phone: bottom navigation, and the Install page.

## 6. Before starting

- Publish the current version first (recommended, your call). The marketing site is not published yet. Publishing gives you a known-good live version and a clear line in the history. Open gaps that would go live with it: "Contact email to come", and the Privacy and Terms drafts.
- Have about 35 credits available, more for follow-up fixes.
- Do not publish after the migration until your signed-in test is done.

## 7. Before or after restyle step 3

Recommended: migrate first, then step 3, then the phone app.
- The move replaces the styling engine. Pages restyled before it would need a second look afterwards; pages restyled after it are done once.
- Fewer things in flight makes a regression easier to spot.
- The phone app copies Paper band, so it is better built once the web restyle is finished. If the free-credit offer matters to you, the phone app would have to be added before 31 December, ahead of step 3.

## Steps after approval

1. You publish the current version (optional).
2. I start the migration; you confirm on the card.
3. I report what was found, what moved, what stayed, and anything silenced or skipped.
4. You run the signed-in test list; I fix what you find.
5. You publish.
6. Restyle step 3, then the phone app, each as its own request.

## Technical details

- Routes: file-based under src/routes with a root file holding the providers; MarketingLayout, RequireAuth and Layout become layout routes; NotFound becomes the root's not-found view.
- Imports of react-router-dom are redirected to src/lib/router-compat.tsx (Link, NavLink, Navigate, Outlet, useNavigate, useLocation, useParams, useSearchParams).
- index.html, main.tsx, App.tsx, tailwind.config.ts, postcss config and src/index.css are removed; tokens are re-applied in src/styles.css; vite.config.ts is replaced and vite-plugin-pwa dropped, with a kill-switch file at /sw.js.
- TypeScript goes to strict (today strictNullChecks is off); errors are fixed, not silenced.
- Edge functions are classified in .lovable/migrate-to-tanstack/; deployed functions are not deleted. supabase/migrations is untouched.
- AGENTS.md rules on routes, head tags (PageMeta), styling tokens and shared edge-function code would be updated to match, and the memory line "Native mobile app deployed via Capacitor" only if you later decide to replace the shell.
