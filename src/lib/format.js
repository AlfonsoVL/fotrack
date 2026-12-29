// Formatos y textos compartidos.

export const ZONA = 'Europe/Madrid';

/** 'YYYY-MM-DD' → «lun, 1 dic» */
export function fechaCorta(iso) {
  if (!iso) return '';
  const [y, m, d] = String(iso).split('-').map(Number);
  const fecha = new Date(Date.UTC(y, m - 1, d, 12));
  const txt = new Intl.DateTimeFormat('es-ES', {
    weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC',
  }).format(fecha);
  return txt.replace(/\./g, '').replace(/^\w/, (c) => c.toUpperCase());
}

/** Fecha de hoy en Madrid, 'YYYY-MM-DD'. */
export function hoyMadrid(ahora = new Date()) {
  const p = partesMadrid(ahora);
  return `${p.year}-${p.month}-${p.day}`;
}

function partesMadrid(ahora) {
  const partes = new Intl.DateTimeFormat('en-CA', {
    timeZone: ZONA, year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
  }).formatToParts(ahora);
  return Object.fromEntries(partes.map((x) => [x.type, x.value]));
}

/** Segundos que faltan para la medianoche de Madrid. */
export function segundosHastaMedianoche(ahora = new Date()) {
  const p = partesMadrid(ahora);
  const transcurridos = Number(p.hour) * 3600 + Number(p.minute) * 60 + Number(p.second);
  return Math.max(0, 86400 - transcurridos);
}

/** Minúsculas, sin tildes ni signos: para comparar y resaltar. */
export function normalizar(t) {
  return String(t || '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

export function plural(n, uno, varios) {
  return `${n} ${n === 1 ? uno : varios}`;
}

/** Hora de Madrid, 'HH:MM'. */
export function horaMadrid(ahora = new Date()) {
  const p = partesMadrid(ahora);
  return `${p.hour}:${p.minute}`;
}

/** 83 → «23:17:42» */
export function relojHMS(segundos) {
  const s = Math.max(0, Math.floor(segundos));
  const hh = String(Math.floor(s / 3600)).padStart(2, '0');
  const mm = String(Math.floor((s % 3600) / 60)).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  return `${hh}:${mm}:${ss}`;
}

export const NOMBRE_NIVEL = { facil: 'Fácil', normal: 'Normal', dificil: 'Difícil', leyenda: 'Leyenda' };
export const ICONO_NIVEL = { facil: 'star', normal: 'chart-column', dificil: 'trophy', leyenda: 'crown' };

/** Años de un tramo: «2009 – 2013», «2014» si empieza y acaba el mismo año. */
export function anios(t) {
  if (!t || t.desde == null) return '';
  return t.hasta == null || t.hasta === t.desde ? String(t.desde) : `${t.desde} – ${t.hasta}`;
}

/** 'YYYY-MM-DD' → «14 de diciembre» */
export function fechaLarga(iso) {
  if (!iso) return '';
  const [y, m, d] = String(iso).slice(0, 10).split('-').map(Number);
  return new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(Date.UTC(y, m - 1, d, 12)));
}

/** 183600 s → «2 d 3 h» */
export function duracionCorta(segundos) {
  const s = Math.max(0, Math.floor(segundos));
  const d = Math.floor(s / 86400); const hh = Math.floor((s % 86400) / 3600); const mm = Math.floor((s % 3600) / 60);
  if (d) return `${d} d ${hh} h`;
  if (hh) return `${hh} h ${mm} min`;
  return `${mm} min`;
}

const PARTICULAS = new Set(['de', 'del', 'di', 'da', 'dos', 'van', 'von', 'der', 'den', 'ter', 'ten', 'la', 'le', 'lo', 'el', 'ben', 'mac', 'santa']);
/** Apellido para las fichas del campo, con sus partículas: «Virgil van Dijk» → «van Dijk», «Ángel Di María» → «Di María». */
export function apellidoDe(nombre) {
  const p = String(nombre || '').split(' ').filter((x, i) => !i || !/^(jr\.?|j[uú]nior)$/i.test(x));
  const i = p.findIndex((x, n) => n > 0 && PARTICULAS.has(x.toLowerCase()));
  return i > 0 ? p.slice(i).join(' ') : p[p.length - 1];
}
