create table flight_routes (
  airport_code text not null,
  destination_code text not null,
  month date not null,
  cargo boolean not null,
  miles integer not null check (miles >= 0),
  international boolean not null,
  flights integer not null check (flights > 0),
  passengers integer not null check (passengers >= 0),
  seats integer not null check (seats >= 0),
  primary key (airport_code, destination_code, month, cargo)
);

grant select on flight_routes to airport_app;
grant select, insert, delete on flight_routes to airport_loader;

alter table flight_routes enable row level security;

create policy app_reads on flight_routes for select to airport_app using (true);
create policy loader_writes on flight_routes to airport_loader using (true) with check (true);

create materialized view q1_expansion as
with months as (
  select airport_code, month,
    sum(passengers) as passengers, sum(seats) as seats, sum(passengers) filter (where international) as international_passengers,
    (extract(year from age(max(max(month)) over (), month)))::integer as years_ago
  from flight_routes
  where not cargo
  group by airport_code, month
),
years as (
  select airport_code, years_ago, count(*) as months, min(month) as first_month, max(month) as newest_month,
    sum(passengers) as passengers, sum(seats) as seats, sum(international_passengers) as international_passengers
  from months
  where years_ago < 4
  group by airport_code, years_ago
),
busiest as (
  select distinct on (airport_code) airport_code, month, passengers, seats
  from months
  where years_ago = 0
  order by airport_code, passengers desc, month desc
)
select years.airport_code,
  sum(years.months)::integer as months,
  min(years.first_month) as first_month,
  max(years.newest_month) as newest_month,
  array_agg(years.passengers::integer order by years.years_ago desc) as passengers_by_year,
  array_agg(years.seats::integer order by years.years_ago desc) as seats_by_year,
  coalesce(sum(years.international_passengers) filter (where years.years_ago = 0), 0)::integer as international_passengers,
  busiest.month as busiest_month,
  busiest.passengers::integer as busiest_month_passengers,
  busiest.seats::integer as busiest_month_seats
from years join busiest using (airport_code)
group by years.airport_code, busiest.month, busiest.passengers, busiest.seats;

do $$ begin
  if exists (select from pg_roles where rolname = 'anon') then revoke all on q1_expansion from anon, authenticated; end if;
end $$;

grant select on q1_expansion to airport_app;
grant select, maintain on q1_expansion to airport_loader;
