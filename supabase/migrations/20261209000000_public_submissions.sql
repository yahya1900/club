create table public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  name text not null check (char_length(btrim(name)) between 1 and 120),
  email text not null check (char_length(btrim(email)) between 1 and 254),
  subject text not null check (char_length(btrim(subject)) between 1 and 200),
  message text not null check (char_length(btrim(message)) between 1 and 5000)
);

create table public.partnership_proposals (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  organization text not null check (char_length(btrim(organization)) between 1 and 160),
  name text not null check (char_length(btrim(name)) between 1 and 120),
  email text not null check (char_length(btrim(email)) between 1 and 254),
  committee text not null check (committee in (
    'BDE dans son ensemble', 'DentAid', 'Dentamine', 'Dentelligence', 'DentaBridge'
  )),
  proposal text not null check (char_length(btrim(proposal)) between 1 and 5000)
);

alter table public.contact_messages enable row level security;
alter table public.partnership_proposals enable row level security;

revoke all on public.contact_messages, public.partnership_proposals from anon, authenticated;
grant insert on public.contact_messages, public.partnership_proposals to service_role;
