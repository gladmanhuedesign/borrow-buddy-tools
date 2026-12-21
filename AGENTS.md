# AGENTS

## Projects and tool types
- The list of standard tool types lives only in the `tool_types` table; edge functions load it with `supabase/functions/_shared/toolTypes.ts` and the app with `useToolTypes`. Why: the scanner, planner and matching must use the exact same list, so never hard-code a copy.
- Matching tools to a project runs in the database (`get_project_tool_matches`), never in the browser and never through the AI. Why: other members' requests and hidden-from-group settings are not readable by the client, and the AI must not receive tool inventories.
- A checklist row's request-driven status is set by database triggers; the client only links `request_id`. Why: one place decides how a row follows its request.
- New AI calls use `@lovable.dev/ai-gateway` (in edge functions as `npm:@lovable.dev/ai-gateway`, types in `supabase/functions/_shared/ai-gateway`). Why: typed model contracts; existing raw-fetch calls stay until deliberately migrated.
- Pure logic shared by an edge function and the app goes in `supabase/functions/_shared/` with no runtime-specific imports and is re-exported from `src/utils`. Why: the app's tests then cover the code the function runs.
- Tests run with Vitest (`bunx vitest run`), files next to the code as `*.test.ts`.

## Tool visibility
- Who can see a tool is decided only by `tool_shared_groups` in the database (used by the `tools` read policy, request creation, `get_group_tools`, `get_tool_visible_groups` and project matching); screens never filter by hide settings themselves. Why: hide settings are readable only by the owner, and one rule must cover web, native and direct links.
- Database rule checks live in `supabase/tests/*.sql` as self-rolling-back scripts.

## Adding tools
- A photographed tool is a row in `tool_drafts` until its owner reviews it, and becomes a tool only through `publish_tool_draft`; nothing writes a half-finished tool into `tools`. Why: drafts must never be seen, searched, matched or requested, and every reader of `tools` then needs no filter.
- How an AI answer is laid over a draft (confidence threshold, never overwriting a filled field, suggested names) lives in `supabase/functions/_shared/draftRules.ts`, re-exported from `src/utils/draftRules.ts`. Why: the function and the review card must agree.
- `analyze-tool-image` gets the tool type list as text in the field description, not as an enum, and drops values not on the list; categories come from `tool_categories`. Why: the model rejects an enum that long, and a hard-coded category list drifts from the table.
- Screens start the flow with `useAddTools()` (`src/components/add-tool/AddToolsSheet.tsx`), and `/tools/add` keeps its place in the address (`batch`, `draft`, `view`). Why: one picker per job, and a refresh returns to the same batch.

## Tool photos
- Screens get a tool's photo only through `useToolPhotos` (rule in `supabase/functions/_shared/stockImage.ts`, re-exported from `src/utils/toolPhoto.ts`); never read `image_url` straight into an image. Why: a tool without its own photo shows its tool type's stand-in, and that rule must be the same on every screen.
- Stand-in photos are made only by the `generate-tool-type-image` edge function, one per tool type, guarded by `claim_stock_image`; never per tool and never from the browser. Why: one generation per type keeps cost bounded.

## Marketing site
- Public marketing pages live in `src/pages/marketing` under `MarketingLayout`, built from the pieces in `src/components/marketing` (`MarketingPage`, `ui.tsx`, `illustrations/`); paths, nav links, FAQs, each page's title and description (`pageMeta`) and the "/" redirect rule live in `src/content/marketing.ts`. Why: one nav, footer and copy source for every public page.
- Public pages use only bundled static images (pointers in `src/assets`), never private storage or signed links, and each sets its head tags in its route file with `head: () => pageHead(...)`. Why: they must work for signed-out visitors and crawlers.

## Styling
- The logo is drawn only by `HasItLogo` (`src/components/brand/HasItLogo.tsx` on the web, `expo/components/paper/HasItLogo.tsx` on the phone); no screen writes the product name as its own logo. Why: the capital I is a drawn glyph, and plain text reads as a lowercase l.
- Colours, shadows and radii come from the theme tokens in `src/styles.css` (Tailwind v4, no `tailwind.config.ts`) (including status tokens `brand`, `danger`, `warning` and their `-soft` backgrounds); components never use raw colour utilities. Why: one visual style across the app.
- Signed-in pages get their title from the shared header: set it with `usePageHeader` (`src/components/layout/page-header-context.ts`) instead of rendering an `<h1>`; `Layout` supplies a per-route default. Why: one header component, one `<h1>` per page.

## Motion
- Animation timings come from `src/utils/motionTimings.ts` (its test caps every one-off moment) and the looks from the `calm-*` classes in `src/styles.css`; moving pieces live in `src/components/motion`, with no animation library. Why: one place keeps every moment inside the time limit, and the single reduced-motion rule there turns all `calm-*` classes into a fade.
- Anything that flies over the page goes through `fly()` and never takes taps; the screen underneath changes first, the animation follows. Why: no animation may block a tap.

## Routing (TanStack Start)
- Each page is a file under `src/routes`; the page component stays in `src/pages`. Public marketing pages sit under `_marketing`, signed-in pages under `_authenticated/_app`. Why: the `_authenticated` layout holds `RequireAuth`, so a page placed there cannot be reached signed out.
- Navigation imports come from `@/lib/router-compat` (`Link`, `Navigate`, `useNavigate`, `useParams`, `useSearchParams`, `useLocation`), not straight from `@tanstack/react-router`. Why: existing call sites use react-router calling conventions, and a bare-string `navigate` on the TanStack import does nothing.
- Pages are rendered on the server first: no `window`, `document` or `localStorage` at module scope. Why: such a module crashes the page before it reaches the browser.
- The five existing edge functions stay on Supabase; new backend logic goes in the app's server (server routes or server functions), which now has the service role key. Why: new edge functions are not created on this stack.

## Phone app (Expo)
- The phone app lives in `expo/` (Expo Router, NativeWind); the Capacitor files stay but are not the phone app. Why: Lovable builds and ships the Expo app; Capacitor was the earlier wrapper.
- The phone app's colours mirror the web theme in `expo/global.css` and `expo/lib/theme.ts`, and its screens are built from `expo/components/paper` (`PaperBand`, `PhotoTile`, `Chip`, `Avatar`). Why: one Paper band look on web and phone.
- A tool's photo on the phone comes only from `pickToolPhoto` in `expo/lib/photos.ts`. Why: same rule as the web (own photo, else the type's stand-in, else "No photo yet").
- The phone reads and writes data only through operations declared in `src/routes/api/public/` (shapes in `src/lib/api-schemas/phone.ts`, loading in `src/lib/phone-api.server.ts`) and called from the generated `expo/lib/api.gen.ts`; its Supabase client is for sign-in only. Why: installed builds keep calling the operations they shipped with, and the database's own rules still decide what each person sees.
- Who may take which step on a borrow request is decided in `src/utils/requestActions.ts` and enforced by the `updateRequest` operation; the phone only shows the steps the backend offers (`can…` fields). Why: the table's own access rule lets both sides change a request.
- A step on a request from the phone is sent only when its Undo time is over (`expo/lib/requests.ts`). Why: status changes notify the other person, and an undone tap must not.
- The approval push is sent by `src/lib/approval-push.server.ts`, reached only through `/api/public/hooks/approval-push`, which a database trigger on `notifications` calls with the notice id and its one-time `push_nonce`; phones register in `push_devices` through the `registerPushDevice` operation. Why: the hook is public, so it sends nothing unless an unused, recent notice matches, and at most once.
