delete from voice_uses;

alter table voice_uses add column user_id uuid not null references users (id) on delete cascade;

alter table voice_uses drop constraint voice_uses_pkey;
alter table voice_uses add primary key (day, visitor, user_id);

create index voice_uses_by_user on voice_uses (user_id);
