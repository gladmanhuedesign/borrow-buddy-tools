# Roadmap

Projects, Phase 1 (plan: .lovable/plan/goal-2026-12-16.md) is built.

Open:
- [ ] Click through Projects while signed in (plan, save, request, status follow). Waits on a signed-in session; none was available during the build.
- [ ] Check date-overlap matching and the 3-option cap with real data (hidden-from-group is now covered by supabase/tests/tool_visibility.sql).
- [ ] Paper band restyle (plan: .lovable/plan/restyle-the-web-app-to-paper-band-2026-12-16.md): step 1 done (theme, font, header, nav, dashboard), plus the shared photo tile (`PhotoTile`) on dashboard activity, now also used on My Tools. Step 2 done (My Tools, tool page, add/edit tool). Step 3 (projects, groups, search, requests, profile, settings, help, landing, auth; search and group tiles move to `PhotoTile`) waits on the user's review of step 2.
- [ ] Click through group page, search, feed and a hidden tool's link while signed in, after the hide-from-group fix. Waits on a signed-in session.
- [ ] Stand-in photos (plan: .lovable/plan/stand-in-photos-for-tools-without-a-photo-2026-12-16.md): built and checked. Backfill: 1 of 14 types in use done (claw_hammer). The other 13 wait on the user's OK of the first image (run by POSTing each slug to generate-tool-type-image with the x-backfill-key header).

Later phases (not started): Ask the group, Request all, start a project from a tool page, share projects with groups, materials lists.
