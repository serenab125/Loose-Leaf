create or replace function public.get_public_profiles(p_user_ids uuid[])
returns table (
  id uuid,
  full_name text,
  bio text
)
language sql
stable
security definer
set search_path = ''
as $function$
  select
    p.id,
    p.full_name,
    p.bio
  from public.profiles as p
  where p.id = any(coalesce(p_user_ids, array[]::uuid[]));
$function$;

revoke all on function public.get_public_profiles(uuid[])
  from public, anon;

grant execute on function public.get_public_profiles(uuid[])
  to authenticated;

grant select on table public.shelves, public.shelf_books
  to authenticated;

do $migration$
begin
  if not exists (
    select 1 from pg_catalog.pg_policies
    where schemaname = 'public'
      and tablename = 'shelves'
      and policyname = 'shelves_public_read_authenticated'
  ) then
    execute 'create policy shelves_public_read_authenticated
      on public.shelves
      for select
      to authenticated
      using (true)';
  end if;

  if not exists (
    select 1 from pg_catalog.pg_policies
    where schemaname = 'public'
      and tablename = 'shelf_books'
      and policyname = 'shelf_books_public_read_authenticated'
  ) then
    execute 'create policy shelf_books_public_read_authenticated
      on public.shelf_books
      for select
      to authenticated
      using (true)';
  end if;
end;
$migration$;