# Add tools from a phone: Phase A1 (backend + website flow)

This build is Phase A1 only. Nothing is built until you approve, and nothing is published.

## What gets built

The new add-tool flow on the website, at phone size and on desktop with the same screens.

1. "Snap a tool" (header, dashboard, My Tools, group page) opens the "Add tools" sheet: Take photos / Choose from photos (up to 20) / Add without a photo. Each choice has its own picker, so the shared-input bug goes away.
2. Take photos: opens the phone's camera, returns to the tray after each shot, each shot shows a spinner then a check, button "Done · 3".
3. Each photo is shrunk to about 1600 px and turned into JPEG on the device, uploaded, saved as a draft, then checked. Three are checked at once; "Start reviewing · 3 ready" appears with the first result.
4. Review one tool at a time: "Tool 1 of 5", progress segments, Retake, Skip, "AI filled · 94% sure", sparkles on AI-filled fields, chips for Condition (New, Excellent, Good, Fair, Worn) and Power, collapsed sections, "Who can see it: All 3 groups · Change", "Save & next".
5. Low confidence: amber flag, empty name, 2–3 names to tap.
6. Done screen: "4 tools added", skipped ones listed as drafts, Add more / See my tools.
7. One photo goes straight to the review card with skeleton fields; anything you typed is never overwritten.
8. My Tools gets a "Drafts" row; a draft opens the review card and can be deleted. Drafts stay until you delete them; nothing is cleaned up automatically.
9. Two fixes in the current screen:
   - The AI is given a category list that does not match yours (it offers "Garden & Outdoor", "Ladders & Scaffolding", "Safety Equipment"; yours are Garden, Electronics, Kitchen, Sports Equipment and so on), so the category often comes back empty and blocks saving. The AI gets your real list.
   - Condition is asked for but never saved. It is saved.

In this phase the screens use plain states (spinner, skeleton, simple fades). The crafted motion is Phase A2, listed under "Later".

## Drafts (agreed)

A separate `tool_drafts` table, not a status on `tools`.

Why: requests, search, group pages, the new-tools feed and project matching all read `tools`. A draft that is never in that table cannot be seen, searched, matched or requested by anyone, with no filter to forget.

Saving a reviewed draft moves it into `tools` in one step (tool, hidden-group settings, draft removed together), so a half-saved tool cannot happen.

Draft photos go into the existing tool photo storage under your own folder. As with tool photos today, that storage is public: someone with the exact link could open a photo, but nothing lists or links to it.

## AI

`analyze-tool-image` changes:
- returns 2–3 alternative names, each with its tool type where one fits
- uses your real categories
- when given a draft, checks the draft is yours and writes the answer into it, so a result is kept even if the page is closed mid-check

Threshold (agreed): **below 70** shows the amber flag and leaves the name empty; 70 and above shows "AI filled · N% sure". A missing tool type is also marked amber on its own field. The score is the model's own estimate, not a measured accuracy, so it is stored on each draft and the threshold can be adjusted after real use.

`batch-analyze-tools` stays unchanged; nothing in the app calls it, and it only fills brand and power on older tools.

## Limits

- **Website camera:** a browser photo input cannot stay open; each shot opens the camera and comes back to the tray, as you described.
- **Amber:** #B7791F for icons and borders, the existing darker amber for words, as agreed.
- **Testing:** I can't sign in as you, and I can't try a real iPhone camera or a real HEIC photo. I'll check with sample data in the browser; your signed-in run on a phone is the real test.
- **Phone app:** unchanged in this phase, so no new native build or TestFlight upload is needed.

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

