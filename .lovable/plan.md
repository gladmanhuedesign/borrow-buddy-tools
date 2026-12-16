# Stand-in photos for tools without a photo

## What you get
A tool with no photo of its own shows a typical photo of that kind of tool instead of the grey "No photo yet" tile. There is one stand-in per tool type, made once and reused. The owner sees an "Add your own photo" button; a real photo always wins.

## What I found (checked today)
- 18 tools, all 18 have their own photo and a tool type. Nothing shows a stand-in on day one; the feature starts to matter when someone adds a tool without a photo (the Add tool form already allows that).
- 14 of the 162 tool types are in use. `tool_types` has only `slug`, `label`, `sort_order`.
- The existing `tool-images` storage bucket lets any signed-in user replace or delete any file in it. Stand-ins therefore go in their own bucket that no user can write to.
- The app has no admin role today.
- Tool photos are shown in more places than the shared tile: search results, the search dropdown, the group page, the new-tools feed, the request page and three older dashboard lists each draw the photo themselves.

## Build order

1. Database
   - `tool_types` gets: `stock_image_path` (text, empty until ready), `stock_image_status` (none / generating / ready / failed), `stock_image_started_at`, `stock_image_attempts`.
   - A small table `stock_image_requests` (user, tool type, time) used only for the rate limit; no one can read it from the app.
   - A database function that claims a type for generation in one atomic step: it succeeds only if the type exists, has no stand-in, is not already being generated (a claim older than 10 minutes counts as abandoned), and has failed fewer than 3 times. This is the duplicate guard: two people opening the same tool at the same moment produce one image.
   - Users can still only read `tool_types`; only the backend function writes the new columns.

2. Storage
   - New public bucket `tool-type-images`, readable by everyone, writable only by the backend (no upload, update or delete rules for users). Public rather than signed links: the images are generic, contain nothing private, cache well, and the native app can use the same plain URL.
   - One file per type: `<slug>.webp`.

3. Backend function `generate-tool-type-image`
   - Input: one tool type slug. Sign-in required.
   - Refuses unless: the slug exists; the caller can see at least one tool of that type that has no photo (same visibility rule as everywhere else, so nobody can sweep through all 162 types); the caller is under the rate limit; the claim in step 1 succeeds.
   - Rate limit: 5 generations per user per hour and 30 per day across the whole app. Trade-off to know: the backend has no built-in rate limiting, so this is a simple counter in the database. It is good enough to cap cost, not a defence against a determined attacker. Approving the plan means you accept that.
   - Makes the image with the Lovable AI Gateway's default image model (`openai/gpt-image-2.5-sunburst`) using your style prompt with the type's label filled in: realistic product photo of a typical <label>, generic, no brand names, logos or readable text, light plain workshop bench, soft natural light, 3/4 view, centred, filling most of the frame, landscape about 4:3.
   - Saves it as WebP (JPEG if the model cannot output WebP) aimed at 100–150 KB, then marks the type ready with its path. On failure the type is marked failed and can be retried, up to 3 attempts.
   - The request is never cut short by a timer; a generation that started always runs to the end.

4. One-off backfill
   - The same function gets a second entrance protected by a private key stored in the project's secrets (there is no admin role to hang an admin button on). I call it once per type from here for the types in use, one at a time, and report the result. No button in the app, nothing automatic for the other 148 types.
   - First I generate one image, show it to you and read its real cost from the usage log; the other 13 follow only after that.

5. App
   - One helper decides which photo to show: own photo, else the type's stand-in if ready, else nothing (grey tile). Tools with no type keep the grey tile.
   - The existing tool-type list hook also loads the stand-in path, so screens need no extra requests.
   - When a tool without a photo is on screen and its type has no stand-in, the app asks the backend once for that type per session and keeps the grey tile until the image is ready, then swaps it in.
   - Screens touched: My Tools, dashboard "Who has what" tiles, tool page, search results, search dropdown, group page, new-tools feed, request page, and the older dashboard lists (pending actions, lending, borrowing). No "example" label.
   - Owner nudge: "Add your own photo" button on the owner's tool page (under the photo) and on their My Tools tile, linking to the existing Edit tool page. Shown only to the owner and only while the tool has no photo of its own; also shown when the tile is still grey.
   - Uploading a photo saves it on the tool as today, so it replaces the stand-in immediately.

6. Tests and checks
   - Unit test for the photo choice (own photo wins; stand-in only when ready; no type → none).
   - Database check script for the claim: second claim on the same type is refused; unknown slug is refused; a stale claim can be retaken; three failures stop retries.
   - Browser check at desktop and phone width with a photo-less tool.

7. Docs
   - `docs/DATABASE_SCHEMA.md`: new columns, table, bucket and function.
   - `docs/NATIVE_APP_PRD.md`: same rule and the same public stand-in URL (`tool-type-images/<slug>.webp`), including the owner nudge and the lazy trigger.

## Cost
- The image model is billed by image output size at 0.00012 credits per output unit (read from the gateway's price list today). The price list does not state a flat per-image figure for this model, and I have not generated a test image yet, so I can't give a verified per-image number now. Step 4 measures it on the first image before the rest run.
- Backfill: 14 images (the 14 types in use), so 14 × that measured figure. Because all 18 tools already have photos, none of these would be displayed today; the backfill only saves the first viewer a wait later. You can skip it and let images appear on demand.
- Worst case if every type is ever needed: 162 images, once.
- Ongoing: nothing per view; one image the first time a type is needed.

## Not included
- No admin role or admin screen.
- No regenerate button for a stand-in you dislike (I can replace a single image on request).
- No change to how real photos are uploaded or stored, and no tightening of the existing `tool-images` bucket rules (worth doing separately).

## Technical details
- Claim: `UPDATE tool_types SET stock_image_status='generating', stock_image_started_at=now(), stock_image_attempts=stock_image_attempts+1 WHERE slug=$1 AND stock_image_path IS NULL AND stock_image_attempts<3 AND (stock_image_status IN ('none','failed') OR stock_image_started_at < now()-interval '10 minutes') RETURNING slug`, wrapped in a security definer function callable only by the service role.
- Eligibility check: security definer function using `can_view_tool` over `tools WHERE tool_type=$1 AND image_url IS NULL`, called with the user's token.
- Edge function: JWT validated in code, Zod body, `generateImage` from `npm:@lovable.dev/ai-gateway` with types regenerated into `supabase/functions/_shared/ai-gateway` for the image model; size and output format chosen from the model's typed contract; upload with the service role; no abort timers; `GatewayError` handled (402/429 leave the type retryable without counting as a failed attempt).
- Backfill entrance: header checked against a generated secret (`STOCK_IMAGE_BACKFILL_KEY`); skips the per-user limit and the eligibility check, keeps the claim guard.
- Client: `useToolTypes` selects `stock_image_path, stock_image_status`; `src/utils/toolPhoto.ts` (`toolPhotoUrl`) builds the public URL; a `useEnsureStockImage(slug)` hook invokes the function once per slug per session and invalidates the `tool-types` query when it returns.
- AGENTS.md: one rule that screens get a tool's photo only through the shared helper.
