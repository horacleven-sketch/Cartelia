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

-- Preuves de paiement FedaPay (webhook). Le retour navigateur ne fait pas foi.
create table if not exists public.fedapay_payments (
  transaction_id text primary key,
  provider text default 'fedapay',
  reference text,
  status text,
  amount bigint,
  currency text,
  customer_email text,
  event_name text,
  metadata jsonb default '{}'::jsonb,
  updated_at timestamptz
);
create index if not exists fedapay_payments_status_idx
  on public.fedapay_payments (status);
alter table public.fedapay_payments enable row level security;

-- Crée le bucket public pour les visuels d’impression.
insert into storage.buckets (id, name, public)
values ('cartelia-artwork', 'cartelia-artwork', true)
on conflict (id) do nothing;
