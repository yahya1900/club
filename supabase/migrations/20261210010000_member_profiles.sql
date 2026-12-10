alter table public.bde_members
  add column description text check (char_length(description) <= 1000),
  add column photo_type text check (photo_type in ('image/jpeg', 'image/png', 'image/webp')),
  add column photo_data bytea check (octet_length(photo_data) between 1 and 2097152),
  add constraint bde_members_photo_pair check ((photo_type is null) = (photo_data is null));
