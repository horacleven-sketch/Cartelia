-- Cartelia — table de suivi des paiements Mobile Money
-- À exécuter dans l’éditeur SQL de ton projet Supabase.

create table if not exists public.momo_payments (
  reference_id text primary key,
  provider text default 'mtn',
  external_id text,
  amount numeric,
  currency text default 'EUR',
  phone text,
  status text default 'PENDING',
  email text,
  items_json text,
  financial_transaction_id text,
  created_at timestamptz default now(),
  updated_at timestamptz
);

-- La clé service_role contourne RLS : on active tout de même RLS pour la sécurité.
alter table public.momo_payments enable row level security;

-- Preuves de paiement Stripe (webhook). Le retour navigateur ne fait pas foi.
create table if not exists public.stripe_payments (
  session_id text primary key,
  payment_intent text,
  mode text,
  payment_status text,
  status text,
  amount_total bigint,
  currency text,
  customer_email text,
  event_type text,
  metadata jsonb default '{}'::jsonb,
  refunded boolean default false,
  updated_at timestamptz
);
create index if not exists stripe_payments_payment_intent_idx
  on public.stripe_payments (payment_intent);
alter table public.stripe_payments enable row level security;

-- Crée le bucket public pour les visuels d’impression.
insert into storage.buckets (id, name, public)
values ('cartelia-artwork', 'cartelia-artwork', true)
on conflict (id) do nothing;
