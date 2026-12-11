-- Blood Reading Log Stage 5 admin access.
-- Run after supabase-schema.sql and billing-schema.sql.
-- IMPORTANT: This is metadata-only administration. Do not add policies that expose medical readings.

create table if not exists public.bloodlog_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.bloodlog_admins enable row level security;
revoke all on public.bloodlog_admins from anon, authenticated;
grant select on public.bloodlog_admins to authenticated;

drop policy if exists "Admins can verify own admin role" on public.bloodlog_admins;
create policy "Admins can verify own admin role"
on public.bloodlog_admins for select to authenticated
using (auth.uid() = user_id);

-- Admins may read customer billing metadata. They cannot update billing state from the browser.
drop policy if exists "Admins read subscription metadata" on public.bloodlog_subscriptions;
create policy "Admins read subscription metadata"
on public.bloodlog_subscriptions for select to authenticated
using (exists (select 1 from public.bloodlog_admins a where a.user_id = auth.uid()));

drop policy if exists "Admins read payment attempt metadata" on public.bloodlog_payment_attempts;
create policy "Admins read payment attempt metadata"
on public.bloodlog_payment_attempts for select to authenticated
using (exists (select 1 from public.bloodlog_admins a where a.user_id = auth.uid()));
grant select on public.bloodlog_payment_attempts to authenticated;

-- Bootstrap: replace the email with the exact email of an already-created Auth user,
-- then run this statement as the project owner in the Supabase SQL Editor.
-- INSERT INTO public.bloodlog_admins (user_id)
-- SELECT id FROM auth.users WHERE email = 'owner@example.com'
-- ON CONFLICT (user_id) DO NOTHING;

-- To revoke admin access:
-- DELETE FROM public.bloodlog_admins
-- WHERE user_id = (SELECT id FROM auth.users WHERE email = 'owner@example.com');
