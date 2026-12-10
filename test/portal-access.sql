-- Run in a disposable Postgres/Supabase database after applying the migrations.
begin;

do $$
declare
  relation text;
  db_role text;
  permission text;
begin
  foreach relation in array array['contact_messages', 'partnership_proposals', 'bde_members'] loop
    if not (select relrowsecurity from pg_class where oid = ('public.' || relation)::regclass) then
      raise exception 'RLS is disabled for %', relation;
    end if;
    foreach db_role in array array['anon', 'authenticated'] loop
      foreach permission in array array['SELECT', 'INSERT', 'UPDATE', 'DELETE', 'TRUNCATE', 'REFERENCES', 'TRIGGER'] loop
        if has_table_privilege(db_role, 'public.' || relation, permission) then
          raise exception '% has % on %', db_role, permission, relation;
        end if;
      end loop;
    end loop;
    foreach permission in array array['SELECT', 'INSERT', 'UPDATE', 'DELETE', 'TRUNCATE', 'REFERENCES', 'TRIGGER'] loop
      if has_table_privilege('service_role', 'public.' || relation, permission) <>
        (permission = 'INSERT' or (relation = 'bde_members' and permission in ('SELECT', 'UPDATE'))) then
        raise exception 'Unexpected service_role privilege % on %', permission, relation;
      end if;
    end loop;
  end loop;
  if has_function_privilege('anon', 'public.search_bde_members(text)', 'execute')
    or has_function_privilege('authenticated', 'public.search_bde_members(text)', 'execute')
    or not has_function_privilege('service_role', 'public.search_bde_members(text)', 'execute') then
    raise exception 'Unexpected member search privileges';
  end if;
end $$;

set local role service_role;
insert into public.contact_messages (id, name, email, subject, message) values
  ('a4de92e2-47aa-85f1-ac7d-09e94b09d64f', 'Élodie O''Connor', 'contact@example.test', 'Une question', repeat('🌿', 5000));
insert into public.partnership_proposals (organization, name, email, committee, proposal) values
  ('L’association Santé', 'Yasmine Aït', 'asso@example.test', 'DentAid', 'Une action commune.');
insert into public.bde_members (name, email, committee) values ('Élise d’Aït', 'membre@example.test', 'DentAid');

do $$
begin
  begin
    perform id from public.contact_messages;
    raise exception 'service_role could read submissions';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into public.contact_messages (id, name, email, subject, message) values
      ('a4de92e2-47aa-85f1-ac7d-09e94b09d64f', 'Élodie O''Connor', 'contact@example.test', 'Une question', 'Un nouvel essai.');
    raise exception 'Submission primary key permitted a duplicate';
  exception when unique_violation then null;
  end;
  begin
    insert into public.partnership_proposals (organization, name, email, committee, proposal) values
      ('L’association Santé', 'Yasmine Aït', 'asso@example.test', 'Autre', 'Une action commune.');
    raise exception 'The database accepted an unknown committee';
  exception when check_violation then null;
  end;
  if not exists (select from public.search_bde_members('ÉLISE D’AÏT') where email = 'membre@example.test') then
    raise exception 'Case-insensitive search did not find the synthetic member';
  end if;
end $$;

rollback;
