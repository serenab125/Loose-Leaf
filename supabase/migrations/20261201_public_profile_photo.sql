begin;

drop function public.get_public_profiles(uuid[]);

create function public.get_public_profiles(p_user_ids uuid[])
returns table (
  id uuid,
  full_name text,
  bio text,
  photo_object text
)
language sql
stable
security definer
set search_path = ''
as $function$
  select
    p.id,
    p.full_name,
    p.bio,
    p.photo_object::text
  from public.profiles as p
  where p.id = any(
    coalesce(p_user_ids, array[]::uuid[])
  );
$function$;

revoke all on function public.get_public_profiles(uuid[])
from public, anon;

grant execute on function public.get_public_profiles(uuid[])
to authenticated;

commit;
