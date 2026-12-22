-- Ko-fi y contador de gastos (22 dic 2026, api/_apoyo.js y api/kofi.js).
-- gastos_neon: una fila por mes (UTC, como la factura de Neon). `consultado_at` hace de turno (una consulta por hora);
-- `usd` null = todavía no se ha podido consultar. `usd_por_euro` = último cambio del BCE.
create table if not exists futrack.gastos_neon (
  mes date primary key,
  usd numeric(12,4),
  usd_por_euro numeric(10,5),
  consultado_at timestamptz not null default now(),
  actualizado_at timestamptz
);
-- donaciones: solo lo necesario para sumar. Ni nombre, ni correo, ni mensaje de quien dona.
-- `euros` null = moneda sin cambio conocido (no cuenta hasta rellenarla a mano).
create table if not exists futrack.donaciones (
  id text primary key,
  importe numeric(10,2) not null check (importe > 0),
  moneda text not null,
  euros numeric(10,2),
  donada_at timestamptz not null default now()
);
alter table futrack.gastos_neon enable row level security;
alter table futrack.donaciones enable row level security;
