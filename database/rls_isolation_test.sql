-- OPTIONAL manual test: proves one user cannot see or change another user's data.
-- Run AFTER schema.sql, in the Supabase SQL Editor. Everything is rolled back at the end.
-- Result: the editor shows NOTICE lines; any failure raises an EXCEPTION.

begin;

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a1', 'rls-user-a@example.test'),
  ('00000000-0000-0000-0000-0000000000b2', 'rls-user-b@example.test');

-- Act as user A
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);
insert into public.saved_schemes (user_id, scheme_id) values (auth.uid(), 'pm-kisan');
insert into public.application_tracking (user_id, scheme_id, status) values (auth.uid(), 'pm-kisan', 'planning');

-- Act as user B
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b2","role":"authenticated"}', true);

do $$
declare n integer;
begin
  select count(*) into n from public.saved_schemes;
  if n <> 0 then raise exception 'FAIL: user B can see % saved rows of user A', n; end if;

  select count(*) into n from public.application_tracking;
  if n <> 0 then raise exception 'FAIL: user B can see % tracking rows of user A', n; end if;

  update public.application_tracking set status = 'approved';
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'FAIL: user B updated % rows of user A', n; end if;

  delete from public.saved_schemes;
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'FAIL: user B deleted % rows of user A', n; end if;

  begin
    insert into public.saved_schemes (user_id, scheme_id)
    values ('00000000-0000-0000-0000-0000000000a1', 'pmfby');
    raise exception 'FAIL: user B inserted a row for user A';
  exception when insufficient_privilege or check_violation then
    null; -- expected: blocked by row level security
  end;

  begin
    update public.schemes set name = 'hacked' where id = 'pm-kisan';
    get diagnostics n = row_count;
    if n <> 0 then raise exception 'FAIL: a normal user modified official scheme data'; end if;
  exception when insufficient_privilege then
    null; -- expected
  end;

  raise notice 'PASS: row level security isolates users and protects scheme data';
end $$;

rollback;
