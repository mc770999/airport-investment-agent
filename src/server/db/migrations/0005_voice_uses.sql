create table voice_uses (
  day date not null,
  visitor text not null,
  uses integer not null default 1,
  primary key (day, visitor)
);

grant select, insert, update, delete on voice_uses to airport_app;

alter table voice_uses enable row level security;

create policy app_only on voice_uses to airport_app using (true) with check (true);
