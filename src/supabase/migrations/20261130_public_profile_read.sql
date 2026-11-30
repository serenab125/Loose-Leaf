-- Public profile fields and shelf contents may be viewed by signed-in readers.
-- Keep the profiles table itself restricted so private columns stay private.

create or replace function public.get_public_profiles(p_user_ids uuid[])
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
    p.photo_object
  from public.profiles as p
  where p.id = any(coalesce(p_user_ids, array[]::uuid[]));
$function$;

revoke all on function public.get_public_profiles(uuid[]) from public, anon;
grant execute on function public.get_public_profiles(uuid[]) to authenticated;

-- Profiles are public to signed-in readers, so their shelf names and books
-- must also be readable. Existing insert, update, and delete rules still
-- restrict shelf changes to the shelf owner.
grant select on table public.shelves, public.shelf_books to authenticated;

drop policy if exists shelves_select_policy on public.shelves;
create policy shelves_select_policy
on public.shelves
for select
to authenticated
using (true);

drop policy if exists shelf_books_select_policy on public.shelf_books;
create policy shelf_books_select_policy
on public.shelf_books
for select
to authenticated
using (true);
