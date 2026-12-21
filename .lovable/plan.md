# Security fixes before publishing

Build scope: the 4 blocking findings, plus two serious problems I found while checking (steps 5 and 6, your call). No publishing. Phases A1, A2 and B are done.

Important: the website preview, the published site and the phone app all share one database. Every fix below is a database rule change, so it takes effect for the live site the moment it is built, without publishing. No screen or phone code changes are needed.

## The 4 blocking findings

Two of the four are the tool photo problem I mentioned earlier (replace and delete). So yes, it is included.

### 1 and 2. Any signed-in person can replace or delete any tool photo
- Problem: the rules on the tool photo storage only ask "is this person signed in?", not "is this their file?". Any signed-in user, in any group or none, can overwrite or delete other people's tool photos and draft photos. Signed-out visitors cannot.
- Fix: only the person who uploaded a file may replace or delete it. Uploading stays open to signed-in users, and each file is recorded as theirs (this also closes the related "anyone signed in can add files" warning).
- What could change: nothing for normal use. All 29 stored photos already record who uploaded them, and the 17 that belong to a tool were uploaded by that tool's owner. Adding a tool, editing a photo, retaking a draft photo and deleting a draft keep working on web and phone. Viewing photos is unchanged. Thumbnails are unaffected.
- Check: a database test that plays two people: A uploads; B fails to replace or delete it; A succeeds. Then a browser run of add tool, retake and delete draft.

### 3. Anyone can read every profile
- Problem: the profiles rule lets everyone through, including signed-out visitors who talk to the database directly. They can list every member's id, display name and photo link. Nothing else is stored there (no email).
- Fix: signed-in only, and you see a profile only if it is yours, you share a group with that person, you are on the other side of a borrow request with them, or they invited you to a group (that last rule already exists).
- What could change: names and avatars keep showing on tools, groups, requests, messages, history and the phone app, because all of those are between people who share a group or a request. A name would show as blank only for someone you have no connection with. The approval push is unaffected.
- Check: a database test with four people (same group, request partner, inviter, stranger) and a signed-out visitor; then a browser run of the group page, tool page and request page.

### 4. Any signed-in person can download the stand-in photos
- Problem as reported: every signed-in user can download every file in the stand-in photo storage.
- My read: this is how it is meant to work. These are the generic "typical cordless drill" pictures, one per tool type, shown to every member. They contain nothing personal, and signed-out visitors cannot reach them.
- Recommended fix (option A): change nothing and mark the finding as intended. Because it is rated blocking, only you can approve that, in the Security view of the Lovable editor.
- Alternative (option B): remove that rule and have the website's backend hand out the photo links instead. Same result for users, but it touches how every screen loads stand-in photos, so there is more to go wrong.
- Check (B only): stand-ins still appear on web and phone for a tool without its own photo.

## Also found, and serious (recommended in this build)

### 5. Anyone can create a notification for any member
- Problem: the database function that writes notifications can be called directly by anyone, even signed out. They could put a notice with any wording in any member's list (a phishing route), or set off a false "request approved" push to a phone.
- Fix: close that function to outside callers. The app never calls it directly; only the database's own request, message and invite steps do, and they keep working.
- Check: a database test that the direct call is refused for signed-out and signed-in callers, and that a new request, message and approval still create their notices.

### 6. A signed-in person can add themselves to any group
- Problem: the group membership rule accepts any row where the new member is the person themselves, with any role, including admin. Someone who learns a group's id could join it without an invitation and see its tools and members. This is not in the scanner's list; I found it reading the rules for fix 3, which relies on group membership being trustworthy.
- Fix: you can add yourself only with a matching invitation (as a member) or as the creator of the group; admins can still add others.
- What could change: creating a group, accepting an invitation and joining by invite link keep working. Nothing else writes memberships.
- Check: a database test for stranger (refused), invitee (joins as member, not admin), creator and admin.

## The 40 older notes

- 37 are "this database function can be called from outside" (16 for signed-out callers, 21 for signed-in). Step 5 is the one that matters. Two more are worth a small fix soon but are not urgent: the notification-settings function accepts any person's id (settings only, nothing sensitive), and three group-check functions let a signed-out caller test whether a known person is in a known group. The rest are internal steps that refuse to run when called directly, or functions the app needs. All can wait; a tidy-up pass would clear most of the list.
- Leaked password check is off: worth switching on before publishing. It is a setting only you can change, in your Supabase dashboard under Authentication.
- Database version has security patches waiting: also yours to start in the Supabase dashboard; it causes a short pause, so pick a quiet moment. Can wait, but not for long.
- "Rules on, no policy" on the stand-in request counter: intended, server only. No action.
- Separately, 94 speed notes (not security). Can wait.
- Other non-blocking scan items: listing files in the public photo storages and everyone signed in reading the tool type list. Both intended; can wait.

## The stored database key

- In Phase B the project's full-access database key was missing from the website's backend settings, and I connected it. The key itself was not changed, so nothing else was affected.
- It bypasses every access rule, so it lives only in the backend's secrets, never in the browser or the phone app. I checked: exactly one place uses it, the approval push sender.
- That sender is reachable from outside by design, and acts only on a matching one-time code for a recent, unused approval notice.
- If you ever replace that key in Supabase, tell me so I can reconnect it, or the approval push stops (nothing else breaks).

## Estimate

- Steps 1 to 3, with tests and browser checks: 3 to 6 credits
- Step 4: option A 0; option B about 2 to 3 more
- Steps 5 and 6: about 1 to 2 more
- Total as recommended (1, 2, 3, 4A, 5, 6): 4 to 8 credits

## Questions

1. Stand-in photos: option A (keep, you mark it as intended) or option B (rebuild how links are handed out)? I will assume A.
2. Include steps 5 and 6 in this build? I will assume yes.
3. Should anything else see a member's name, for example a public profile page later? I will assume no.

## Technical details

- One migration:
  - `storage.objects`, bucket `tool-images`: drop "Users can upload tool images", "Users can update their own tool images", "Users can delete their own tool images"; recreate for role `authenticated` with `owner_id = (select auth.uid())::text` (INSERT check, UPDATE using and check, DELETE using). The public read rule stays.
  - `profiles`: drop "Anyone can view profiles"; add a SELECT policy for `authenticated` using a helper `can_see_profile(id)` (own id, shared `group_members` row, or a `tool_requests` row linking the two as requester and tool owner). The helper is security definer to avoid policy recursion, lives outside the exposed API schema, and is executable by `authenticated` only. "Allow viewing profiles for group invitations" stays.
  - Step 5: `REVOKE EXECUTE ON FUNCTION create_notification(...) FROM PUBLIC, anon, authenticated`. Its callers are trigger functions owned by the database owner.
  - Step 6: `group_members` policy "Group creators and admins can add members": remove `OR user_id = auth.uid()`; "Users can join groups via invitation": add `role = 'member'`.
- Tests as self-rolling-back scripts in `supabase/tests/`: `tool_photo_storage.sql`, `profile_visibility.sql`, `notification_function.sql`, `group_membership.sql`. Existing `tool_visibility.sql`, `tool_drafts.sql`, `stock_image_claim.sql` re-run.
- After the migration: re-run the security scan and the linter, mark findings 1 to 3 as fixed, and report the new counts.
- No changes to `src/`, `expo/`, edge functions, or generated API files unless option B is chosen (then: a server route that signs stand-in links, `useToolTypes`, and removal of the bucket's read rule).
