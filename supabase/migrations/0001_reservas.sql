-- ============================================================================
-- QUINCHA · Sistema de reservas
-- Ejecutar en Supabase → SQL Editor (o con `supabase db push`).
-- Es idempotente: puede correrse más de una vez sin romper nada.
-- ============================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Configuración general (una sola fila, id = 1)
-- Los valores por defecto son operativos y se ajustan desde el panel admin.
-- ---------------------------------------------------------------------------
create table if not exists settings (
  id                          smallint primary key default 1 check (id = 1),
  timezone                    text    not null default 'America/Argentina/Buenos_Aires',
  slot_minutes                integer not null default 30  check (slot_minutes between 10 and 240),
  capacity_per_slot           integer not null default 20  check (capacity_per_slot between 1 and 1000),
  max_party_size              integer not null default 10  check (max_party_size between 1 and 100),
  min_advance_minutes         integer not null default 60  check (min_advance_minutes between 0 and 10080),
  booking_window_days         integer not null default 60  check (booking_window_days between 1 and 365),
  modify_cancel_limit_hours   integer not null default 3   check (modify_cancel_limit_hours between 0 and 168),
  auto_confirm                boolean not null default false,
  updated_at                  timestamptz not null default now()
);
insert into settings (id) values (1) on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- Horarios de atención: uno o varios turnos por día de la semana.
-- weekday: 0 = domingo … 6 = sábado.
-- start_time = primer horario reservable, last_seating = último horario reservable.
-- Vacía por defecto: sin horarios cargados no se aceptan reservas.
-- ---------------------------------------------------------------------------
create table if not exists opening_hours (
  id            uuid primary key default gen_random_uuid(),
  weekday       smallint not null check (weekday between 0 and 6),
  label         text,                        -- ej. "Mediodía", "Noche"
  start_time    time not null,
  last_seating  time not null,
  created_at    timestamptz not null default now(),
  check (last_seating >= start_time)
);
create index if not exists opening_hours_weekday_idx on opening_hours (weekday);

-- ---------------------------------------------------------------------------
-- Fechas bloqueadas (feriados, eventos privados, cierres)
-- ---------------------------------------------------------------------------
create table if not exists blocked_dates (
  date        date primary key,
  reason      text,
  created_at  timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Reservas
-- ---------------------------------------------------------------------------
create table if not exists reservations (
  id             uuid primary key default gen_random_uuid(),
  code           text not null unique,
  name           text not null check (char_length(name) between 2 and 80),
  phone          text not null,
  phone_digits   text not null,
  email          text not null,
  email_lower    text not null,
  party_size     integer not null check (party_size between 1 and 100),
  date           date not null,
  time           time not null,
  comments       text check (comments is null or char_length(comments) <= 500),
  status         text not null default 'pending'
                 check (status in ('pending','confirmed','cancelled','completed','no_show')),
  cancelled_by   text check (cancelled_by in ('customer','admin')),
  admin_notes    text,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create index if not exists reservations_date_time_idx on reservations (date, time) where status in ('pending','confirmed');
create index if not exists reservations_date_idx on reservations (date);
create index if not exists reservations_phone_idx on reservations (phone_digits);
create index if not exists reservations_name_idx on reservations (lower(name));

-- Evita reservas duplicadas: una reserva activa por persona (email o teléfono) por día.
create unique index if not exists reservations_unique_email_day
  on reservations (date, email_lower) where status in ('pending','confirmed');
create unique index if not exists reservations_unique_phone_day
  on reservations (date, phone_digits) where status in ('pending','confirmed');

-- ---------------------------------------------------------------------------
-- Administradores (contraseñas guardadas solo como hash bcrypt)
-- Crear con:  npm run admin:create -- correo@dominio.com
-- ---------------------------------------------------------------------------
create table if not exists admin_users (
  id             uuid primary key default gen_random_uuid(),
  email          text not null unique,
  password_hash  text not null,
  created_at     timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Seguridad: RLS activado SIN políticas públicas.
-- Las claves anon/public de Supabase no pueden leer ni escribir nada.
-- Solo el servidor de la web (conexión directa a Postgres) accede a los datos.
-- ---------------------------------------------------------------------------
alter table settings       enable row level security;
alter table opening_hours  enable row level security;
alter table blocked_dates  enable row level security;
alter table reservations   enable row level security;
alter table admin_users    enable row level security;
