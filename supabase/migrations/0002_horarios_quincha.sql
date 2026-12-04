-- Horarios informados por el restaurante: abre todos los días y se puede
-- reservar en horario corrido de 12:00 a 20:00 (cada 30 minutos por defecto,
-- el intervalo se cambia en /admin → Disponibilidad).
-- Solo se cargan si todavía no hay horarios; después se editan desde /admin.
insert into opening_hours (weekday, label, start_time, last_seating)
select d, null, time '12:00', time '20:00'
from generate_series(0, 6) as d
where not exists (select 1 from opening_hours);
