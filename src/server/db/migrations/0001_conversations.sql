do $$ begin
  if not exists (select from pg_roles where rolname = 'airport_app') then create role airport_app nologin; end if;
end $$;

grant usage on schema public to airport_app;

create table users (
  id uuid primary key,
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now()
);

create table conversations (
  id uuid primary key,
  user_id uuid not null references users (id) on delete cascade,
  title text not null,
  visibility text not null default 'private' check (visibility in ('private', 'shared')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index conversations_by_user on conversations (user_id, updated_at desc);

create table messages (
  conversation_id uuid not null references conversations (id) on delete cascade,
  id text not null,
  position bigint generated always as identity,
  role text not null check (role in ('user', 'assistant')),
  parts json not null,
  created_at timestamptz not null default now(),
  primary key (conversation_id, id)
);

grant select, insert, update, delete on users, conversations, messages to airport_app;

alter table users enable row level security;
alter table conversations enable row level security;
alter table messages enable row level security;

create policy app_only on users to airport_app using (true) with check (true);
create policy app_only on conversations to airport_app using (true) with check (true);
create policy app_only on messages to airport_app using (true) with check (true);
