create table countries (
  code text primary key,
  name text not null
);

create table regions (
  name text primary key
);

create table states (
  code text primary key,
  name text not null,
  region text references regions (name)
);

create table city_areas (
  id integer primary key,
  name text not null
);

create table airports (
  id integer primary key,
  code text not null,
  faa_code text,
  name text not null,
  city text not null,
  city_area_id integer not null references city_areas (id),
  state_code text references states (code),
  country_code text not null references countries (code),
  latitude double precision,
  longitude double precision,
  public_use boolean,
  closed boolean not null,
  updated_at timestamptz not null default now()
);

create index states_by_region on states (region);
create index airports_by_code on airports (code);
create index airports_by_faa_code on airports (faa_code);
create index airports_by_state on airports (state_code);
create index airports_by_city_area on airports (city_area_id);
create index airports_by_country on airports (country_code);

do $$ begin
  if not exists (select from pg_roles where rolname = 'airport_app') then create role airport_app nologin; end if;
  if not exists (select from pg_roles where rolname = 'airport_loader') then create role airport_loader nologin; end if;
end $$;

grant usage on schema public to airport_app, airport_loader;
grant select on countries, regions, states, city_areas, airports to airport_app;
grant select, insert, update on countries, regions, states, city_areas, airports to airport_loader;

alter table countries enable row level security;
alter table regions enable row level security;
alter table states enable row level security;
alter table city_areas enable row level security;
alter table airports enable row level security;

create policy app_reads on countries for select to airport_app using (true);
create policy app_reads on regions for select to airport_app using (true);
create policy app_reads on states for select to airport_app using (true);
create policy app_reads on city_areas for select to airport_app using (true);
create policy app_reads on airports for select to airport_app using (true);

create policy loader_writes on countries to airport_loader using (true) with check (true);
create policy loader_writes on regions to airport_loader using (true) with check (true);
create policy loader_writes on states to airport_loader using (true) with check (true);
create policy loader_writes on city_areas to airport_loader using (true) with check (true);
create policy loader_writes on airports to airport_loader using (true) with check (true);
