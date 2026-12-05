-- Escudos subidos por los jugadores (5 dic, a petición del usuario): el del club de cada entrenador y el de la liga
-- (solo su creador). El navegador los prepara (src/lib/imagen.js: sin fondo, cuadrados, 256 px, WebP o PNG) y el
-- servidor los comprueba (src/logica/imagen.js: tipo por cabecera, cuadrado, 32-512 px, como mucho 80 KB).
-- Se guardan en base64 con su hash como clave y se sirven en /api/imagen/<clave>. Como mucho 20 subidas por jugador y día.
create table if not exists futrack.imagenes (
  clave text primary key,
  jugador_id uuid not null,
  tipo text not null check (tipo in ('png', 'webp')),
  datos text not null check (length(datos) <= 110000),
  creado_at timestamptz not null default now()
);
create index if not exists imagenes_jugador on futrack.imagenes (jugador_id, creado_at);
alter table futrack.imagenes enable row level security;
alter table futrack.entrenadores add column if not exists escudo_img text references futrack.imagenes (clave);
alter table futrack.ligas add column if not exists escudo_img text references futrack.imagenes (clave);
