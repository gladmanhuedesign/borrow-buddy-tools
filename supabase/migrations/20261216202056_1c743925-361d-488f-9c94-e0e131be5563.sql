-- Single home of the visibility rule: groups both people belong to where the tool is not hidden.
CREATE OR REPLACE FUNCTION public.tool_shared_groups(p_tool_id uuid, p_owner_id uuid, p_viewer uuid)
RETURNS SETOF uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT me.group_id
  FROM public.group_members me
  JOIN public.group_members them
    ON them.group_id = me.group_id AND them.user_id = p_owner_id
  WHERE me.user_id = p_viewer
    AND NOT EXISTS (
      SELECT 1 FROM public.tool_group_visibility v
      WHERE v.tool_id = p_tool_id AND v.group_id = me.group_id AND v.is_hidden);
$$;
REVOKE EXECUTE ON FUNCTION public.tool_shared_groups(uuid, uuid, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.tool_shared_groups(uuid, uuid, uuid) TO service_role;

-- Used by the tools SELECT policy.
CREATE OR REPLACE FUNCTION public.can_view_tool(p_tool_id uuid, p_owner_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT p_owner_id = auth.uid()
    OR EXISTS (SELECT 1 FROM public.tool_shared_groups(p_tool_id, p_owner_id, auth.uid()))
    OR EXISTS (SELECT 1 FROM public.tool_requests r
               WHERE r.tool_id = p_tool_id AND r.requester_id = auth.uid());
$$;
REVOKE EXECUTE ON FUNCTION public.can_view_tool(uuid, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.can_view_tool(uuid, uuid) TO authenticated, service_role;

-- Used by the tool_requests INSERT restriction: shared-group part of the rule only.
CREATE OR REPLACE FUNCTION public.can_request_tool(p_tool_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.tools t
    WHERE t.id = p_tool_id
      AND EXISTS (SELECT 1 FROM public.tool_shared_groups(t.id, t.owner_id, auth.uid())));
$$;
REVOKE EXECUTE ON FUNCTION public.can_request_tool(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.can_request_tool(uuid) TO authenticated, service_role;

-- Tools to show on one group's page.
CREATE OR REPLACE FUNCTION public.get_group_tools(p_group_id uuid)
RETURNS SETOF public.tools
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT t.*
  FROM public.tools t
  WHERE p_group_id IN (SELECT public.tool_shared_groups(t.id, t.owner_id, auth.uid()));
$$;
REVOKE EXECUTE ON FUNCTION public.get_group_tools(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_group_tools(uuid) TO authenticated, service_role;

-- For the caller: the groups each tool is visible through.
CREATE OR REPLACE FUNCTION public.get_tool_visible_groups(p_tool_ids uuid[])
RETURNS TABLE(tool_id uuid, group_id uuid, group_name text)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT t.id, g.id, g.name
  FROM public.tools t
  CROSS JOIN LATERAL public.tool_shared_groups(t.id, t.owner_id, auth.uid()) AS sg(gid)
  JOIN public.groups g ON g.id = sg.gid
  WHERE t.id = ANY(p_tool_ids)
  ORDER BY g.name;
$$;
REVOKE EXECUTE ON FUNCTION public.get_tool_visible_groups(uuid[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_tool_visible_groups(uuid[]) TO authenticated, service_role;

CREATE INDEX IF NOT EXISTS group_members_user_id_idx ON public.group_members (user_id);
CREATE INDEX IF NOT EXISTS tool_requests_requester_tool_idx ON public.tool_requests (requester_id, tool_id);

-- Tools: replace the "shares any group with the owner" rule.
DROP POLICY IF EXISTS "Group members can view tools" ON public.tools;
CREATE POLICY "Users can view tools shared with their groups"
  ON public.tools FOR SELECT TO authenticated
  USING (public.can_view_tool(id, owner_id));

-- Requests: can only be created for a tool visible through a shared group.
CREATE POLICY "Requests only for tools visible through a shared group"
  ON public.tool_requests AS RESTRICTIVE FOR INSERT TO authenticated
  WITH CHECK (public.can_request_tool(tool_id));

-- Projects matching: same body as before, group lookup now goes through tool_shared_groups.
CREATE OR REPLACE FUNCTION public.get_project_tool_matches(p_project_id uuid)
 RETURNS TABLE(project_tool_id uuid, match_kind text, tool_id uuid, tool_name text, tool_image_url text, owner_id uuid, owner_name text, group_id uuid, group_name text, is_available boolean)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
#variable_conflict use_column
DECLARE
  v_uid uuid := auth.uid();
  v_start date;
  v_end date;
BEGIN
  SELECT COALESCE(p.start_date, p.end_date), COALESCE(p.end_date, p.start_date)
    INTO v_start, v_end
  FROM public.projects p
  WHERE p.id = p_project_id AND p.owner_id = v_uid;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Project not found' USING ERRCODE = '42501';
  END IF;

  UPDATE public.project_tools pt
  SET status = 'owned',
      matched_tool_id = (SELECT t.id FROM public.tools t
                         WHERE t.owner_id = v_uid AND t.tool_type = pt.tool_type
                         ORDER BY t.created_at LIMIT 1)
  WHERE pt.project_id = p_project_id
    AND pt.request_id IS NULL
    AND pt.status IN ('needed','owned')
    AND EXISTS (SELECT 1 FROM public.tools t WHERE t.owner_id = v_uid AND t.tool_type = pt.tool_type)
    AND (pt.status <> 'owned' OR pt.matched_tool_id IS NULL
         OR NOT EXISTS (SELECT 1 FROM public.tools t WHERE t.id = pt.matched_tool_id AND t.owner_id = v_uid AND t.tool_type = pt.tool_type));

  UPDATE public.project_tools pt
  SET status = 'needed', matched_tool_id = NULL
  WHERE pt.project_id = p_project_id
    AND pt.status = 'owned'
    AND NOT EXISTS (SELECT 1 FROM public.tools t WHERE t.owner_id = v_uid AND t.tool_type = pt.tool_type);

  RETURN QUERY
  WITH rows AS (
    SELECT pt.id AS pt_id, pt.tool_type AS pt_type,
           EXISTS (SELECT 1 FROM public.tools t WHERE t.owner_id = v_uid AND t.tool_type = pt.tool_type) AS is_owned
    FROM public.project_tools pt
    WHERE pt.project_id = p_project_id
  ),
  owned AS (
    SELECT r.pt_id, 'owned'::text AS kind, o.id AS t_id, o.name AS t_name, o.image_url AS t_image,
           v_uid AS o_id, NULL::text AS o_name, NULL::uuid AS g_id, NULL::text AS g_name, true AS avail
    FROM rows r
    CROSS JOIN LATERAL (
      SELECT t.id, t.name, t.image_url FROM public.tools t
      WHERE t.owner_id = v_uid AND t.tool_type = r.pt_type
      ORDER BY t.created_at LIMIT 1
    ) o
    WHERE r.is_owned
  ),
  candidates AS (
    SELECT r.pt_id, t.id AS t_id, t.name AS t_name, t.image_url AS t_image, t.owner_id AS o_id,
           pr.display_name AS o_name, g.g_id, g.g_name,
           CASE
             WHEN v_start IS NOT NULL THEN NOT EXISTS (
               SELECT 1 FROM public.tool_requests tr
               WHERE tr.tool_id = t.id
                 AND tr.status IN ('approved','picked_up')
                 AND tr.start_date <= v_end AND tr.end_date >= v_start)
             ELSE t.status <> 'borrowed'
           END AS avail
    FROM rows r
    JOIN public.tools t ON t.tool_type = r.pt_type AND t.owner_id <> v_uid
    JOIN public.profiles pr ON pr.id = t.owner_id
    CROSS JOIN LATERAL (
      SELECT gr.id AS g_id, gr.name AS g_name
      FROM public.tool_shared_groups(t.id, t.owner_id, v_uid) AS sg(gid)
      JOIN public.groups gr ON gr.id = sg.gid
      ORDER BY gr.name
      LIMIT 1
    ) g
    WHERE NOT r.is_owned
  ),
  ranked AS (
    SELECT c.*, row_number() OVER (PARTITION BY c.pt_id ORDER BY c.avail DESC, c.o_name, c.t_id) AS rn
    FROM candidates c
  )
  SELECT o.pt_id, o.kind, o.t_id, o.t_name, o.t_image, o.o_id, o.o_name, o.g_id, o.g_name, o.avail FROM owned o
  UNION ALL
  SELECT k.pt_id, 'group'::text, k.t_id, k.t_name, k.t_image, k.o_id, k.o_name, k.g_id, k.g_name, k.avail
  FROM ranked k WHERE k.rn <= 3
  UNION ALL
  SELECT r.pt_id, 'none'::text, NULL::uuid, NULL::text, NULL::text, NULL::uuid, NULL::text, NULL::uuid, NULL::text, NULL::boolean
  FROM rows r
  WHERE NOT r.is_owned AND NOT EXISTS (SELECT 1 FROM candidates c WHERE c.pt_id = r.pt_id);
END;
$function$;