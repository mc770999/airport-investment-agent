alter materialized view q1_expansion rename to airport_annual_traffic;
alter materialized view q2_congestion rename to airport_congestion;
alter materialized view q3_long_flights rename to route_annual_totals;
alter materialized view q4_route_months rename to route_monthly_passengers;

alter index q2_congestion_by_airport rename to airport_congestion_by_airport;
alter index q3_long_flights_by_route rename to route_annual_totals_by_route;
alter index q4_route_months_by_route rename to route_monthly_passengers_by_route;

-- The deployed app reads the old names until the new code is live. Drop these views after that.
create view q1_expansion with (security_invoker = true) as select * from airport_annual_traffic;
create view q2_congestion with (security_invoker = true) as select * from airport_congestion;
create view q3_long_flights with (security_invoker = true) as select * from route_annual_totals;
create view q4_route_months with (security_invoker = true) as select * from route_monthly_passengers;

do $$ begin
  if exists (select from pg_roles where rolname = 'anon') then revoke all on q1_expansion, q2_congestion, q3_long_flights, q4_route_months from anon, authenticated; end if;
end $$;

grant select on q1_expansion, q2_congestion, q3_long_flights, q4_route_months to airport_app;
