-- Ubicación de la mesa: adentro del salón o afuera (terraza). Idempotente.
alter table reservations add column if not exists seating text not null default 'adentro';
alter table reservations drop constraint if exists reservations_seating_check;
alter table reservations add constraint reservations_seating_check check (seating in ('adentro', 'afuera'));
