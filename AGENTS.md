# AGENTS

## Projects and tool types
- The list of standard tool types lives only in the `tool_types` table; edge functions load it with `supabase/functions/_shared/toolTypes.ts` and the app with `useToolTypes`. Why: the scanner, planner and matching must use the exact same list, so never hard-code a copy.
- Matching tools to a project runs in the database (`get_project_tool_matches`), never in the browser and never through the AI. Why: other members' requests and hidden-from-group settings are not readable by the client, and the AI must not receive tool inventories.
- A checklist row's request-driven status is set by database triggers; the client only links `request_id`. Why: one place decides how a row follows its request.
- New AI calls use `@lovable.dev/ai-gateway` (in edge functions as `npm:@lovable.dev/ai-gateway`, types in `supabase/functions/_shared/ai-gateway`). Why: typed model contracts; existing raw-fetch calls stay until deliberately migrated.
- Pure logic shared by an edge function and the app goes in `supabase/functions/_shared/` with no runtime-specific imports and is re-exported from `src/utils`. Why: the app's tests then cover the code the function runs.
- Tests run with Vitest (`bunx vitest run`), files next to the code as `*.test.ts`.
