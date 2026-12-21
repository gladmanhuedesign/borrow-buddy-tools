-- 1 and 2. Tool photos: only the uploader may replace or delete a file.
DROP POLICY IF EXISTS "Users can upload tool images" ON storage.objects;
DROP POLICY IF EXISTS "Users can update their own tool images" ON storage.objects;
DROP POLICY IF EXISTS "Users can delete their own tool images" ON storage.objects;

CREATE POLICY "Signed-in people add their own tool photos" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'tool-images' AND owner_id = (SELECT auth.uid())::text);

CREATE POLICY "People replace only their own tool photos" ON storage.objects
  FOR UPDATE TO authenticated
  USING (bucket_id = 'tool-images' AND owner_id = (SELECT auth.uid())::text)
  WITH CHECK (bucket_id = 'tool-images' AND owner_id = (SELECT auth.uid())::text);

CREATE POLICY "People delete only their own tool photos" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'tool-images' AND owner_id = (SELECT auth.uid())::text);

-- 3. Profiles: visible only to people with a connection (same group, or a borrow request between them).
-- The helper sits outside the exposed API schema and reads memberships and requests with the
-- owner's rights, so the profile rule does not depend on (or recurse into) other tables' rules.
CREATE SCHEMA IF NOT EXISTS private;
REVOKE ALL ON SCHEMA private FROM PUBLIC;
GRANT USAGE ON SCHEMA private TO authenticated, service_role;

CREATE OR REPLACE FUNCTION private.can_see_profile(p_profile_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
      SELECT 1
      FROM public.group_members me
      JOIN public.group_members them ON them.group_id = me.group_id
      WHERE me.user_id = auth.uid() AND them.user_id = p_profile_id)
    OR EXISTS (
      SELECT 1
      FROM public.tool_requests r
      JOIN public.tools t ON t.id = r.tool_id
      WHERE (r.requester_id = auth.uid() AND t.owner_id = p_profile_id)
         OR (t.owner_id = auth.uid() AND r.requester_id = p_profile_id));
$$;

REVOKE ALL ON FUNCTION private.can_see_profile(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION private.can_see_profile(uuid) TO authenticated, service_role;

DROP POLICY IF EXISTS "Anyone can view profiles" ON public.profiles;
CREATE POLICY "People see their own profile and people they know" ON public.profiles
  FOR SELECT TO authenticated
  USING (id = (SELECT auth.uid()) OR private.can_see_profile(id));

-- 5. Notifications are written only by the database's own request, message and invite steps.
REVOKE EXECUTE ON FUNCTION public.create_notification(uuid, text, text, text, jsonb) FROM PUBLIC, anon, authenticated;

-- 6. Group membership: adding yourself needs to be the group's creator or to hold an invitation.
DROP POLICY IF EXISTS "Group creators and admins can add members" ON public.group_members;
CREATE POLICY "Group creators and admins can add members" ON public.group_members
  FOR INSERT TO authenticated
  WITH CHECK (public.is_group_creator(group_id, (SELECT auth.uid())) OR public.is_group_admin(group_id));

DROP POLICY IF EXISTS "Users can join groups via invitation" ON public.group_members;
CREATE POLICY "Users can join groups via invitation" ON public.group_members
  FOR INSERT TO authenticated
  WITH CHECK (
    user_id = (SELECT auth.uid())
    AND role = 'member'
    AND EXISTS (
      SELECT 1 FROM public.group_invites
      WHERE group_invites.group_id = group_members.group_id
        AND group_invites.email = auth.email()));