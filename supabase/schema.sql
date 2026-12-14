-- Schéma Supabase pour WonderVibes Getaway.
-- À exécuter dans l'éditeur SQL de Supabase.

create table if not exists public.trips (
  slug text primary key,
  title text not null,
  country text not null,
  start_date date not null,
  end_date date not null,
  price_fcfa integer not null check (price_fcfa > 0),
  seats_total integer,
  pitch text,
  included text[] not null default '{}',
  programme text[] not null default '{}',
  poster_url text,
  cover_url text,
  published boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  reference text unique not null,
  trip_slug text not null,
  travelers integer not null check (travelers between 1 and 10),
  amount integer not null,
  first_name text not null,
  last_name text not null,
  email text not null,
  phone text not null,
  payment_method text not null check (payment_method in ('tmoney', 'flooz', 'card')),
  payment_provider_id text,
  notes text,
  status text not null default 'pending_payment'
    check (status in ('pending_payment', 'paid', 'cancelled', 'refunded')),
  created_at timestamptz not null default now()
);

create index if not exists bookings_trip_slug_idx on public.bookings (trip_slug);

-- RLS : les voyages publiés sont lisibles par tous ; les réservations ne sont
-- accessibles que côté serveur (clé service_role), jamais depuis le navigateur.
alter table public.trips enable row level security;
alter table public.bookings enable row level security;

drop policy if exists "Voyages publiés lisibles" on public.trips;
create policy "Voyages publiés lisibles" on public.trips for select using (published);

-- Demandes de devis : voyages sur mesure (petits groupes) et sorties entreprises / écoles.
create table if not exists public.requests (
  id uuid primary key default gen_random_uuid(),
  reference text unique not null,
  kind text not null check (kind in ('sur-mesure', 'entreprise-ecole')),
  name text not null,
  phone text not null,
  email text,
  message text,
  details jsonb not null default '{}',
  status text not null default 'new' check (status in ('new', 'contacted', 'quoted', 'won', 'lost')),
  created_at timestamptz not null default now()
);

-- Comme les réservations : accessibles uniquement côté serveur.
alter table public.requests enable row level security;
