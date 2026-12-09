-- Blood Reading Log Stage 4 billing tables. Run in Supabase SQL Editor.
-- Users can read only their own subscription. Only Edge Functions (service role) write billing state.
create table if not exists public.bloodlog_subscriptions (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  plan text not null default 'free' check (plan in ('free','monthly','annual')),
  status text not null default 'inactive' check (status in ('inactive','pending','active','past_due','non_renewing','cancelled')),
  paystack_customer_code text,
  paystack_subscription_code text,
  current_period_end timestamptz,
  updated_at timestamptz not null default now()
);
alter table public.bloodlog_subscriptions enable row level security;
drop policy if exists "Users read own subscription" on public.bloodlog_subscriptions;
create policy "Users read own subscription" on public.bloodlog_subscriptions for select to authenticated using (auth.uid() = user_id);
revoke all on public.bloodlog_subscriptions from anon, authenticated;
grant select on public.bloodlog_subscriptions to authenticated;

create table if not exists public.bloodlog_payment_attempts (
  reference text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  email text not null,
  plan text not null check (plan in ('monthly','annual')),
  status text not null default 'pending' check (status in ('pending','success','failed')),
  created_at timestamptz not null default now()
);
alter table public.bloodlog_payment_attempts enable row level security;
revoke all on public.bloodlog_payment_attempts from anon, authenticated;
