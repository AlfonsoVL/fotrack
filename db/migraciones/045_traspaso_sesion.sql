-- Traspaso de cuenta entre dispositivos (6 dic 2026): en iPhone la app instalada no comparte almacenamiento
-- con Safari y empezaba como jugador nuevo. Un código de un solo uso (10 min) liga un token nuevo al mismo jugador.
create table if not exists futrack.jugador_tokens (
  token_hash text primary key,
  jugador_id uuid not null references futrack.jugadores(id) on delete cascade,
  creado_at timestamptz not null default now()
);
create index if not exists jugador_tokens_jugador on futrack.jugador_tokens (jugador_id);
alter table futrack.jugador_tokens enable row level security;

create table if not exists futrack.traspasos (
  codigo_hash text primary key,
  jugador_id uuid not null references futrack.jugadores(id) on delete cascade,
  expira_at timestamptz not null,
  creado_at timestamptz not null default now()
);
alter table futrack.traspasos enable row level security;

create table if not exists futrack.traspasos_fallos (at timestamptz not null default now());
alter table futrack.traspasos_fallos enable row level security;

-- La sesión reconoce también los tokens traspasados.
create or replace function futrack.sesion(p_token text) returns uuid
language plpgsql as $$
declare
  v_hash text := encode(digest(p_token, 'sha256'), 'hex');
  v_id uuid;
begin
  if p_token is null or length(p_token) < 32 then raise exception 'Sesión no válida'; end if;
  update futrack.jugadores set visto_at = now() where token_hash = v_hash returning id into v_id;
  if v_id is null then
    select jugador_id into v_id from futrack.jugador_tokens where token_hash = v_hash;
    if v_id is not null then update futrack.jugadores set visto_at = now() where id = v_id; end if;
  end if;
  if v_id is null then
    insert into futrack.jugadores (token_hash) values (v_hash)
    on conflict (token_hash) do update set visto_at = now()
    returning id into v_id;
  end if;
  return v_id;
end $$;

-- Crea el código (lo genera la función de Vercel con aleatoriedad criptográfica): caduca a los 10 minutos
-- y cada jugador tiene como mucho uno vivo.
create or replace function futrack.traspaso_crear(p_jugador uuid, p_codigo text) returns jsonb
language plpgsql as $$
begin
  delete from futrack.traspasos where expira_at < now() or jugador_id = p_jugador;
  delete from futrack.traspasos_fallos where at < now() - interval '1 hour';
  insert into futrack.traspasos (codigo_hash, jugador_id, expira_at)
  values (encode(digest(p_codigo, 'sha256'), 'hex'), p_jugador, now() + interval '10 minutes');
  return jsonb_build_object('expira_en', 600);
end $$;

-- Canjea el código: ata el token nuevo al jugador. Devuelve false si no vale; si hay más de 40 fallos en
-- 10 minutos (en todo el servidor) se frena el canje para que nadie pueda adivinar códigos.
create or replace function futrack.traspaso_canjear(p_codigo text, p_token text) returns boolean
language plpgsql as $$
declare
  v_jugador uuid;
begin
  if p_token is null or length(p_token) < 32 then raise exception 'Sesión no válida'; end if;
  if (select count(*) from futrack.traspasos_fallos where at > now() - interval '10 minutes') >= 40 then
    raise exception 'Demasiados intentos';
  end if;
  delete from futrack.traspasos
   where codigo_hash = encode(digest(p_codigo, 'sha256'), 'hex') and expira_at > now()
  returning jugador_id into v_jugador;
  if v_jugador is null then
    insert into futrack.traspasos_fallos default values;
    return false;
  end if;
  insert into futrack.jugador_tokens (token_hash, jugador_id) values (encode(digest(p_token, 'sha256'), 'hex'), v_jugador)
  on conflict (token_hash) do update set jugador_id = excluded.jugador_id;
  return true;
end $$;
