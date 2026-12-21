# Add-tool flow, Phase B: phone app

Build scope: Phase B only, in three steps (B1, B2, B3). No publishing. No change to the website's screens. The 4 security findings and the 40 older security notes are left untouched.

## Done

- Phase A1 (built, not published): drafts stored per owner, the photo scanner changes (real category list, alternative names, confidence, Condition saved), and the website flow: Add tools sheet, tray, checking queue, one-by-one review, low-confidence flag, done screen, drafts in My Tools.
- Phase A2 (built, not published): all six motion moments on the website, each 1.2s or under, fades with reduced motion.
- Both were checked in a phone-sized browser with sample answers. Your signed-in run on a real phone is still open.

## What the phone will match from A1 and A2

| Website today | Phone in Phase B |
|---|---|
| "Snap a tool" opens a sheet: Take photos / Choose from photos (up to 20) / Add without a photo | Same sheet, opened from a button with the tab bar and from My Tools |
| Camera returns to a tray after each shot | Native camera stays open; each shot drops into the tray along the bottom; "Done · 3" |
| Photos shrunk to about 1600 px, JPEG, before upload | Same, done on the phone (iPhone HEIC photos included) |
| Checked 3 at a time; "Start reviewing · 3 ready" as soon as the first finish | Same |
| Review one tool at a time: "Tool 1 of 5", Retake, "AI filled · 94% sure", Name, Brand, Type, Category, Condition chips, Power chips (the app's existing labels, e.g. "Corded/Electric"), collapsed sections, "Who can see it", "Save & next" | Same fields, same order, same labels |
| Under 70% sure: amber flag, empty name, 2 to 3 names to tap | Same |
| The AI never overwrites what you typed | Same |
| Done screen: "4 tools added", skipped ones kept as drafts, Add more / See my tools | Same |
| My Tools shows "Drafts · N" with Review and delete; drafts stay until you delete them | Same |
| After sending a request you stay on the tool page; the button becomes "Request sent · Sam will reply" and opens the request | Same |
| Tool page has an Owner line with avatar, where the bubble lands | The phone's tool page already has this Owner row; the bubble lands there |
| Approved card "Sam said yes · pick up Sat 10 Jan" (date only, no address) with Add to calendar and Message Sam stays on the request page while approved; the animation plays only the first time the borrower sees it | Same, on a new request page |
| The fields-fill-in reveal plays once per tool, the first time its card opens | Same |
| Full scan line and corners on the large photo; small sweep on each photo in the checking list | Same |
| Tool added: the photo flies to its progress segment during review; tools settle with a check on the done screen; dark toast "Hammer drill added" | Same |
| Projects checklist row: no motion | Unchanged |

One difference from the website: on the phone the camera stays open, so the flash and the shrink into the tray play on the shutter itself, as on your motion board.

## The three steps

### B1: add-tool flow and drafts
- Sheet, native camera with tray, photo library (multi-select, up to 20), add without a photo.
- Shrink and convert photos on the phone, save each as a draft, check 3 at a time, review, low-confidence flag, done screen.
- "Drafts · N" in My Tools with Review and delete.
- The phone stops falling back to the old long description when a tool has no short one (matches the website and your earlier rule).
- Plain screens first: no motion beyond the app's normal transitions.

### B2: requesting and messages
- "Request" on another person's tool page: start date, end date, optional note. Only shown when the backend says you may request that tool.
- After sending: stay on the tool page, button "Request sent · Sam will reply", tap opens the request.
- New request page: tool, dates, status, the existing steps (approve, decline, cancel, pickup, return, with Undo as today), the messages and a box to write one.
- Rows in Requests and Home open the request page.
- Messages load when the page opens, when you pull down, and every 10 seconds while it is open.

### B3: motion and haptics
- The six moments with the same timings as the website's table, drawn with the animation tools already in the phone app.
- Haptics: light tick per label chip, light when fields finish, medium on the shutter, success on tool added, light on request sent, success on request approved.
- Nothing over 1.2s, fields 0.2s apart, nothing blocks a tap, no sound. Reduce Motion on: short fades only.
- Approved card: Add to calendar opens the share sheet with an all-day event on the pickup date (no time, no location); Message Sam jumps to the message box.

Each step leaves the app working on its own, so you can stop after any of them.

## Before you can test on a phone, in order

1. I build the step and check it in Quick view. That proves layout, flow and timing with sample answers. It cannot prove the camera, the photo library, HEIC photos, haptics or the share sheet.
2. You test the website signed in. This is still open from A1 and A2, and publishing puts everything live at once: the move to the new foundation, the HasIt rename, the new add-tool flow, the motion and the public pages. The published site today is still the old "Borrow Buddy" version.
3. The website is published (only on your word). Needed for everything except the sign-in screen: the TestFlight app loads tools, groups, projects, requests, drafts and messages from the published website, and the published one has none of these yet. B1 and B2 each add new operations, so the website has to be published again after whichever step you want to test.
4. Publish, then App Store, in the phone preview: finish the App Store Connect setup. Needs a paid Apple Developer Program membership.
5. Upload to TestFlight. This is also the native rebuild: it builds the app fresh with the camera, photo library, photo shrinking and share sheet, the two permission texts, and the HasIt icon and splash. Expect up to about 15 minutes.
6. In App Store Connect, add yourself as a tester and install from the TestFlight app.

Every later change to the phone app, even text only, needs a new Upload to TestFlight to reach testers.

## Estimate

Your two real figures point in opposite directions (A1 2.8 against 10 to 15; A2 11.5 against 6 to 9). Motion and browser checking cost the most, new screens on existing rules cost the least. I cannot see credit use from here, so these ranges lean on those two figures.

| Step | Range | Why |
|---|---|---|
| B1 | 6 to 10 | New operations, five screens, camera and photo handling, drafts row |
| B2 | 4 to 7 | Two operations, request form, request page with messages |
| B3 | 10 to 16 | Six moments redone for the phone, haptics, reduced motion, timing checks |
| Total | 20 to 33 | |

## Questions for you

1. Build B1, B2 and B3 in one go, or stop after each for your check? Without an answer: one go, with a short report after each step.
2. Publish once after B3, or after B1 so you can try the camera early? Without an answer: once, after B3 and your website test.
3. "Snap a tool" on the phone: a plus button with the tab bar and a button on My Tools. Good, or only one of them?
4. Messages refresh every 10 seconds rather than instantly. Enough for now?
5. An approval is seen when the borrower opens the app; no push notification in this phase. Agreed?

## What I can't confirm from here

- Camera, photo library, a real HEIC photo, haptics and the share sheet: only a real phone shows these.
- Whether a 1600 px photo passes through the phone's data operations in one piece; checked as the first thing in B1 (fallback in technical details).
- A signed-in run as you.

## Technical details

Operations (new files in `src/routes/api/public/`, shapes in `src/lib/api-schemas/phone.ts`, loading in `src/lib/phone-api.server.ts`):
- B1: `tool-drafts.ts` (list, create with the JPEG as base64), `tool-drafts.$id.ts` (get, save fields, delete, replace photo), `tool-drafts.$id.analyze.ts` (calls `analyze-tool-image` with the caller's token; merge stays in `_shared/draftRules.ts`), `tool-drafts.$id.publish.ts` (calls `publish_tool_draft`), `tool-options.ts` (categories, tool types, my groups). `toolSummary` drops the `description` fallback.
- B2: `createRequest` added to `requests.ts` (insert as the caller; the table's rule and `can_request_tool` decide), `getRequest` added to `requests.$id.ts`, `requests.$id.messages.ts` (list, send), `requests.$id.seen.ts` (marks the approval notification read). `PhoneTool` gains optional `canRequest` and `openRequestId`; `PhoneRequest` gains optional `approvalUnseen` and `note`.
- Only additions, so `API_VERSION` stays; `bun run gen:api` and `--check` after each change.
- Photo fallback if a base64 body is too large: an operation that returns a one-time upload link.
- No database change, no edge function change.

Phone files:
- B1: `expo/app/add-tool/{camera,checking,review,done}.tsx`, `expo/app/(tabs)/action.tsx` and tab layouts (tab action), `expo/components/add-tool/*` (sheet, tray, queue row, review fields, unsure flag, visibility picker, drafts row), `expo/lib/drafts.ts` (store, queue of 3 with retry), `expo/lib/prepare-photo.ts`, `expo/app/(tabs)/tools.tsx`, `expo/app.json` (camera and photo library purpose texts; microphone off).
- B2: `expo/app/request/[id].tsx`, `expo/components/requests/{RequestForm,MessageList,MessageBox}.tsx`, `expo/app/tool/[id].tsx`, `expo/app/(tabs)/requests.tsx`, `expo/app/(tabs)/index.tsx`, `expo/lib/requests.ts`.
- B3: `expo/components/motion/{ScanOverlay,FieldReveal,FlyTo,CheckDraw,RingBurst,ApprovedMoment}.tsx`, `expo/lib/motion-timings.ts` with a test that it equals `src/utils/motionTimings.ts` and that no one-off exceeds 1200 ms, `expo/lib/calendar-file.ts`, haptic helpers added to `expo/lib/haptics.ts` (medium), dark toast via the existing `Toast`.

Packages (installed in B1 with `bunx expo install`, all native): `expo-camera`, `expo-image-picker`, `expo-image-manipulator`, `expo-sharing`. Each is loaded behind a check, with a plain "not available in this build" state. Already in the app: `expo-haptics`, `react-native-reanimated`, `react-native-svg`, `expo-file-system`. No animation library added.

Checks: tests for the queue, the timings table, the calendar file and the approval-seen rule; Quick view runs at 390x844 with stubbed answers for each step, tapping during each animation, measuring durations, repeated with reduced motion; `supabase/tests/tool_drafts.sql` unchanged and re-run.

## Optional ideas

- Keep a pending tap visible when the request list refreshes during Undo (a known rough edge in the phone's Requests list, next to the code B2 touches).
- Push notification when a request is approved.
- Ask the backend to make a missing stand-in photo from the phone.
