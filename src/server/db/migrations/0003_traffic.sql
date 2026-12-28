create table data_sources (
  name text primary key,
  title text not null,
  url text not null,
  covers_until date not null,
  loaded_at timestamptz not null default now()
);

create table airport_months (
  airport_id integer not null references airports (id),
  month date not null,
  departures integer not null,
  passengers integer not null,
  seats integer not null,
  international_passengers integer not null,
  primary key (airport_id, month)
);

create table route_months (
  origin_id integer not null references airports (id),
  destination_id integer not null references airports (id),
  month date not null,
  cargo_only boolean not null,
  miles integer not null,
  departures integer not null,
  passengers integer not null,
  seats integer not null,
  primary key (origin_id, month, destination_id, cargo_only)
);

create table forecasts (
  airport_id integer not null references airports (id),
  year integer not null,
  passengers integer not null,
  is_forecast boolean not null,
  primary key (airport_id, year)
);

create index airport_months_by_month on airport_months (month);

grant select on data_sources, airport_months, route_months, forecasts to airport_app;
grant select, insert, update on data_sources, airport_months, route_months, forecasts to airport_loader;

alter table data_sources enable row level security;
alter table airport_months enable row level security;
alter table route_months enable row level security;
alter table forecasts enable row level security;

create policy app_reads on data_sources for select to airport_app using (true);
create policy app_reads on airport_months for select to airport_app using (true);
create policy app_reads on route_months for select to airport_app using (true);
create policy app_reads on forecasts for select to airport_app using (true);

create policy loader_writes on data_sources to airport_loader using (true) with check (true);
create policy loader_writes on airport_months to airport_loader using (true) with check (true);
create policy loader_writes on route_months to airport_loader using (true) with check (true);
create policy loader_writes on forecasts to airport_loader using (true) with check (true);
