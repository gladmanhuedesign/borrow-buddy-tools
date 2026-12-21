# Add-tool flow, Phase B: phone app

Build scope: Phase B only, built in one go as B1, B2, B3 with a short report after each. No publishing: once, after B3, and only when you say so. No change to the website's screens. The 4 security findings and the 40 older security notes are left untouched.

## Done

- Phase A1 (built, not published): drafts stored per owner, the photo scanner changes (real category list, alternative names, confidence, Condition saved), and the website flow: Add tools sheet, tray, checking queue, one-by-one review, low-confidence flag, done screen, drafts in My Tools.
- Phase A2 (built, not published): all six motion moments on the website, each 1.2s or under, fades with reduced motion.

## What the phone will match from A1 and A2

| Website today | Phone in Phase B |
|---|---|
| "Snap a tool" opens a sheet: Take photos / Choose from photos (up to 20) / Add without a photo | Same sheet, from a plus button with the tab bar and a button on My Tools |
| Camera returns to a tray after each shot | Native camera stays open; each shot drops into the tray along the bottom; "Done · 3" |
| Review one tool at a time: "Tool 1 of 5", Retake, "AI filled · 94% sure", Name, Brand, Type, Category, Condition chips, Power chips (the app's existing labels, e.g. "Corded/Electric"), collapsed sections, "Who can see it", "Save & next" | Same fields, same order, same labels |
| Under 70% sure: amber flag, empty name, 2 to 3 names to tap | Same |
| The AI never overwrites what you typed | Same |
| After sending a request you stay on the tool page; the button becomes "Request sent · Sam will reply" and opens the request | Same |
| Tool page has an Owner line with avatar, where the bubble lands | The phone's tool page already has this Owner row; the bubble lands there |
| Approved card "Sam said yes · pick up Sat 10 Jan" (date only, no address) with Add to calendar and Message Sam stays on the request page while approved; the animation plays only the first time the borrower sees it | Same, on a new request page |
| The fields-fill-in reveal plays once per tool, the first time its card opens | Same |
| Tool added: the photo flies to its progress segment during review; tools settle with a check on the done screen; dark toast "Hammer drill added" | Same |

One difference from the website: on the phone the camera stays open, so the flash and the shrink into the tray play on the shutter itself, as on your motion board.

## The three steps

### B1: add-tool flow and drafts
- Sheet, native camera with tray, photo library (multi-select, up to 20), add without a photo.
- Shrink and convert photos on the phone, save each as a draft, check 3 at a time, review, low-confidence flag, done screen.
- "Drafts · N" in My Tools with Review and delete.
- The phone stops falling back to the old long description when a tool has no short one (matches the website and your earlier rule).

### B2: requesting and messages
- "Request" on another person's tool page: start date, end date, optional note. Only shown when the backend says you may request that tool.
- After sending: stay on the tool page, button "Request sent · Sam will reply", tap opens the request.
- New request page: tool, dates, status, the existing steps (approve, decline, cancel, pickup, return, with Undo as today), the messages and a box to write one.
- Messages load when the page opens, when you pull down, and every 10 seconds while it is open.
- Push notification to the borrower when their request is approved (details below).

### B3: motion and haptics
- The six moments with the same timings as the website's table, drawn with the animation tools already in the phone app.
- Haptics: light tick per label chip, light when fields finish, medium on the shutter, success on tool added, light on request sent, success on request approved.
- Nothing over 1.2s, fields 0.2s apart, nothing blocks a tap, no sound. Reduce Motion on: short fades only.
- Approved card: Add to calendar opens the share sheet with an all-day event on the pickup date (no time, no location); Message Sam jumps to the message box.

## Push when a request is approved (part of B2)

- What arrives: "Sam said yes" with "Hammer drill · pick up Sat 10 Jan". Tapping it opens that request page, where the approved moment plays, still only the first time.
- Asking permission: not at launch. After you send your first request from the phone, a small card under "Request sent" says "Want to know when Sam replies? HasIt can notify you when a request is approved." with "Turn on notifications" and "Not now". Only "Turn on" shows Apple's own prompt, whose wording is Apple's. If it was declined, Profile shows "Notifications are off" with a link to Settings.
- Where it is sent from: approving already writes a "request approved" notice in the database, from the website or the phone. A database trigger on that notice calls a new backend function, which sends the push. One place, so every way of approving is covered.
- Device tokens: a new table, one row per phone, readable and removable only by its owner; the row is removed on sign-out. The sending function is the only other reader.
- What you set up: in your Apple Developer account, create one push key (Keys, Apple Push Notifications service) and add three secrets in Project Settings, Secrets: the key file's contents, its Key ID and your Team ID. Until they exist, nothing is sent and nothing else breaks.
- TestFlight: no extra step. Per Lovable's documentation the upload turns on Push Notifications for the app in your Apple account; I have not seen that happen on this project yet. Push cannot be tried in Quick view, and a real test needs two accounts (one approves).
- The table, trigger and function reach your live database when B2 is built, like the drafts table did. They do nothing until a phone registers.

## Before you can test on a phone, in order

1. I build the step and check it in Quick view. That proves layout, flow and timing with sample answers. It cannot prove the camera, the photo library, HEIC photos, haptics or the share sheet.
2. You test the website signed in. This is still open from A1 and A2, and publishing puts everything live at once: the move to the new foundation, the HasIt rename, the new add-tool flow, the motion and the public pages. The published site today is still the old "Borrow Buddy" version.
3. You add the Apple push key and the three secrets (only needed for the push).
4. The website is published (only on your word). Needed for everything except the sign-in screen: the TestFlight app loads tools, groups, projects, requests, drafts and messages from the published website, and the published one has none of these yet. With one publish after B3, all of it arrives together.
5. Publish, then App Store, in the phone preview: finish the App Store Connect setup. Needs a paid Apple Developer Program membership.
6. Upload to TestFlight. This is also the native rebuild: it builds the app fresh with the camera, photo library, photo shrinking and share sheet, the permission texts, push, and the HasIt icon and splash.
7. In App Store Connect, add yourself as a tester and install from the TestFlight app.

Every later change to the phone app, even text only, needs a new Upload to TestFlight to reach testers.

## Estimate

I cannot see credit use from here, so these ranges lean on those two figures.

| Step | Range | Why |
|---|---|---|
| B1 | 6 to 10 | New operations, five screens, camera and photo handling, drafts row |
| B2 | 7 to 12 | Request form, request page with messages, push (table, trigger, function, prompt) |
| B3 | 10 to 16 | Six moments redone for the phone, haptics, reduced motion, timing checks |
| Total | 23 to 38 | |

## One question left

Push is planned iPhone-only, sent straight to Apple (one key from your Apple account). The other route is Firebase, which Android would need later but means a Firebase project and more setup now. Without an answer: Apple direct, iPhone only.

## What I can't confirm from here

- Camera, photo library, a real HEIC photo, haptics, the share sheet and push delivery: only a real phone shows these.
- Whether a 1600 px photo passes through the phone's data operations in one piece; checked as the first thing in B1 (fallback in technical details).

## Technical details

Operations (new files in `src/routes/api/public/`, shapes in `src/lib/api-schemas/phone.ts`, loading in `src/lib/phone-api.server.ts`):
- B1: `tool-drafts.ts` (list, create with the JPEG as base64), `tool-drafts.$id.ts` (get, save fields, delete, replace photo), `tool-drafts.$id.analyze.ts` (calls `analyze-tool-image` with the caller's token; merge stays in `_shared/draftRules.ts`), `tool-drafts.$id.publish.ts` (calls `publish_tool_draft`), `tool-options.ts` (categories, tool types, my groups). `toolSummary` drops the `description` fallback.
- B2: `createRequest` added to `requests.ts` (insert as the caller; the table's rule and `can_request_tool` decide), `getRequest` added to `requests.$id.ts`, `requests.$id.messages.ts` (list, send), `requests.$id.seen.ts` (marks the approval notification read). `PhoneTool` gains optional `canRequest` and `openRequestId`; `PhoneRequest` gains optional `approvalUnseen` and `note`.
- Only additions, so `API_VERSION` stays; `bun run gen:api` and `--check` after each change.
- Photo fallback if a base64 body is too large: an operation that returns a one-time upload link.
- Push (B2), one migration: enable `pg_net`; table `push_devices` (owner, token, platform) with owner-only access, registered through `claim_push_device()` so a token moves when another person signs in on the same phone; `notifications.pushed_at`; an after-insert trigger on `notifications` for `request_approved` that posts the notice id to a new edge function `send-approval-push`. The function claims the notice once (`pushed_at`), reads the borrower's tokens with the service role, signs with the Apple key, sends, and deletes tokens Apple reports gone. It trusts nothing in the call but the id, so no secret sits in the database. Operations `registerPushDevice` and `unregisterPushDevice` in `push-devices.ts`. Secrets `APNS_KEY_P8`, `APNS_KEY_ID`, `APPLE_TEAM_ID`. SQL check in `supabase/tests/push_devices.sql`.
- No other database change; the existing edge functions are unchanged.

Phone files:
- B1: `expo/app/add-tool/{camera,checking,review,done}.tsx`, `expo/app/(tabs)/action.tsx` and tab layouts (tab action), `expo/components/add-tool/*` (sheet, tray, queue row, review fields, unsure flag, visibility picker, drafts row), `expo/lib/drafts.ts` (store, queue of 3 with retry), `expo/lib/prepare-photo.ts`, `expo/app/(tabs)/tools.tsx`, `expo/app.json` (camera and photo library purpose texts; microphone off).
- B2: `expo/app/request/[id].tsx`, `expo/components/requests/{RequestForm,MessageList,MessageBox}.tsx`, `expo/app/tool/[id].tsx`, `expo/app/(tabs)/requests.tsx`, `expo/app/(tabs)/index.tsx`, `expo/lib/requests.ts`, `expo/lib/push.ts`, `expo/components/requests/NotifyCard.tsx`, `expo/app/profile.tsx`, `expo/app/_layout.tsx` (open the request from a tapped push), `expo-notifications` added to the plugins in `expo/app.json`.
- B3: `expo/components/motion/{ScanOverlay,FieldReveal,FlyTo,CheckDraw,RingBurst,ApprovedMoment}.tsx`, `expo/lib/motion-timings.ts` with a test that it equals `src/utils/motionTimings.ts` and that no one-off exceeds 1200 ms, `expo/lib/calendar-file.ts`, haptic helpers added to `expo/lib/haptics.ts` (medium), dark toast via the existing `Toast`.

Packages (installed in B1 with `bunx expo install`, all native): `expo-camera`, `expo-image-picker`, `expo-image-manipulator`, `expo-sharing`. Each is loaded behind a check, with a plain "not available in this build" state. Already in the app: `expo-notifications`, `expo-haptics`, `react-native-reanimated`, `react-native-svg`, `expo-file-system`. No animation library added.

Checks: tests for the queue, the timings table, the calendar file and the approval-seen rule; a Quick view run of each step at 390x844 with stubbed answers, tapping during each animation, measuring durations, repeated with reduced motion.

## Optional ideas

- Keep a pending tap visible when the Requests list refreshes during Undo.
- Android push (needs the Firebase route).
