# Roadmap

Projects, Phase 1 (plan: .lovable/plan/goal-2026-12-16.md) is built.

Open:
- [ ] Click through Projects while signed in (plan, save, request, status follow). Waits on a signed-in session; none was available during the build.
- [ ] Check date-overlap matching and the 3-option cap with real data (hidden-from-group is now covered by supabase/tests/tool_visibility.sql).
- [ ] Paper band restyle (plan: .lovable/plan/restyle-the-web-app-to-paper-band-2026-12-16.md): step 1 done (theme, font, header, nav, dashboard), plus the shared photo tile (`PhotoTile`) on dashboard activity, now also used on My Tools. Step 2 done (My Tools, tool page, add/edit tool). Step 3 (projects, groups, search, requests, profile, settings, help, landing, auth; search and group tiles move to `PhotoTile`) waits on the user's review of step 2.
- [ ] Click through group page, search, feed and a hidden tool's link while signed in, after the hide-from-group fix. Waits on a signed-in session.
- [ ] Marketing site (plan: .lovable/plan/public-marketing-site-in-paper-band-2026-12-16.md): built and checked. Waits on the user: a contact email (Contact page shows "Contact email to come"), and legal review of the Privacy and Terms drafts (marked gaps). Not published yet.

Later phases (not started): Ask the group, Request all, start a project from a tool page, share projects with groups, materials lists.
- [ ] Upgrade to TanStack Start (plan: .lovable/plan/moving-borrow-buddy-to-tanstack-start-explained-2026-12-17.md): done in the project, not published. Waits on the user's signed-in test (sign in/out, return to the page after sign-in, invite link, add tool with scan, stand-in photos, search, requests, projects, Install page on a phone), then Publish. After that: restyle step 3, then the phone app. Capacitor files and docs/NATIVE_APP_*.md left untouched; NATIVE_APP_PRD.md needs revising before the phone app.
- [ ] Phone app (in `expo/`): Paper band look, Home ("Who has what"), My Tools, the tool page, Groups (with a group page), Projects, Requests (approve / decline with undo) and Profile (behind the avatar) are built on example data. Not yet on the phone: creating a group, a project or a request, editing the profile, sign out. Next, in order: sign-in with the same accounts (the generated connection file `expo/integrations/supabase/client.ts` appears at the start of the next run; then real data replaces `expo/lib/example-data.ts`), stand-ins from the private store via signed links, the owner's "Add your own photo" button with photo upload, then Groups, Requests, Projects, search and Snap a tool. Also: app icon, account deletion and privacy screen before any store submission; revise docs/NATIVE_APP_PRD.md.
