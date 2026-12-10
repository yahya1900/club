create table public.bde_members (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  name text not null check (char_length(btrim(name)) between 1 and 120),
  email text not null unique check (char_length(email) between 1 and 254 and email = lower(btrim(email))),
  committee text not null check (committee in (
    'BDE dans son ensemble', 'DentAid', 'Dentamine', 'Dentelligence', 'DentaBridge'
  )),
  status text not null default 'pending' check (status in ('pending', 'accepted')),
  accepted_at timestamptz,
  check ((status = 'accepted') = (accepted_at is not null))
);

alter table public.bde_members enable row level security;
revoke all on public.bde_members from public, anon, authenticated;
grant select, insert, update on public.bde_members to service_role;
