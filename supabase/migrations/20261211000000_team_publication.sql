alter table public.bde_members
  add column is_public boolean not null default false;

comment on column public.bde_members.is_public is
  'Explicit approval to show an accepted member’s public profile on the BDE website.';