**Website files**
- `src/pages/tools/AddTool.tsx` rewritten as a thin shell; route unchanged
- new `src/components/add-tool/`: `AddToolsSheet`, `ShotTray`, `CheckingQueue`, `ReviewCard`, `UnsureFlag`, `VisibilityPicker`, `DoneScreen`
- new `src/hooks/useToolDrafts.ts`, `src/utils/preparePhoto.ts`, `src/utils/analysisQueue.ts` (3 at once, retry on rate limit), each with a test
- `src/types/toolDraft.ts`, `src/pages/tools/Tools.tsx` (Drafts row), `TopHeader.tsx`, `QuickActions.tsx`, `GroupDetail.tsx` (open the sheet)
- `src/styles.css`: amber icon/border token #B7791F and soft #FBF1DE; amber text keeps the existing darker token

**Package**
- `heic-to`, loaded only when a browser cannot read a HEIC photo itself.

## Credit estimate

About 10 to 15 credits, plus under 1 for AI checks while I test. An estimate only, based on earlier work in this chat (adding the phone tabs cost 4.8); the real cost depends on what the checks turn up.

## Later, not part of this build

### Phase A2: website motion

All six moments on the website: AI scanning, fields fill in (about 0.2s apart so the whole reveal fits in 1.2s), shot to tray, tool added, request sent, request approved ("pick up Sat 10 Jan", date only; Add to calendar as a calendar file; Message opens the request's messages). Nothing over 1.2s, nothing blocks a tap, no sound, simple fades with reduced motion. The AI answers once, so chips and typed-in text are a reveal of that one answer. The board's "Elm Street · 2 houses down" is left out: the app has no addresses.

Files:
- new `src/components/motion/` (scan line, field reveal, fly-to, check draw, ring burst), keyframes in `src/styles.css`, one reduced-motion switch
- `RequestToolDialog.tsx`, `ToolDetail.tsx` (request sent), `Requests.tsx`, `RequestDetail.tsx` (approved)
- no animation library: CSS and the browser's own animation API

Estimate: about 5 to 8 credits.

### Phase B: phone app (Expo)

1. The same add-tool flow with the native camera (stays open) and photo library, and drafts in My Tools.
2. Requesting a tool from the phone: a "Request" button on another person's tool page, with dates and an optional note, following the same visibility rule as the website.
3. Messages on a request: a request page with its messages and a box to write one.
4. All six motion moments with haptics, including "Request sent" and "Request approved" (Add to calendar opens the share sheet with a calendar file; Message opens the request's messages).
5. The phone stops falling back to the old long description when a tool has no short one, to match the website.

Files:
- operations in `src/routes/api/public/`: `tool-drafts.ts`, `tool-drafts.$id.ts`, `tool-drafts.$id.analyze.ts`, `tool-drafts.$id.publish.ts`, `tool-options.ts`, a create step added to `requests.ts`, `requests.$id.messages.ts`; shapes in `src/lib/api-schemas/phone.ts`, loading in `src/lib/phone-api.server.ts` (fallback removed there); existing operations keep their shapes
- `expo/app/add-tool/`: `camera.tsx`, `checking.tsx`, `review.tsx`, `done.tsx`; the sheet opens from the tab bar's action button
- `expo/components/add-tool/*`, `expo/components/motion/*`, `expo/components/requests/*`, `expo/lib/drafts.ts`, `expo/lib/prepare-photo.ts`, `expo/lib/calendar-file.ts`
- `expo/app/tool/[id].tsx`, new `expo/app/request/[id].tsx`, `expo/app/(tabs)/tools.tsx`, `expo/app/(tabs)/requests.tsx`, `expo/app.json` (camera and photo permission texts)
- request creation relies on the database's existing rule (`can_request_tool`) and its notification triggers; no new database change

Packages: `expo-camera`, `expo-image-picker`, `expo-image-manipulator` (native), `expo-sharing`. Already installed: `expo-haptics`, `react-native-reanimated`, `react-native-svg`.

Needs: a rebuild of the phone app (up to about 15 minutes) and a fresh Upload to TestFlight, with the website published first so the app can reach the new operations.

Estimate: about 18 to 26 credits (add-tool flow and motion about 12 to 18, requesting and messages about 6 to 8).
