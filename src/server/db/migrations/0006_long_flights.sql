create materialized view q3_long_flights as
with recent as (
  select airport_code, destination_code, month, miles, flights, passengers,
    case when cargo then 'cargo' when seats > 0 then 'passenger' else 'without_seats' end as flight_type
  from flight_routes
  where month > (select max(month) from flight_routes) - interval '12 months'
)
select airport_code, destination_code, flight_type,
  max(miles) as miles,
  sum(flights)::integer as flights,
  sum(passengers)::integer as passengers,
  min(month) as first_month,
  max(month) as newest_month
from recent
group by airport_code, destination_code, flight_type;

create unique index q3_long_flights_by_route on q3_long_flights (airport_code, destination_code, flight_type);

do $$ begin
  if exists (select from pg_roles where rolname = 'anon') then revoke all on q3_long_flights from anon, authenticated; end if;
end $$;

grant select on q3_long_flights to airport_app;
grant select, maintain on q3_long_flights to airport_loader;
