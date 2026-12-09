-- Stage 7: record acceptance of published policy versions.
-- Run after supabase-schema.sql and billing-schema.sql.
create table if not exists public.bloodlog_policy_acceptances (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  privacy_version text not null,
  terms_version text not null,
  accepted_at timestamptz not null default now(),
  source text not null default 'web'
);
alter table public.bloodlog_policy_acceptances enable row level security;
revoke all on public.bloodlog_policy_acceptances from anon;
grant select, insert on public.bloodlog_policy_acceptances to authenticated;
drop policy if exists "Users read own policy acceptances" on public.bloodlog_policy_acceptances;
create policy "Users read own policy acceptances"
on public.bloodlog_policy_acceptances for select to authenticated
using (auth.uid() = user_id);
drop policy if exists "Users insert own policy acceptances" on public.bloodlog_policy_acceptances;
create policy "Users insert own policy acceptances"
on public.bloodlog_policy_acceptances for insert to authenticated
with check (auth.uid() = user_id);

-- Prevent duplicate acceptance rows for the same published policy versions.
create unique index if not exists bloodlog_policy_acceptance_version_unique
on public.bloodlog_policy_acceptances (user_id, privacy_version, terms_version);
