# Fix "hide from group" so hidden tools are really hidden

## What I confirmed today

- The current rule on `tools` lets anyone read a tool if they share any group with its owner. It never looks at the hide settings.
- Hide settings (`tool_group_visibility`) are readable only by the tool's owner, so no screen could apply them even if it tried.
- Group page, search, search filters and the new-tools feed all load "tools owned by members of my groups" and then label each tool with the first group the owner is in, which can be a group the tool is hidden from.
- The tool page loads any tool by id with no check beyond the rule above.
- Dashboard lists, Requests, the request page and tool history only read your own tools or tools you have a request for.
- Anyone signed in can currently create a request for any tool id, even one they cannot see. Combined with the borrower exception, this would be a way around hiding, so the plan closes it (see step 3).
- A unique index on `tool_group_visibility(tool_id, group_id)` already exists, so no new one is needed there.
- Live data: 0 hide settings, 2 accounts, 5 requests, all between people who share a group. Nobody loses access to anything they have today.

## The rule

A person can see someone else's tool only if they share at least one group with the owner in which the tool is not hidden. The owner always sees their own tools. A person who has ever requested a tool (any status) keeps seeing it.

## Steps

### 1. One shared rule in the database
- `tool_shared_groups(tool, owner, viewer)`: the groups both people belong to where the tool is not hidden. This is the single place the rule lives. Not callable from the app.
- `can_view_tool(tool, owner)`: true when the caller is the owner, or `tool_shared_groups` returns at least one group, or the caller has a request for that tool.

### 2. Tools access rule
- Replace "Group members can view tools" with a rule that uses `can_view_tool`, for signed-in users only.
- "Tool owners can do everything" stays as is.
- This covers every screen, direct links and the native app without client changes.

### 3. Requests can only be made for tools you can see
- Add a restriction on creating a request: the tool must pass the shared-group part of the rule (not the borrower exception).
- Existing requests, and updating them, are unaffected.

### 4. Projects matching uses the same rule
- Rewrite the group lookup inside `get_project_tool_matches` to call `tool_shared_groups`. Results stay the same; the duplicate logic goes away.
- Matching does not use the borrower exception: a hidden tool is never offered as an option.

### 5. Group-aware lookups for the app
- `get_group_tools(group)`: tools owned by members of that group and not hidden from it. Caller must be a member. Used by the group page.
- `get_tool_visible_groups(tool ids)`: for the caller, which of their groups each tool is visible through. Used by search and the new-tools feed for the group label and the group filter.
- A tool you own that you hid from group B will not appear on group B's page for you either; it stays in My Tools.

### 6. Screens
- Group page: load tools through `get_group_tools`.
- Search, search filters, new-tools feed: results are already limited by step 2; switch the group label and group filter to `get_tool_visible_groups`, so a tool never shows under a group it is hidden from.
- Tool page: when the tool cannot be read, show a plain "This tool isn't available" state instead of the error toast.
- Request page, Requests, dashboard lists, tool history: no code change; covered by the borrower exception. I will re-check each after the rule change.

### 7. Database checks
A script at `supabase/tests/tool_visibility.sql`, using temporary tools and hide settings on the two existing accounts' shared groups, cleaned up afterwards so no data is left behind:
- hidden from every shared group → not visible
- hidden from one of two shared groups → visible, listed only on the other group's page
- owner always sees it
- borrower with a past request still sees it
- viewer in no shared group → not visible
- cannot create a request for a hidden tool
- Projects matching skips the hidden tool

### 8. Docs
- `docs/DATABASE_SCHEMA.md`: the visibility rule, the new functions, the changed access rules on `tools` and `tool_requests`.
- `docs/NATIVE_APP_PRD.md`: the rule, that it is enforced by the backend, and which lookups to call for group pages and group labels.
- `AGENTS.md`: one line that tool visibility lives in `tool_shared_groups`.

## Technical details

- All helpers are `SECURITY DEFINER`, `STABLE`, `search_path = public`, owned by `postgres` (tables do not force row security, so no policy recursion between `tools`, `tool_group_visibility` and `tool_requests`).
- `tool_shared_groups` has execute revoked from `anon` and `authenticated`, since it takes a viewer id; the other three use `auth.uid()` and are granted to `authenticated`.
- `get_group_tools` returns `SETOF tools` so the app can keep embedding owner profile and category in the same call.
- The request restriction is a `RESTRICTIVE ... FOR INSERT` policy on `tool_requests`.
- New indexes: `group_members(user_id)` and `tool_requests(requester_id, tool_id)`; neither exists today.
- The checks call `tool_shared_groups` with explicit viewers (a random id for the "no shared group" case). Where the SQL tooling lets me act as a signed-in user, they also read `tools` through the access rule itself; if it does not, I will say so.

## Not included
- Changing how hide settings are edited on Add/Edit Tool.
- Hiding the owner's name or request history from past borrowers.
