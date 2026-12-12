-- Avisos al móvil (13 dic 2026, a petición del usuario: «avisar antes de los partidos»). Suscripciones Web Push de
-- cada jugador (una por navegador) y registro de lo enviado para no repetir un aviso.
create table if not exists futrack.push_suscripciones (
  endpoint text primary key,
  jugador_id uuid not null references futrack.jugadores(id) on delete cascade,
  p256dh text not null,
  auth text not null,
  creado_at timestamptz not null default now(),
  ultimo_ok timestamptz,
  fallos int not null default 0
);
create index if not exists push_suscripciones_jugador on futrack.push_suscripciones (jugador_id);
create table if not exists futrack.push_enviados (
  clave text primary key,
  enviado_at timestamptz not null default now()
);

-- Clave privada VAPID (una sola fila), generada en la propia base para que no pase por el repo ni por el chat.
-- El servidor deriva la pública. Sin acceso desde el navegador (solo la usa api/_push.js).
create table if not exists futrack.push_claves (id int primary key default 1 check (id = 1), privada text not null, creado_at timestamptz not null default now());
insert into futrack.push_claves (id, privada)
select 1, translate(rtrim(encode(public.gen_random_bytes(32), 'base64'), '='), '+/', '-_')
where not exists (select 1 from futrack.push_claves);
