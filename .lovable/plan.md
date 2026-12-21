# Add-tool flow, Phase A2: website motion

Build scope: Phase A2 only. All six motion moments on the website, following the motion board. No phone app work, no publishing, no database change, no change to the photo scanner, and the 4 security findings and 40 older security notes are left untouched.

## Done: Phase A1

Built and saved, not published: the `tool_drafts` table with owner-only access, the scanner changes (categories from the real list, alternatives, confidence, Condition saved), and the website flow (Add tools sheet, tray, checking queue, one-by-one review, low-confidence flag, done screen, drafts in My Tools). Checked in a phone-sized browser with sample answers; still waiting on your signed-in run on a real phone.

## Rules for every moment

- Calm and crafted. No one-off animation runs longer than 1.2s. No sound.
- Nothing blocks a tap: every moving piece sits on a layer that ignores touches, and the screen underneath has already moved on (the save, the next tool, the closed dialog) before the animation starts.
- Reduced motion on: every moment becomes a simple fade of about 0.2s, with no movement, sweep or burst.
- No animation library: CSS keyframes and the browser's own animation API.
- Colours from the theme: brand green #2F7D5B, deep green #22573F, soft green #E4F1EA, #5FBF92 only on dark surfaces. Amber #B7791F for icons and borders on #FBF1DE; amber words use the existing darker amber.

## The six moments

| Moment | Where it plays on the website | What moves | Timing |
|---|---|---|---|
| AI scanning | Single-tool review card photo while the tool is being identified; a small version on each photo in the checking queue | Green scan line sweeps the photo, corner brackets breathe; when the answer arrives, up to 3 label chips (name, brand, power) appear on the photo | 2.6s sweep, repeating only while waiting; chips 0.3s apart |
| Fields fill in | Review card, when the answer arrives | Shimmer, then the text types in, a brief green ring, the sparkle pops; Condition and Power chips switch on | about 0.2s apart, whole reveal within 1.2s |
| Shot to tray | Tray screen, when you come back from the camera | Short flash, the new photo shrinks from the middle of the screen into its tile, spinner turns into a check when the check finishes | 0.8s |
| Tool added | Review card on "Save & next", and the done screen | The photo shrinks into its progress segment, which fills; on the done screen each added tool settles into its slot with a check badge; dark toast "Hammer drill added" | 1.1s, small overshoot |
| Request sent | Tool page, after the request dialog closes | Button press, a small green HasIt bubble carrying the tool photo flies to the owner, the owner pulses, the button becomes "Request sent · Sam will reply" | 0.9s |
| Request approved | Request page, the first time the borrower sees an approval | Tool slides from Sam to You along a dotted track, ring burst, the check draws itself, "Sam said yes · pick up Sat 10 Jan", buttons Add to calendar / Message Sam | 1.2s |

## How A1 changes the hook-in points

1. Scanning has two homes. The checking queue A1 built shows small photos in a list, not one large photo, so a full scan line with brackets and chips does not fit there. The full version goes on the large photo of the review card (single-tool path, and any tool opened while still being checked). Each queue photo gets a light sweep only, replacing today's pulsing grey bars' spinner.
2. The chips and the typed-in text are a reveal of one answer. The scanner answers once, so nothing can appear while the sweep is still running. Chips on the photo and the fields below start together when the answer lands and both finish inside the same 1.2s.
3. The AI never overwrites typing, and the reveal follows that: a field you have already typed in is skipped, not animated.
4. Shot to tray: the website uses the phone's own camera screen, so the flash and the shrink play on the tray when you return, not on the shutter.
5. Tool added: "Save & next" goes to the next tool, not to My Tools. So the flight lands on the progress segment during review, and the "slot" is the grid on the done screen. The next tool is already on screen and usable while the flight plays.
6. The "added" toast exists but is light. It becomes a dark ink toast for this message only.
7. Low-confidence tools get no "sure" chips: the amber flag fades in and the suggested names appear 0.2s apart.

## Request sent and Request approved

- Request sent: the dialog already closes on success. The animation then plays on the tool page behind it. The tool page file itself does not draw an owner avatar today; the first step is to check whether a nested piece does, and if not, add the app's existing small avatar next to the owner's name as the landing point. On a project checklist row there is no owner avatar to fly to, so only the button changes, with a fade.
- Request approved: an approval already creates a "request approved" notification for the borrower that carries the request. The moment plays once on the request page when that notification is still unread, and then marks it read. It also plays if the approval arrives while the page is open. No new stored field.
- The approved line is "Sam said yes · pick up Sat 10 Jan": date only, from the request's start date, no time and no address line.
- Add to calendar downloads a calendar file with an all-day event on the pickup date and no location. Message Sam scrolls to the messages on the same request page.
- The owner's side (tapping Approve) keeps its current behaviour.
- The Requests list gets no motion of its own in this phase.

## Technical details

New files:
- `src/components/motion/`: `ScanOverlay.tsx`, `FieldReveal.tsx` (shimmer, type-in, ring, sparkle), `FlyTo.tsx` (clone that flies between two elements using the browser's animation API, touch-transparent), `CheckDraw.tsx`, `RingBurst.tsx`, `ApprovedMoment.tsx`, `useReducedMotion.ts`
- `src/utils/motionTimings.ts`: one table of durations, staggers and easings; test that no one-off exceeds 1200 ms and the field reveal fits in 1200 ms
- `src/utils/calendarFile.ts` and test: all-day event on the pickup date, no time, no location
- `src/utils/approvedMoment.ts` and test: plays only for the borrower, only for an unread approval of that request

Changed files:
- `src/styles.css`: keyframes as `@utility` classes, one `prefers-reduced-motion` block that swaps them for fades
- `src/components/add-tool/ReviewCard.tsx`, `CheckingQueue.tsx`, `ShotTray.tsx`, `ShotThumb.tsx`, `DoneScreen.tsx`, `UnsureFlag.tsx`
- `src/components/ui/toast.tsx`: a dark variant
- `src/components/tools/RequestToolDialog.tsx` (reports who the request went to), `src/pages/tools/ToolDetail.tsx`, `src/pages/projects/ProjectDetail.tsx` (button state only)
- `src/pages/requests/RequestDetail.tsx`

Not changed: database, access rules, edge functions, `useToolDrafts` logic, phone app, packages.

Checks: the three tests above; a phone-sized browser run of each moment that taps during the animation to prove nothing is blocked, measures each duration, and repeats with reduced motion on; 0 px sideways overflow.

## What I can't confirm from here

- How the motion feels on a real phone: the browser check proves timing and that taps go through, not smoothness on your device.
- A signed-in run as you, for both the add-tool moments and a real approval.

## Estimate

About 6 to 9 credits (one more than the earlier 5 to 8, for the play-once approval and the owner landing point on the tool page).

## Later, not part of this build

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
