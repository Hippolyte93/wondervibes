-- Schéma Supabase pour WonderVibes Getaway.
-- À exécuter une fois dans l'éditeur SQL de Supabase (SQL Editor > New query > coller > Run).
-- Le script peut être relancé sans risque : il ne supprime aucune donnée.

-- ─── Voyages ────────────────────────────────────────────────────────────────
create table if not exists public.trips (
  slug text primary key,
  title text not null,
  country text not null,
  price_fcfa integer not null check (price_fcfa > 0),
  pitch text not null default '',
  included text[] not null default '{}',
  programme text[] not null default '{}',
  note text,
  poster_url text,
  cover_url text,
  gallery text[] not null default '{}',
  lat double precision,
  lon double precision,
  published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Anciennes colonnes de la première version du schéma (une seule date par voyage).
alter table public.trips drop column if exists start_date;
alter table public.trips drop column if exists end_date;
alter table public.trips drop column if exists seats_total;
alter table public.trips add column if not exists note text;
alter table public.trips add column if not exists gallery text[] not null default '{}';
alter table public.trips add column if not exists lat double precision;
alter table public.trips add column if not exists lon double precision;
alter table public.trips add column if not exists updated_at timestamptz not null default now();
-- Photos d'ambiance de la destination : [{"src", "alt", "width", "height"}]. Null = photos prévues dans le code.
alter table public.trips add column if not exists ambiance jsonb;

-- ─── Dates (sessions) d'un voyage ───────────────────────────────────────────
-- Un même voyage peut partir plusieurs fois dans l'année.
-- L'id est du texte : les dates écrites dans le code du site ont des ids lisibles
-- de la forme « <slug>-<AAAA-MM-JJ> », les dates créées depuis l'admin un uuid.
create table if not exists public.trip_sessions (
  id text primary key default gen_random_uuid()::text,
  trip_slug text not null references public.trips (slug) on update cascade on delete cascade,
  start_date date not null,
  end_date date not null,
  price_fcfa integer check (price_fcfa > 0),   -- vide = prix du voyage
  seats_total integer check (seats_total > 0), -- vide = sans limite
  status text not null default 'open' check (status in ('open', 'full', 'cancelled')),
  created_at timestamptz not null default now(),
  check (end_date >= start_date)
);
create index if not exists trip_sessions_trip_idx on public.trip_sessions (trip_slug, start_date);

-- ─── Réservations ───────────────────────────────────────────────────────────
create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  reference text unique not null,
  trip_slug text not null,
  travelers integer not null check (travelers between 1 and 50),
  amount integer not null,
  first_name text not null,
  last_name text not null,
  email text not null default '',
  phone text not null,
  payment_method text not null,
  payment_provider_id text,
  notes text,
  status text not null default 'pending_payment'
    check (status in ('pending_payment', 'paid', 'cancelled', 'refunded')),
  created_at timestamptz not null default now()
);
alter table public.bookings add column if not exists session_id text; -- pas de clé étrangère : une réservation garde sa date même si celle-ci est supprimée
alter table public.bookings add column if not exists start_date date;
-- « admin » : inscription ajoutée à la main depuis l'espace admin (ex. réservée sur WhatsApp).
alter table public.bookings add column if not exists source text not null default 'site' check (source in ('site', 'admin'));
-- Moyens de paiement : ceux du site, plus ceux qu'on note à la main depuis l'admin.
alter table public.bookings drop constraint if exists bookings_payment_method_check;
alter table public.bookings add constraint bookings_payment_method_check
  check (payment_method in ('tmoney', 'flooz', 'card', 'cash', 'virement', 'autre'));
alter table public.bookings drop constraint if exists bookings_travelers_check;
alter table public.bookings add constraint bookings_travelers_check check (travelers between 1 and 50);
alter table public.bookings alter column email set default '';

create index if not exists bookings_trip_slug_idx on public.bookings (trip_slug);
create index if not exists bookings_session_idx on public.bookings (session_id);

-- Places prises par date : voyageurs des réservations en attente de paiement ou payées.
create or replace view public.session_fill
with (security_invoker = true) as
select
  s.id as session_id,
  coalesce(sum(b.travelers) filter (where b.status = 'paid'), 0)::int as paid,
  coalesce(sum(b.travelers) filter (where b.status = 'pending_payment'), 0)::int as pending
from public.trip_sessions s
left join public.bookings b on b.session_id = s.id
group by s.id;

-- ─── Demandes de devis ──────────────────────────────────────────────────────
-- Voyages sur mesure (petits groupes) et sorties entreprises / écoles.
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

-- ─── Sécurité (RLS) ─────────────────────────────────────────────────────────
-- Le site lit et écrit uniquement côté serveur avec la clé secrète (service_role),
-- qui passe outre ces règles. Depuis un navigateur, seuls les voyages publiés
-- et leurs dates sont lisibles ; les réservations et les demandes ne le sont jamais.
alter table public.trips enable row level security;
alter table public.trip_sessions enable row level security;
alter table public.bookings enable row level security;
alter table public.requests enable row level security;

drop policy if exists "Voyages publiés lisibles" on public.trips;
create policy "Voyages publiés lisibles" on public.trips for select using (published);

drop policy if exists "Dates des voyages publiés lisibles" on public.trip_sessions;
create policy "Dates des voyages publiés lisibles" on public.trip_sessions for select
  using (exists (select 1 from public.trips t where t.slug = trip_slug and t.published));

-- Droits du serveur du site (clé secrète). Supabase les donne d'habitude tout seul,
-- mais pas quand l'option « exposer automatiquement les nouvelles tables » est désactivée.
grant usage on schema public to service_role;
grant all on public.trips, public.trip_sessions, public.bookings, public.requests to service_role;
grant select on public.session_fill to service_role;
-- Lecture publique (navigateur) limitée par les règles RLS ci-dessus.
grant select on public.trips, public.trip_sessions to anon, authenticated;

-- ─── Photos ─────────────────────────────────────────────────────────────────
-- Dossier public pour les affiches et photos envoyées depuis l'admin.
insert into storage.buckets (id, name, public)
values ('voyages', 'voyages', true)
on conflict (id) do update set public = true;
