create table airport_hours (
  airport_id integer not null references airports (id),
  month date not null,
  hour smallint not null,
  departures integer not null,
  late_departures integer not null,
  taxi_out_minutes integer not null,
  cancelled integer not null,
  arrivals integer not null,
  air_traffic_delay_minutes integer not null,
  primary key (airport_id, month, hour)
);

create table quiet_taxi (
  airport_id integer not null references airports (id),
  month date not null,
  minutes integer not null,
  primary key (airport_id, month)
);

grant select on airport_hours, quiet_taxi to airport_app;
grant select, insert, update on airport_hours, quiet_taxi to airport_loader;

alter table airport_hours enable row level security;
alter table quiet_taxi enable row level security;

create policy app_reads on airport_hours for select to airport_app using (true);
create policy app_reads on quiet_taxi for select to airport_app using (true);

create policy loader_writes on airport_hours to airport_loader using (true) with check (true);
create policy loader_writes on quiet_taxi to airport_loader using (true) with check (true);
