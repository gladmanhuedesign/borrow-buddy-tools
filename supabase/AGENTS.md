# supabase

## Access rules
- Who can read a profile is decided only by `private.can_see_profile` (own, shared group, or a borrow request between the two); helper functions used by policies go in the `private` schema, not `public`. Why: functions in `public` are callable from outside, and screens must not assume every name is readable.
- Functions that only triggers call (such as `create_notification`) have execute revoked from `anon` and `authenticated`. Why: a callable one lets anyone write rows for other people.
- Files in `tool-images` are written only by their uploader (`owner_id`); server code that uploads for a person uses that person's client, not the admin client. Why: an admin upload has no owner, so its owner could never replace or delete it.
