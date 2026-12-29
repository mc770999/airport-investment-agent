create materialized view q4_route_months as
select airport_code, destination_code, month, flights, passengers, seats
from flight_routes
where not cargo and seats > 0 and month > (select max(month) from flight_routes) - interval '12 months';

create unique index q4_route_months_by_route on q4_route_months (airport_code, destination_code, month);

do $$ begin
  if exists (select from pg_roles where rolname = 'anon') then revoke all on q4_route_months from anon, authenticated; end if;
end $$;

grant select on q4_route_months to airport_app;
grant select, maintain on q4_route_months to airport_loader;
