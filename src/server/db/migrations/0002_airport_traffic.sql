do $$ begin
  if not exists (select from pg_roles where rolname = 'airport_loader') then create role airport_loader nologin; end if;
end $$;

create table airport_traffic (
  airport_code text not null,
  month date not null,
  passengers integer not null check (passengers >= 0),
  seats integer not null check (seats >= 0),
  primary key (airport_code, month)
);

grant usage on schema public to airport_loader;
grant select on airport_traffic to airport_app;
grant select, insert, update on airport_traffic to airport_loader;

alter table airport_traffic enable row level security;

create policy app_reads on airport_traffic for select to airport_app using (true);
create policy loader_writes on airport_traffic to airport_loader using (true) with check (true);
