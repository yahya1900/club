alter table public.bde_members
  add column age smallint check (age between 1 and 120),
  add column phone text check (char_length(phone) <= 35),
  add column study_year text check (char_length(study_year) <= 50),
  add column bde_role text check (char_length(bde_role) <= 80),
  add column updated_at timestamptz not null default now();

create function public.stamp_bde_member_update() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := clock_timestamp();
  if new.status = 'pending' then
    new.accepted_at := null;
  elsif old.status = 'accepted' then
    new.accepted_at := old.accepted_at;
  else
    new.accepted_at := coalesce(new.accepted_at, new.updated_at);
  end if;
  return new;
end;
$$;

create trigger stamp_bde_member_update
  before update on public.bde_members
  for each row execute function public.stamp_bde_member_update();
