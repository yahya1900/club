-- Replace any table privileges inherited from the project's original default grants.
alter table public.contact_messages enable row level security;
alter table public.partnership_proposals enable row level security;
alter table public.bde_members enable row level security;

revoke all on table public.contact_messages, public.partnership_proposals, public.bde_members
  from public, anon, authenticated, service_role;
grant insert on table public.contact_messages, public.partnership_proposals to service_role;
grant select, insert, update on table public.bde_members to service_role;

-- A POST RPC keeps the search term out of the Data API URL. This runs with caller privileges.
create function public.search_bde_members(search_term text) returns setof public.bde_members
language sql stable security invoker set search_path = '' as $$
  select member.* from public.bde_members as member
  where strpos(lower(member.name), lower(search_term)) > 0
     or strpos(lower(member.email), lower(search_term)) > 0;
$$;

revoke all on function public.search_bde_members(text) from public, anon, authenticated, service_role;
grant execute on function public.search_bde_members(text) to service_role;
