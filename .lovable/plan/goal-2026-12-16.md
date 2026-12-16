## Goal

Simplify tool content to one short summary plus four sections. Nothing else changes.

Kept: short description (one line), common uses, how to use, common projects, safety tips.
Hidden and no longer generated: the old long description, "Usage Instructions", "What's included", "Tips & tricks".

No database columns are dropped and no existing data is deleted, so this can be reversed.

## What I found

- Add Tool and Edit Tool no longer show a long description box, but both still carry it as hidden form data and save it. Both show "What's included" and "Tips & tricks" boxes.
- Tool page: tools with no sections fall back to a "Description of Use" block and a "Usage Instructions" block.
- The new-tools feed and search intend to show the short description, but neither actually loads it, so today they always show the long description. Search also matches on the long description text.
- The request page shows the tool's long description.
- The photo scanner asks the AI for a long description and tips & tricks (it never asked for "what's included"). The short description is requested as 1-2 sentences.
- The batch scanner only fills brand and power source, so it needs no change.

## Changes

1. Tool page
   - Remove the "Description of Use" and "Usage Instructions" fallback blocks.
   - Remove the "What's included" and "Tips & tricks" sections.
   - Show the short summary at the top when present, then the four kept sections. A tool with none of these shows nothing in that area.

2. Add Tool and Edit Tool
   - Remove the "What's included" and "Tips & tricks" boxes.
   - Remove the hidden long description and instructions data, and stop saving them. Saving a tool leaves whatever is already stored in the hidden columns untouched.
   - Make the short description a single-line box with a length limit (see step 7).
   - Stop copying the AI's long description and tips & tricks into single and multi-photo uploads.

3. Photo scanner
   - Stop asking for a long description and tips & tricks.
   - Ask for a one-sentence short description.
   - Redeploy the scanner.

4. Cards, search, feeds, request page
   - New-tools feed, search results and the request page load and show the short description only, with no fallback to the long text.
   - Search matches on name, short description, brand and power source instead of the long description.
   - Remove the unused long description from the other tool lists that load it (my tools, group page, lending and borrowing lists).

5. Shared helpers and types
   - Remove the two dropped sections and the long description from the tool types and the section helper; the summary helper returns the short description only.
   - Add a small test: a tool with only long text / what's included / tips counts as having no sections, and the summary never falls back to long text.

6. Docs
   - Update the tool fields in PRD.md, NATIVE_APP_PRD.md and DATABASE_SCHEMA.md: list the five kept fields, mark `description`, `whats_included` and `tips_and_tricks` as deprecated (still in the database, not shown or written), and update the add-tool flow, tool page description, search wording and scanner response.

7. Check before choosing the length limit
   - Look at how long the existing short descriptions are. If any are longer than the planned limit of 200 characters, either raise the limit or leave old values editable, so editing an existing tool never gets blocked.

## Not included

- Dropping the three database columns or clearing their data (later cleanup).
- Re-running the AI on existing tools to shorten their summaries to one sentence.

## Optional ideas

- Let search also match words inside common uses and common projects.

## Technical details

- Files: `src/pages/tools/ToolDetail.tsx`, `AddTool.tsx`, `EditTool.tsx`, `Tools.tsx`; `src/pages/requests/RequestDetail.tsx`; `src/pages/groups/GroupDetail.tsx`; `src/components/dashboard/NewToolsFeed.tsx`, `ActiveLendingList.tsx`, `ActiveBorrowingList.tsx`; `src/hooks/useToolSearch.ts`; `src/utils/toolSections.ts`; `src/types/index.ts`, `src/types/toolDraft.ts`; `supabase/functions/analyze-tool-image/index.ts`; the three docs.
- `useToolSearch` and `NewToolsFeed` select lists gain `short_description` and lose `description`; the `.or()` filter swaps `description.ilike` for `short_description.ilike`.
- Insert/update payloads omit `description`, `whats_included`, `tips_and_tricks` (all nullable, so inserts stay valid and updates preserve stored values).
- Scanner schema: remove `description` and `tips_and_tricks` properties and `description` from `required`. `ToolAISuggestion.description` is removed.
- `FormattedDescription` and `ToolSection` stay as they are.
- No migration.
