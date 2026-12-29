create table flight_delays (
  airport_code text not null,
  destination_code text not null,
  month date not null,
  departures integer not null check (departures >= 0),
  late_departures integer not null check (late_departures >= 0),
  cancelled integer not null check (cancelled >= 0),
  gate_to_takeoff_minutes integer not null check (gate_to_takeoff_minutes >= 0),
  waiting_minutes integer not null,
  arrivals integer not null check (arrivals >= 0),
  air_traffic_delay_minutes integer not null check (air_traffic_delay_minutes >= 0),
  primary key (airport_code, destination_code, month)
);

create table runways (
  airport_code text not null,
  name text not null,
  length_feet integer not null check (length_feet > 0),
  width_feet integer not null check (width_feet > 0),
  source_url text not null,
  primary key (airport_code, name)
);

grant select on flight_delays, runways to airport_app;
grant select, insert, delete on flight_delays, runways to airport_loader;

alter table flight_delays enable row level security;
alter table runways enable row level security;

create policy app_reads on flight_delays for select to airport_app using (true);
create policy app_reads on runways for select to airport_app using (true);
create policy loader_writes on flight_delays to airport_loader using (true) with check (true);
create policy loader_writes on runways to airport_loader using (true) with check (true);

create materialized view q2_congestion as
with window_months as (
  select month from (select month from flight_delays intersect select month from flight_routes) shared
  order by month desc
  limit 12
),
bounds as (
  select min(month) as first_month, max(month) as newest_month from window_months having count(*) > 0
),
delays as (
  select airport_code, count(distinct month) as months_with_delay_data, sum(departures) as measured_departures, sum(late_departures) as late_departures,
    sum(cancelled) as cancelled, sum(waiting_minutes) as waiting_minutes, sum(arrivals) as arrivals, sum(air_traffic_delay_minutes) as air_traffic_delay_minutes
  from flight_delays
  where month in (select month from window_months)
  group by airport_code
),
flights as (
  select airport_code, sum(flights) as takeoffs, sum(flights) filter (where not cargo) as passenger_takeoffs
  from flight_routes
  where month in (select month from window_months)
  group by airport_code
),
lengths as (
  select airport_code, array_agg(length_feet order by length_feet desc) as runway_lengths
  from runways
  group by airport_code
),
codes as (
  select airport_code from delays union select airport_code from flights union select airport_code from lengths
)
select codes.airport_code,
  bounds.first_month,
  bounds.newest_month,
  coalesce(delays.months_with_delay_data, 0)::integer as months_with_delay_data,
  delays.measured_departures::integer as measured_departures,
  delays.late_departures::integer as late_departures,
  delays.cancelled::integer as cancelled,
  delays.waiting_minutes::integer as waiting_minutes,
  delays.arrivals::integer as arrivals,
  delays.air_traffic_delay_minutes::integer as air_traffic_delay_minutes,
  coalesce(flights.takeoffs, 0)::integer as takeoffs,
  coalesce(flights.passenger_takeoffs, 0)::integer as passenger_takeoffs,
  lengths.runway_lengths
from codes
cross join bounds
left join delays using (airport_code)
left join flights using (airport_code)
left join lengths using (airport_code);

create unique index q2_congestion_by_airport on q2_congestion (airport_code);

do $$ begin
  if exists (select from pg_roles where rolname = 'anon') then revoke all on q2_congestion from anon, authenticated; end if;
end $$;

grant select on q2_congestion to airport_app;
grant select, maintain on q2_congestion to airport_loader;
