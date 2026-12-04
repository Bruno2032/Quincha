-- Lista de espera, pedidos sin límite de cupo y avisos. Idempotente.
alter table reservations add column if not exists wait_minutes integer;
alter table reservations add column if not exists wait_set_at timestamptz;
alter table reservations add column if not exists ready_at timestamptz;

alter table reservations drop constraint if exists reservations_status_check;
alter table reservations add constraint reservations_status_check
  check (status in ('pending', 'waitlist', 'confirmed', 'cancelled', 'completed', 'no_show'));

alter table reservations drop constraint if exists reservations_wait_minutes_check;
alter table reservations add constraint reservations_wait_minutes_check
  check (wait_minutes is null or wait_minutes between 1 and 600);

-- Una reserva activa por persona y día, también en lista de espera.
drop index if exists reservations_unique_email_day;
drop index if exists reservations_unique_phone_day;
create unique index if not exists reservations_unique_email_day
  on reservations (date, email_lower) where status in ('pending', 'waitlist', 'confirmed');
create unique index if not exists reservations_unique_phone_day
  on reservations (date, phone_digits) where status in ('pending', 'waitlist', 'confirmed');
