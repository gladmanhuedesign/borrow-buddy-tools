# Add tools from a phone, with calm motion

Nothing is built or published until you approve. Order: Phase A1, A2, then B. The website is published only when you say so.

## What I found in the current add-tool screen (beyond your list)

- The AI is given a category list that does not match your categories (it offers "Garden & Outdoor", "Ladders & Scaffolding", "Safety Equipment"; yours are Garden, Electronics, Kitchen, Sports Equipment and so on). So the category often comes back empty and blocks saving. The plan fixes this by giving the AI your real list.
- The screen asks for Condition but never saves it. The plan saves it.
- Nothing in the app calls `batch-analyze-tools`; it only fills brand and power on older tools. It stays unchanged.

## Phases

**Phase A1: backend + website flow** (phone-sized and desktop, same screens)
1. "Snap a tool" (header, dashboard, My Tools, group page) opens the "Add tools" sheet: Take photos / Choose from photos (up to 20) / Add without a photo. Each choice has its own picker, so the shared-input bug goes away.
2. Take photos: opens the phone's camera, returns to the tray after each shot, each shot shows spinner then check, button "Done · 3".
3. Each photo is shrunk to about 1600 px and turned into JPEG on the device, uploaded, saved as a draft, then checked. Three are checked at once; "Start reviewing · 3 ready" appears with the first result.
4. Review one tool at a time: "Tool 1 of 5", progress segments, Retake, Skip, "AI filled · 94% sure", sparkles on AI-filled fields, chips for Condition (New, Excellent, Good, Fair, Worn) and Power, collapsed sections, "Who can see it: All 3 groups · Change", "Save & next".
5. Low confidence: amber flag, empty name, 2–3 names to tap.
6. Done screen: "4 tools added", skipped ones listed as drafts, Add more / See my tools.
7. One photo goes straight to the review card with skeleton fields; anything you typed is never overwritten.
8. My Tools gets a "Drafts" row; a draft opens the review card. Drafts stay until you delete them; nothing is cleaned up automatically.
9. Fixed along the way: the AI gets your real category list, and Condition is saved.

**Phase A2: website motion** for all six moments.

