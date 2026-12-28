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
