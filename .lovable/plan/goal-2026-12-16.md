## Goal

Projects, Phase 1: describe a project, get a tool checklist, see for each tool whether you own it, a group member has it, or nobody does, and request a member's tool from the project. The existing request workflow stays as it is.

## What I checked

- 18 tools exist; none has a tool type yet.
- "Hide from group" settings are saved, but only the tool's owner can read them, and no screen that lists other people's tools applies them today. No tool is currently hidden.
- A member can only see requests they made or received, so the app cannot tell from the browser whether someone else's tool is already booked on given dates.
- The request dialog lives inside the tool page and is not reusable yet.
- Navigation: desktop header has Dashboard, My Tools, Groups, Requests; the mobile bar has Home, Tools, Groups, Requests.

Because of the second and third points, matching runs in the database rather than in the browser. It returns only what the checklist needs (owner name, group, available yes/no) and never exposes other people's requests.

## Part A - Standard tool type (built first)

1. One shared list of about 120-150 tool types (for example `cordless_drill`, `circular_saw`, `speed_square`, `post_hole_digger`), each with a display label. It lives in the database as a small reference table, so the scanner, the project planner, the forms and the matching all read the same list and a type outside the list cannot be saved.
2. New optional `tool_type` on tools, limited to that list.
3. Scanner: also returns `tool_type`, chosen from the list. If it returns anything not in the list, the type is left empty.
4. Add Tool saves the suggested type (single and multi-photo). Add Tool and Edit Tool get a searchable "Tool type" picker.
5. One-time backfill of the 18 existing tools: AI classifies each from name, brand, category and short description, constrained to the list. Only `tool_type` is written; tools that fit no type stay empty. I will list the assignments for you after the run.

## Part B - Projects

### Data

- `projects`: owner, name, description, optional start and end dates, status (planning, in progress, done).
- `project_tools`: project, tool type, display name, required yes/no, short reason, status (needed, requested, borrowed, returned, owned), matched tool, linked request, sort order.
- Access: a project and its items can be seen and changed only by the owner.
- Deleting a project deletes its checklist. Deleting a matched tool or a linked request just clears the link.

### Planner (`plan-project`)

- Signed-in users only. Input: project name and description (length-limited). Output: tools with type (from the shared list), display name, required yes/no, one-line reason.
- The AI receives only the name, the description and the list of allowed types. No inventory, no user or group data.
- Anything returned with a type outside the list is dropped; duplicate types are merged.

### Matching (database function, per project)

For each checklist row, in this order:

1. You own a tool of that type: "You own it", row becomes owned.
2. Otherwise, tools of that type owned by people in your groups, skipping tools hidden from every group you share with the owner. Up to 3 options, available ones first, each with owner name, group name and availability.
3. Otherwise: "No one in your groups has one". No action in Phase 1.

Availability:
- With project dates: available when no approved or picked-up request overlaps those dates.
- Without dates: available when the tool is not currently borrowed.

### Row status follows the request

A small database rule keeps the row in step with its linked request:

```text
pending, approved                  -> requested
picked_up, overdue, return_pending -> borrowed
returned                           -> returned
denied, canceled                   -> back to needed, link cleared
```

Only the checklist row changes; requests, notifications and tool status behave exactly as today.

### Screens

- Navigation: "Projects" added to the desktop header and the mobile bar (five items on mobile).
- Projects list: name, status, progress such as "3 of 5 tools ready", empty state with "New project".
- New project: name, description, optional dates, "Plan tools". The result is an editable list: remove a tool, toggle required, add a tool by type from the picker. Then Save.
- Project detail: checklist grouped Required / Nice to have. Each row shows display name, reason and match state. "Request" on a member's tool opens the existing request dialog with the project dates prefilled, creates a normal request, links it to the row and sets the row to requested. A requested row links to its request.
- Edit project (name, description, dates, status, checklist) and delete with confirmation.

Progress counts required tools; a tool is ready when owned, borrowed or returned.

### Request dialog

The dialog is moved out of the tool page into a shared piece used by both the tool page and projects. Same fields, same checks, same result.

## Docs

`docs/PRD.md`, `docs/NATIVE_APP_PRD.md`, `docs/DATABASE_SCHEMA.md`: the tool type column and shared list, the two new tables and their access rules, the planner and matching contracts, and the new screens and flows.

## Build order

1. Tool type list, column, scanner, forms, backfill.
2. Project tables, access rules, matching function, status-follow rule.
3. Planner function.
4. Shared request dialog, then the Projects screens and navigation.
5. Tests, docs, check in the running app.

## Tests

- Request status to row status mapping (the table above).
- Progress count (required tools only; owned, borrowed, returned are ready).
- Planner output cleaning: unknown types dropped, duplicates merged.
- Matching, checked against the database with sample data: owned beats group; hidden tools excluded; overlap on dates marks unavailable; at most 3 options.

## Out of scope

Ask the group, Request all, starting a project from a tool page, sharing projects with groups, materials lists.

## Optional ideas

- Show the tool type as a small label on the tool page.
- Apply the "hidden from group" rule to search and group pages too, since they do not apply it today.

## Technical details

- `tool_types(slug text primary key, label text not null, sort_order int)`, seeded by migration; readable by signed-in users, no client writes. `tools.tool_type` and `project_tools.tool_type` are foreign keys to `tool_types(slug)`; index on `tools(tool_type)`.
- `projects`, `project_tools`: grants to `authenticated` and `service_role`, RLS on. Policies: `owner_id = auth.uid()` for projects; `project_tools` via `EXISTS` on the parent project. `owner_id` references `profiles(id)`. Status values enforced with validation triggers, `updated_at` via the existing `update_updated_at_column`.
- `get_project_tool_matches(p_project_id uuid)`: security definer, `search_path = public`, raises unless `auth.uid()` owns the project. Returns one row per (project tool, option) with `match_kind` (owned | group | none), tool id and name, owner display name, group name, `is_available`. Sets a row to `owned` (or back to `needed`) when ownership changed and no request is linked. Hidden rule: a tool is offered only if at least one group shared by caller and owner has no `is_hidden = true` row for it. Overlap: `status IN ('approved','picked_up') AND start_date <= project_end AND end_date >= project_start`.
- Trigger `sync_project_tool_from_request` after update of `status` on `tool_requests` (security definer), applying the mapping above to rows with that `request_id`. No change to existing triggers.
- `plan-project` edge function: validates the JWT in code, Zod on input (name up to 120, description up to 2000), reads `tool_types`, calls the Lovable AI Gateway with a tool-calling schema whose `tool_type` is an enum of the slugs, handles 429 and 402. `analyze-tool-image` gets the same enum for `tool_type`. Shared helper for loading the slugs in `supabase/functions/_shared/`.
- Frontend: `useToolTypes` (cached list), `ToolTypeSelect` (searchable combobox), `RequestToolDialog` extracted from `ToolDetail.tsx`, `useProjects` / `useProject` / `useProjectMatches` with TanStack Query, pages `Projects.tsx`, `ProjectNew.tsx`, `ProjectDetail.tsx`, `ProjectEdit.tsx`, routes `/projects`, `/projects/new`, `/projects/:id`, `/projects/:id/edit`. Pure helpers (`requestStatusToRowStatus`, `projectProgress`, planner cleaning) in `src/utils/projects.ts` with tests.
- Backfill: run once from the build environment, output applied as `UPDATE tools SET tool_type = ... WHERE id = ...` only.