**Phase B: phone app (Expo)**
1. The same add-tool flow with the native camera and photo library, and drafts in My Tools.
2. Requesting a tool from the phone: a "Request" button on another person's tool page, with dates and an optional note, following the same visibility rule as the website.
3. Messages on a request: a request page with its messages and a box to write one.
4. All six motion moments with haptics, including "Request sent" and "Request approved" (Add to calendar / Message, which opens the request's messages).
5. The phone stops falling back to the old long description when a tool has no short one, to match the website.

## Drafts (agreed)

A separate `tool_drafts` table, not a status on `tools`.

Why: requests, search, group pages, the new-tools feed and project matching all read `tools`. A draft that is never in that table cannot be seen, searched, matched or requested by anyone, with no filter to forget. A status column would need every one of those places changed, including your own "owned" matches in Projects.

Saving a reviewed draft moves it into `tools` in one step (tool, hidden-group settings, draft removed together), so a half-saved tool cannot happen.

Draft photos go into the existing tool photo storage under your own folder. As with tool photos today, that storage is public: someone with the exact link could open a photo, but nothing lists or links to it.

## AI: your question

Yes, `analyze-tool-image` can return alternatives. Changes to it:
- returns 2–3 alternative names, each with its tool type where one fits
- uses your real categories
- when given a draft, checks the draft is yours and writes the answer into it, so a result is kept even if the page is closed mid-check

Threshold (agreed): **below 70** shows the amber flag and leaves the name empty; 70 and above shows "AI filled · N% sure". A missing tool type is also marked amber on its own field. The score is the model's own estimate, not a measured accuracy, so it is stored on each draft and the threshold can be adjusted after real use.

The AI answers once, not word by word. The chips and typed-in text are a reveal of that one answer.

## What I can't do, or that differs from the boards

- **Website camera:** a browser photo input cannot stay open; each shot opens the camera and comes back to the tray, as you described. Only the phone app has the always-open camera.
- **Pickup line:** date only, "pick up Sat 10 Jan", as agreed.
- **"Elm Street · 2 houses down":** there are no addresses in the app; the board line is left out.
- **Fields fill in:** about 0.2s apart so the whole reveal fits in 1.2s, as agreed.
- **Amber:** #B7791F for icons and borders, the existing darker amber for words, as agreed.
- **Add to calendar on the phone:** it opens the phone's share sheet with a calendar file, so no calendar permission is needed.
- **Testing:** I can't sign in as you, and I can't try a real iPhone camera or a real HEIC photo. I'll check with sample data in the browser and Quick view; your signed-in run is the real test.
- **New native build:** the camera and photo library are native parts. Phase B needs a rebuild of the phone app (up to about 15 minutes) and a fresh Upload to TestFlight, and the website must be published first so the app can reach the new draft operations.

## Technical details

**Migration** (plus `supabase/tests/tool_drafts.sql`)
```text
tool_drafts
  id, owner_id (not null, default auth.uid()), batch_id, position
  image_path
  status: checking | ready | unsure | failed | skipped
  name, brand, tool_type -> tool_types, category_id -> tool_categories,
  condition, power_source, short_description, common_uses,
  how_to_use, common_projects, safety_tips
  ai_confidence, ai_alternatives (jsonb), ai_filled (text[])
  hidden_group_ids (uuid[])
  created_at, updated_at (+ trigger)
grants: authenticated, service_role (no anon)
RLS: one policy, owner_id = auth.uid(), for read/insert/update/delete
publish_tool_draft(draft_id) -> tool id   (runs as the caller, one transaction)
```
No change to `tools`, its policies, `tool_shared_groups` or matching.

**Backend files**
- `supabase/functions/analyze-tool-image/index.ts` (alternatives, categories from the table, optional `draft_id`; raw gateway call kept)
- `supabase/functions/_shared/draftRules.ts`: threshold, "never overwrite typed fields" merge; re-exported from `src/utils/draftRules.ts` with tests
- unchanged: `batch-analyze-tools`, `generate-thumbnails` (still called after a save), `generate-tool-type-image`, `plan-project`

**Website files (A1)**
- `src/pages/tools/AddTool.tsx` rewritten as a thin shell; route unchanged
- new `src/components/add-tool/`: `AddToolsSheet`, `ShotTray`, `CheckingQueue`, `ReviewCard`, `UnsureFlag`, `VisibilityPicker`, `DoneScreen`
- new `src/hooks/useToolDrafts.ts`, `src/utils/preparePhoto.ts`, `src/utils/analysisQueue.ts` (3 at once, retry on rate limit), each with a test
- `src/types/toolDraft.ts`, `src/pages/tools/Tools.tsx` (Drafts row), `TopHeader.tsx`, `QuickActions.tsx`, `GroupDetail.tsx` (open the sheet)
- `src/styles.css`: amber icon/border token #B7791F and soft #FBF1DE; amber text keeps the existing darker token

**Website files (A2)**
- new `src/components/motion/` (scan line, field reveal, fly-to, check draw, ring burst), keyframes in `src/styles.css`, one reduced-motion switch that turns all of it into fades
- `RequestToolDialog.tsx`, `ToolDetail.tsx` (request sent), `Requests.tsx`, `RequestDetail.tsx` (approved, with Add to calendar as a calendar file and Message linking to the request's messages)

**Phone files (B)**
- operations in `src/routes/api/public/`: `tool-drafts.ts`, `tool-drafts.$id.ts`, `tool-drafts.$id.analyze.ts`, `tool-drafts.$id.publish.ts`, `tool-options.ts`, a create step added to `requests.ts`, `requests.$id.messages.ts` (read, send, mark read); shapes in `src/lib/api-schemas/phone.ts`, loading in `src/lib/phone-api.server.ts`; existing operations keep their shapes, so installed builds are unaffected; the long-description fallback is removed in `phone-api.server.ts`
- `expo/app/add-tool/`: `camera.tsx`, `checking.tsx`, `review.tsx`, `done.tsx`; the sheet opens from the tab bar's action button
- `expo/components/add-tool/*`, `expo/components/motion/*`, `expo/lib/drafts.ts`, `expo/lib/prepare-photo.ts`
- `expo/app/tool/[id].tsx` (Request button and dates sheet, request sent), new `expo/app/request/[id].tsx` (details, messages, approved moment), `expo/components/requests/*`, `expo/lib/calendar-file.ts`
- request creation relies on the database's existing rule (`can_request_tool`) and its notification triggers; no new database change for it
- `expo/app/(tabs)/tools.tsx` (drafts), `expo/app/(tabs)/requests.tsx` (rows open the request page), `expo/app.json` (camera and photo permission texts)

**Packages**
- Website: `heic-to`, loaded only when a browser cannot read a HEIC photo itself. No animation library: CSS and the browser's own animation API.
- Phone: `expo-camera`, `expo-image-picker`, `expo-image-manipulator` (native, need the rebuild), `expo-sharing` for the calendar file. Already installed: `expo-haptics`, `react-native-reanimated`, `react-native-svg`.

## Credit estimate

Estimates only, based on earlier work in this chat (adding the phone tabs cost 4.8); the real cost depends on what the checks turn up.
- Phase A1: about 10 to 15
- Phase A2: about 5 to 8
- Phase B: about 18 to 26 (add-tool flow and motion about 12 to 18, requesting and messages about 6 to 8)
- AI checks while I test: under 1
