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

create table airport_gates (
  airport_id integer primary key references airports (id),
  gates integer not null check (gates > 0),
  source_url text not null
);

grant select on airport_gates to airport_app;
grant select, insert, update on airport_gates to airport_loader;

alter table airport_gates enable row level security;

create policy app_reads on airport_gates for select to airport_app using (true);
create policy loader_writes on airport_gates to airport_loader using (true) with check (true);

insert into regions (name) values
  ('New England'),
  ('Middle Atlantic'),
  ('East North Central'),
  ('West North Central'),
  ('South Atlantic'),
  ('East South Central'),
  ('West South Central'),
  ('Mountain'),
  ('Pacific');

insert into states (code, name, region) values
  ('CT', 'Connecticut', 'New England'),
  ('MA', 'Massachusetts', 'New England'),
  ('ME', 'Maine', 'New England'),
  ('NH', 'New Hampshire', 'New England'),
  ('RI', 'Rhode Island', 'New England'),
  ('VT', 'Vermont', 'New England'),
  ('NJ', 'New Jersey', 'Middle Atlantic'),
  ('NY', 'New York', 'Middle Atlantic'),
  ('PA', 'Pennsylvania', 'Middle Atlantic'),
  ('IL', 'Illinois', 'East North Central'),
  ('IN', 'Indiana', 'East North Central'),
  ('MI', 'Michigan', 'East North Central'),
  ('OH', 'Ohio', 'East North Central'),
  ('WI', 'Wisconsin', 'East North Central'),
  ('IA', 'Iowa', 'West North Central'),
  ('KS', 'Kansas', 'West North Central'),
  ('MN', 'Minnesota', 'West North Central'),
  ('MO', 'Missouri', 'West North Central'),
  ('ND', 'North Dakota', 'West North Central'),
  ('NE', 'Nebraska', 'West North Central'),
  ('SD', 'South Dakota', 'West North Central'),
  ('DC', 'District of Columbia', 'South Atlantic'),
  ('DE', 'Delaware', 'South Atlantic'),
  ('FL', 'Florida', 'South Atlantic'),
  ('GA', 'Georgia', 'South Atlantic'),
  ('MD', 'Maryland', 'South Atlantic'),
  ('NC', 'North Carolina', 'South Atlantic'),
  ('SC', 'South Carolina', 'South Atlantic'),
  ('VA', 'Virginia', 'South Atlantic'),
  ('WV', 'West Virginia', 'South Atlantic'),
  ('AL', 'Alabama', 'East South Central'),
  ('KY', 'Kentucky', 'East South Central'),
  ('MS', 'Mississippi', 'East South Central'),
  ('TN', 'Tennessee', 'East South Central'),
  ('AR', 'Arkansas', 'West South Central'),
  ('LA', 'Louisiana', 'West South Central'),
  ('OK', 'Oklahoma', 'West South Central'),
  ('TX', 'Texas', 'West South Central'),
  ('AZ', 'Arizona', 'Mountain'),
  ('CO', 'Colorado', 'Mountain'),
  ('ID', 'Idaho', 'Mountain'),
  ('MT', 'Montana', 'Mountain'),
  ('NM', 'New Mexico', 'Mountain'),
  ('NV', 'Nevada', 'Mountain'),
  ('UT', 'Utah', 'Mountain'),
  ('WY', 'Wyoming', 'Mountain'),
  ('AK', 'Alaska', 'Pacific'),
  ('CA', 'California', 'Pacific'),
  ('HI', 'Hawaii', 'Pacific'),
  ('OR', 'Oregon', 'Pacific'),
  ('WA', 'Washington', 'Pacific');
